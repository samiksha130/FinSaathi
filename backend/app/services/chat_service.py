from __future__ import annotations

import json
import re
import uuid
from decimal import Decimal
from typing import Any, Dict, List, Optional

from app.data.db import Database, utc_now_iso
from app.schemas.chat import ChatAuditLedger, ChatAuditRow, ChatRequest, ChatResponse
from app.schemas.statements import EvidenceCitation
from app.services.gemini_client import GeminiClientService
from app.services.reconciliation import ZERO, fmt_dec, parse_decimal

OUT_OF_SCOPE_PATTERNS = [
    r"\b(?:buy|sell|invest|stock|nifty|sensex|crypto|bitcoin|mutual fund|sip)\b",
    r"\b(?:predict|calculate|check)\s+(?:my\s+)?(?:cibil|credit\s+score|experian)\b",
    r"\b(?:block|freeze|reverse|cancel|send|transfer|approve)\s+(?:my\s+)?(?:payment|upi|account|card|money)\b",
    r"\b(?:weather|recipe|cricket|movie|write\s+a\s+poem|joke)\b",
]

CHAT_SYSTEM_PROMPT = """
You are FinSaathi's scoped Evidence-Grounded Financial & PaySentry Assistant.
Answer ONLY using the validated JSON context provided below (selected credit-card statement and/or PaySentry case).

STRICT RULES:
1. If a requested figure, transaction, or fact is NOT present in the provided context, explicitly state that it is not available in the selected document/case—NEVER guess or invent numbers.
2. When explaining fees, GST, forex markups, or reconciliation totals, rely ONLY on the validated Python Decimal figures provided.
3. Never claim a bank/issuer made an error merely from a reconciliation difference; present neutral verification steps.
4. Never claim to block, freeze, reverse, or approve any payment.
5. Keep responses concise, structured, and transparent about evidence citations and limitations.
""".strip()


def _is_out_of_scope_question(question: str) -> Optional[str]:
    lower = question.lower()
    for pattern in OUT_OF_SCOPE_PATTERNS:
        if re.search(pattern, lower):
            if "block" in lower or "freeze" in lower or "reverse" in lower or "transfer" in lower or "approve" in lower:
                return (
                    "FinSaathi is a decision-support platform and cannot initiate, approve, block, freeze, or reverse "
                    "payments or bank accounts. For urgent card/UPI blocks or fraud reporting in India, use your bank's "
                    "official app/helpline or call the National Cyber Crime Helpline (1930)."
                )
            if "cibil" in lower or "credit score" in lower or "experian" in lower:
                return (
                    "FinSaathi cannot check, calculate, or predict CIBIL/Experian credit scores. "
                    "I can only answer questions grounded in your uploaded credit-card statement or PaySentry case."
                )
            return (
                "That request is outside FinSaathi's scoped document & PaySentry assistant boundaries. "
                "Please ask about transactions, fees/GST, reconciliation totals in a selected statement, "
                "or risk signals and evidence in a selected PaySentry case."
            )
    return None


def _build_statement_audit_ledger(statement: Dict[str, Any], question: str) -> Optional[ChatAuditLedger]:
    lower = question.lower()
    if not any(
        kw in lower
        for kw in ("fee", "gst", "tax", "forex", "markup", "reconcil", "total", "balance", "charge", "interest", "aws", "why")
    ):
        return None

    recon = statement.get("reconciliation") or {}
    rows: List[ChatAuditRow] = []

    if recon.get("previous_balance") is not None:
        rows.append(ChatAuditRow(label="Previous Statement Balance", amount=f"INR {recon['previous_balance']}"))
    if recon.get("purchases_and_debits") is not None:
        rows.append(ChatAuditRow(label="Purchases & Debits", amount=f"INR {recon['purchases_and_debits']}"))
    if recon.get("fees_and_interest") is not None:
        rows.append(
            ChatAuditRow(
                label="Finance Charges, Forex & Fees",
                amount=f"INR {recon['fees_and_interest']}",
                highlight=parse_decimal(recon.get("fees_and_interest")) not in (None, ZERO),
            )
        )
    if recon.get("taxes_and_gst") is not None:
        rows.append(
            ChatAuditRow(
                label="Statutory Taxes & GST",
                amount=f"INR {recon['taxes_and_gst']}",
                highlight=parse_decimal(recon.get("taxes_and_gst")) not in (None, ZERO),
            )
        )
    if recon.get("payments_and_refunds") is not None:
        rows.append(ChatAuditRow(label="Less: Payments, Refunds & Waivers", amount=f"- INR {recon['payments_and_refunds']}"))
    if recon.get("computed_total_due") is not None:
        rows.append(
            ChatAuditRow(
                label="Deterministic Computed Total Due",
                amount=f"INR {recon['computed_total_due']}",
                is_total=True,
            )
        )
    if recon.get("statement_total_due") is not None:
        rows.append(
            ChatAuditRow(
                label=f"Statement Total Due ({recon.get('status', 'N/A')})",
                amount=f"INR {recon['statement_total_due']}",
            )
        )

    if not rows:
        return None

    issuer = statement.get("issuer") or "Credit Card Statement"
    return ChatAuditLedger(
        title="DETERMINISTIC DECIMAL LEDGER",
        subtitle=f"{issuer} • {statement.get('statement_id')}",
        rows=rows,
    )


