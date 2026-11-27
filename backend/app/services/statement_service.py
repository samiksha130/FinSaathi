from __future__ import annotations

import logging
import uuid
from typing import List, Optional

from app.config import Settings, get_settings
from app.data.db import Database, utc_now_iso
from app.schemas.statements import (
    EvidenceCitation,
    GeminiStatementExtraction,
    StatementAnalysisResponse,
    TransactionItem,
)
from app.services.gemini_client import GeminiClientService
from app.services.privacy import mask_sensitive_identifiers
from app.services.reconciliation import reconcile_statement

logger = logging.getLogger("finsaathi.statements")

ALLOWED_PDF_MIMES = {
    "application/pdf",
    "application/x-pdf",
    "application/octet-stream",  # verified further via %PDF- magic header
}

STATEMENT_EXTRACTION_SYSTEM_PROMPT = """
You are FinSaathi's precision credit-card statement extractor for Indian credit card statements.
Extract ONLY what is explicitly printed in the uploaded PDF into the required JSON schema.

STRICT RULES:
1. Preserve EVERY unreadable, missing, or unprinted field as null (never invent, estimate, or fill 0.00).
2. Format all monetary amounts as plain unsigned decimal strings with 2 decimal places (e.g., "18450.00"), without ₹ or commas.
3. Distinguish `total_due` (statement closing total amount due) from `current_outstanding` (if separately printed).
4. Classify each transaction accurately as DEBIT, CREDIT, FEE, INTEREST, TAX, PAYMENT, REFUND, or UNKNOWN.
   If a line item's sign or nature is unclear, set type="UNKNOWN" and needs_review=true.
5. Include `source_page` (1-indexed) and `source_excerpt` for transactions wherever readable.
6. Populate `unknowns` with a brief note for any obscured/cut-off section, password issue, or ambiguous line item.
7. Never declare that the card issuer made an error; present factual observations only.
""".strip()

STATEMENT_EXTRACTION_USER_PROMPT = """
Analyze the attached Indian credit-card statement PDF and return the structured JSON extraction.
Pay special attention to:
- Opening/previous balance, total amount due, minimum due, statement period, due date, credit limit.
- Every itemized purchase, payment, refund, reversal, forex markup fee, finance/interest charge, and GST/IGST/CGST/SGST line.
- Potential fee/GST linkages or duplicate/ambiguous postings (mark needs_review=true with concise flag_reason).
- A brief neutral `ai_diagnostic_summary` (2-3 sentences max) explaining key fee/GST or spending observations with page references.
""".strip()


class FileValidationError(ValueError):
    """Raised when an uploaded PDF fails MIME, size, or magic-byte validation."""


def validate_pdf_upload(
    *,
    filename: str,
    content_type: Optional[str],
    file_bytes: bytes,
    settings: Optional[Settings] = None,
) -> None:
    cfg = settings or get_settings()
    clean_name = (filename or "").strip()
    if not clean_name.lower().endswith(".pdf"):
        raise FileValidationError("Only PDF credit-card statements (.pdf) are supported.")

    mime = (content_type or "").split(";")[0].strip().lower()
    if mime and mime not in ALLOWED_PDF_MIMES:
        raise FileValidationError(f"Unsupported MIME type '{mime}'. Expected application/pdf.")

    if not file_bytes:
        raise FileValidationError("Uploaded PDF file is empty.")

    max_bytes = cfg.max_pdf_size_mb * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise FileValidationError(
            f"PDF exceeds maximum allowed size of {cfg.max_pdf_size_mb} MB."
        )

    # Verify PDF magic header signature (%PDF-)
    if not file_bytes[:8].lstrip().startswith(b"%PDF-"):
        raise FileValidationError(
            "Invalid PDF signature: file header does not start with %PDF-."
        )


