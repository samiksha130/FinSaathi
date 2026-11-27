from __future__ import annotations

from decimal import Decimal
from typing import List, Optional

from app.data.db import Database, utc_now_iso
from app.schemas.paysentry import (
    PersonalRiskCaseRef,
    PersonalRiskOverviewResponse,
    RiskOverviewIndicator,
)
from app.services.reconciliation import ZERO, fmt_dec, parse_decimal

PERSONAL_RISK_DISCLAIMER = (
    "Source-labelled overview derived strictly from your analyzed statements and PaySentry check history "
    "stored in this FinSaathi instance. This is NOT a CIBIL, Experian, or bureau credit score, "
    "NOT a validated default prediction, and NOT regulated financial advice."
)


def compute_personal_risk_overview(db: Database) -> PersonalRiskOverviewResponse:
    """Compile source-labelled Personal Risk Intelligence strictly from stored statements & cases."""
    statements = db.list_statements()
    cases = db.list_cases()
    generated_at = utc_now_iso()

    indicators: List[RiskOverviewIndicator] = []
    high_risk_cases = [c for c in cases if c.get("tier") in ("HIGH", "CRITICAL")]
    unresolved_cases = [c for c in cases if c.get("status") in ("NEW", "NEEDS_REVIEW")]

    total_fee_burden = ZERO
    has_fee_data = False
    discrepancy_or_review_stmts = 0

    for stmt in statements:
        recon = stmt.get("reconciliation") or {}
        stmt_id = stmt.get("statement_id", "STMT")
        obs_date = stmt.get("statement_date") or (stmt.get("uploaded_at") or generated_at)[:10]
        issuer = stmt.get("issuer") or "Uploaded Statement"
        last4 = f" ••{stmt['card_last4']}" if stmt.get("card_last4") else ""
        source_label = f"{issuer}{last4}"

        fees_int = parse_decimal(recon.get("fees_and_interest"))
        taxes = parse_decimal(recon.get("taxes_and_gst"))
        if fees_int is not None or taxes is not None:
            has_fee_data = True
            stmt_burden = (fees_int or ZERO) + (taxes or ZERO)
            total_fee_burden += stmt_burden
            indicators.append(
                RiskOverviewIndicator(
                    id=f"IND-FEE-{stmt_id}",
                    label="Statement Fees, Interest & GST",
                    value=f"INR {fmt_dec(stmt_burden)}",
                    severity="ELEVATED" if stmt_burden >= Decimal("2000.00") else ("CAUTION" if stmt_burden > ZERO else "NORMAL"),
                    source_type="STATEMENT",
                    source_label=source_label,
                    observed_date=obs_date,
                    evidence_ref=f"{stmt_id} • Reconciliation Ledger",
                    detail=(
                        f"Extracted fees & interest INR {fmt_dec(fees_int or ZERO)} plus taxes/GST "
                        f"INR {fmt_dec(taxes or ZERO)} from statement reconciliation."
                    ),
                )
            )

        status = recon.get("status", "INCOMPLETE_DATA")
        if status in ("DISCREPANCY_FOUND", "NEEDS_REVIEW", "INCOMPLETE_DATA"):
            discrepancy_or_review_stmts += 1
            indicators.append(
                RiskOverviewIndicator(
                    id=f"IND-RECON-{stmt_id}",
                    label=f"Statement Reconciliation ({status})",
                    value=f"Variance INR {recon.get('variance') or 'N/A'}",
                    severity="ELEVATED" if status == "DISCREPANCY_FOUND" else "CAUTION",
                    source_type="STATEMENT",
                    source_label=source_label,
                    observed_date=obs_date,
                    evidence_ref=f"{stmt_id} • Decimal Parity Check",
                    detail=(recon.get("notes") or ["Requires verification against original bank PDF."])[0],
                )
            )

        # Credit utilization signal if both total_due and credit_limit were printed
        total_due_dec = parse_decimal(stmt.get("total_due"))
        credit_limit_dec = parse_decimal(stmt.get("credit_limit"))
        if total_due_dec is not None and credit_limit_dec is not None and credit_limit_dec > ZERO:
            util_pct = (total_due_dec / credit_limit_dec) * Decimal("100")
            util_str = f"{util_pct:.1f}%"
            indicators.append(
                RiskOverviewIndicator(
                    id=f"IND-UTIL-{stmt_id}",
                    label="Statement Balance vs Limit Ratio",
                    value=util_str,
                    severity="ELEVATED" if util_pct >= Decimal("60") else ("CAUTION" if util_pct >= Decimal("30") else "NORMAL"),
                    source_type="STATEMENT",
                    source_label=source_label,
                    observed_date=obs_date,
                    evidence_ref=f"{stmt_id} • Statement Header",
                    detail=(
                        f"Statement total due INR {fmt_dec(total_due_dec)} against printed credit limit "
                        f"INR {fmt_dec(credit_limit_dec)} (single-statement snapshot, not bureau utilization)."
                    ),
                )
            )

    # PaySentry & Case Queue signals
    for case in cases[:6]:
        case_id = case.get("case_id", "CASE")
        tier = case.get("tier", "LOW")
        created_date = (case.get("created_at") or generated_at)[:10]
        is_demo = bool(case.get("is_synthetic_demo", True))
        src_prefix = "Synthetic Demo Case" if is_demo else "PaySentry Check"
        indicators.append(
            RiskOverviewIndicator(
                id=f"IND-CASE-{case_id}",
                label=f"{case.get('scam_category') or 'PaySentry Check'} ({tier})",
                value=f"Index {case.get('risk_index', 0)}/100",
                severity="ELEVATED" if tier in ("HIGH", "CRITICAL") else ("CAUTION" if tier == "MODERATE" else "NORMAL"),
                source_type="CASE_QUEUE" if case.get("status") in ("NEW", "NEEDS_REVIEW") else "PAYSENTRY",
                source_label=f"{src_prefix} • {case.get('recipient_ref')}",
                observed_date=created_date,
                evidence_ref=f"{case_id} • {', '.join((case.get('evidence_ids') or [])[:2]) or 'Case Record'}",
                detail=(
                    f"Amount INR {case.get('amount_inr', '0.00')} | Human review status: {case.get('status')}. "
                    f"Heuristic prototype index only."
                ),
            )
        )

    recent_case_refs = [
        PersonalRiskCaseRef(
            case_id=c["case_id"],
            recipient_ref=c["recipient_ref"],
            tier=c["tier"],
            status=c["status"],
            created_at=c["created_at"],
        )
        for c in cases[:8]
    ]

    fee_burden_str: Optional[str] = fmt_dec(total_fee_burden) if has_fee_data else None

    return PersonalRiskOverviewResponse(
        generated_at=generated_at,
        prototype_disclaimer=PERSONAL_RISK_DISCLAIMER,
        statements_analyzed_count=len(statements),
        paysentry_checks_count=len(cases),
        high_risk_warnings_count=len(high_risk_cases),
        unresolved_cases_count=len(unresolved_cases),
        fee_and_interest_burden_inr=fee_burden_str,
        indicators=indicators,
        recent_case_refs=recent_case_refs,
    )