def answer_scoped_chat(
    *,
    db: Database,
    gemini: GeminiClientService,
    request: ChatRequest,
) -> ChatResponse:
    now_iso = utc_now_iso()
    msg_id = f"CHAT-{uuid.uuid4().hex[:8].upper()}"

    # 1. Explicit scope guardrail check before any model invocation
    out_of_scope_msg = _is_out_of_scope_question(request.question)
    if out_of_scope_msg:
        return ChatResponse(
            id=msg_id,
            content=out_of_scope_msg,
            timestamp=now_iso,
            scope_label="Out of Supported Scope",
            verification_mode="UNSUPPORTED_SCOPE",
            evidence_refs=[],
            limitations="Assistant answers only from attached statement or PaySentry case evidence.",
        )

    statement = db.get_statement(request.statement_id) if request.statement_id else None
    case = db.get_case(request.case_id) if request.case_id else None

    if request.statement_id and not statement:
        return ChatResponse(
            id=msg_id,
            content=f"Statement '{request.statement_id}' was not found in the local FinSaathi database. Upload or select an analyzed statement first.",
            timestamp=now_iso,
            scope_label="Missing Statement Context",
            verification_mode="UNSUPPORTED_SCOPE",
            evidence_refs=[],
            limitations="Requested statement_id does not exist.",
        )

    if request.case_id and not case:
        return ChatResponse(
            id=msg_id,
            content=f"PaySentry case '{request.case_id}' was not found in the local FinSaathi database. Select an existing case first.",
            timestamp=now_iso,
            scope_label="Missing Case Context",
            verification_mode="UNSUPPORTED_SCOPE",
            evidence_refs=[],
            limitations="Requested case_id does not exist.",
        )

    if not statement and not case:
        return ChatResponse(
            id=msg_id,
            content=(
                "No statement or PaySentry case is currently selected as context. "
                "Please select an analyzed credit-card statement or PaySentry investigation case so I can answer strictly from validated evidence."
            ),
            timestamp=now_iso,
            scope_label="No Context Attached",
            verification_mode="UNSUPPORTED_SCOPE",
            evidence_refs=[],
            limitations="FinSaathi Assistant refuses ungrounded financial answers without an attached statement or case.",
        )

    scope_parts: List[str] = []
    evidence_refs: List[EvidenceCitation] = []
    context_payload: Dict[str, Any] = {}
    audit_ledger: Optional[ChatAuditLedger] = None

    if statement:
        issuer = statement.get("issuer") or "Statement"
        last4 = f" ••{statement['card_last4']}" if statement.get("card_last4") else ""
        scope_parts.append(f"{issuer}{last4} ({statement['statement_id']})")
        audit_ledger = _build_statement_audit_ledger(statement, request.question)
        context_payload["statement"] = {
            "statement_id": statement["statement_id"],
            "issuer": statement.get("issuer"),
            "card_product": statement.get("card_product"),
            "statement_date": statement.get("statement_date"),
            "due_date": statement.get("due_date"),
            "total_due": statement.get("total_due"),
            "minimum_due": statement.get("minimum_due"),
            "current_outstanding": statement.get("current_outstanding"),
            "reconciliation": statement.get("reconciliation"),
            "transactions": (statement.get("transactions") or [])[:40],
            "unknowns": statement.get("unknowns") or [],
        }
        evidence_refs.append(
            EvidenceCitation(
                id=f"REF-{statement['statement_id']}",
                source_type="STATEMENT",
                label=f"{issuer}{last4} ({statement['statement_id']})",
                excerpt=f"Reconciliation: {(statement.get('reconciliation') or {}).get('status')}",
                date=statement.get("statement_date"),
            )
        )

    if case:
        scope_parts.append(f"Case {case['case_id']} ({case['tier']})")
        context_payload["paysentry_case"] = {
            "case_id": case["case_id"],
            "title": case["title"],
            "status": case["status"],
            "recipient_ref": case["recipient_ref"],
            "amount_inr": case["amount_inr"],
            "risk_index": case["risk_index"],
            "tier": case["tier"],
            "scam_context": case["scam_context"],
            "network_features_summary": {
                "found_in_synthetic_graph": case["network_features"]["found_in_synthetic_graph"],
                "distinct_incoming_counterparties": case["network_features"]["distinct_incoming_counterparties"],
                "pass_through_ratio": case["network_features"]["pass_through_ratio"],
                "shortest_path_to_flagged_node": case["network_features"]["shortest_path_to_flagged_node"],
                "synthetic_notice": case["network_features"]["synthetic_notice"],
            },
            "risk_assessment": case["risk_assessment"],
        }
        evidence_refs.append(
            EvidenceCitation(
                id=f"REF-{case['case_id']}",
                source_type="GRAPH" if case["network_features"]["found_in_synthetic_graph"] else "MESSAGE",
                label=f"PaySentry {case['case_id']} • {case['recipient_ref']}",
                excerpt=f"Risk Index {case['risk_index']}/100 ({case['tier']}) | Synthetic demo graph",
                date=case["created_at"][:10],
            )
        )

    prompt = (
        f"User question: {request.question}\n\n"
        f"Validated Scoped Context JSON:\n{json.dumps(context_payload, indent=2)}\n\n"
        "Answer strictly from this validated context and cite exact transaction descriptions, reconciliation figures, or case IDs."
    )

    answer_text = gemini.generate_text(
        prompt=prompt,
        system_instruction=CHAT_SYSTEM_PROMPT,
    )

    return ChatResponse(
        id=msg_id,
        content=answer_text,
        timestamp=now_iso,
        scope_label=" & ".join(scope_parts),
        verification_mode="DETERMINISTIC_CALC" if audit_ledger else "SCOPED_AI_WITH_EVIDENCE",
        evidence_refs=evidence_refs,
        audit_ledger=audit_ledger,
        limitations=(
            "Grounded exclusively in the attached FinSaathi record(s). "
            "Decision support only; verify financial/payment decisions with your bank."
        ),
    )