def analyze_statement_pdf(
    *,
    db: Database,
    gemini: GeminiClientService,
    filename: str,
    content_type: Optional[str],
    file_bytes: bytes,
    settings: Optional[Settings] = None,
) -> StatementAnalysisResponse:
    """Validate PDF, extract structured fields via Gemini, reconcile via Python Decimal, and persist."""
    validate_pdf_upload(
        filename=filename,
        content_type=content_type,
        file_bytes=file_bytes,
        settings=settings,
    )

    extraction: GeminiStatementExtraction = gemini.generate_structured(
        prompt=STATEMENT_EXTRACTION_USER_PROMPT,
        response_schema=GeminiStatementExtraction,
        system_instruction=STATEMENT_EXTRACTION_SYSTEM_PROMPT,
        attachment_bytes=file_bytes,
        attachment_mime="application/pdf",
    )

    reconciliation = reconcile_statement(extraction)

    statement_id = f"STMT-{uuid.uuid4().hex[:8].upper()}"
    uploaded_at = utc_now_iso()

    transactions: List[TransactionItem] = []
    citations: List[EvidenceCitation] = []

    for idx, tx in enumerate(extraction.transactions, start=1):
        tx_id = f"{statement_id}-TX-{idx:03d}"
        tx_payload = tx.model_dump()
        tx_payload["description"] = mask_sensitive_identifiers(tx_payload.get("description")) or ""
        tx_payload["source_excerpt"] = mask_sensitive_identifiers(tx_payload.get("source_excerpt"))
        tx_payload["flag_reason"] = mask_sensitive_identifiers(tx_payload.get("flag_reason"))
        item = TransactionItem(id=tx_id, **tx_payload)
        transactions.append(item)
        if item.needs_review or item.type in ("FEE", "INTEREST", "TAX"):
            citations.append(
                EvidenceCitation(
                    id=f"EV-{tx_id}",
                    source_type="TRANSACTION",
                    label=f"{item.description[:42]} (INR {item.amount})",
                    page=item.source_page,
                    line=item.source_line,
                    excerpt=item.source_excerpt or item.flag_reason,
                    date=item.date,
                )
            )

    citations.append(
        EvidenceCitation(
            id=f"EV-{statement_id}-RECON",
            source_type="CALCULATION",
            label=f"Decimal Reconciliation ({reconciliation.status})",
            excerpt=reconciliation.notes[0] if reconciliation.notes else reconciliation.formula_summary,
            date=extraction.statement_date or uploaded_at[:10],
        )
    )

    extraction_status = (
        "PARTIAL"
        if reconciliation.status == "INCOMPLETE_DATA"
        else ("NEEDS_REVIEW" if reconciliation.status in ("NEEDS_REVIEW", "DISCREPANCY_FOUND") or extraction.unknowns else "COMPLETE")
    )

    response = StatementAnalysisResponse(
        statement_id=statement_id,
        filename=filename,
        uploaded_at=uploaded_at,
        issuer=extraction.issuer,
        card_product=extraction.card_product,
        card_last4=(extraction.card_last4[-4:] if extraction.card_last4 else None),
        statement_period_start=extraction.statement_period_start,
        statement_period_end=extraction.statement_period_end,
        statement_date=extraction.statement_date,
        due_date=extraction.due_date,
        previous_balance=extraction.previous_balance,
        total_due=extraction.total_due,
        current_outstanding=extraction.current_outstanding,
        minimum_due=extraction.minimum_due,
        credit_limit=extraction.credit_limit,
        available_credit=extraction.available_credit,
        purchases_total=extraction.purchases_total,
        payments_total=extraction.payments_total,
        refunds_total=extraction.refunds_total,
        fees_total=extraction.fees_total,
        interest_total=extraction.interest_total,
        tax_total=extraction.tax_total,
        reconciliation=reconciliation,
        extraction_status=extraction_status,
        transactions=transactions,
        ai_diagnostic_summary=mask_sensitive_identifiers(extraction.ai_diagnostic_summary),
        ai_diagnostic_citations=citations[:8],
        unknowns=[mask_sensitive_identifiers(u) or u for u in extraction.unknowns],
    )

    db.save_statement(response.model_dump())
    logger.info(
        "Statement analyzed statement_id=%s status=%s tx_count=%d",
        statement_id,
        reconciliation.status,
        len(transactions),
    )
    return response
