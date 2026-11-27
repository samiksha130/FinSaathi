from __future__ import annotations

import re
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import List, Optional

from app.schemas.statements import (
    GeminiStatementExtraction,
    ReconciliationBreakdown,
    ReconciliationStatus,
    ReconciliationStep,
)

TWO_DP = Decimal("0.01")
ZERO = Decimal("0.00")

RECONCILIATION_DISCLAIMER = (
    "Deterministic Python Decimal check over extracted statement figures. "
    "Decision support only—not an authoritative bank audit or proof of issuer error. "
    "Verify any variance against your original bank PDF statement."
)


def parse_decimal(value: Optional[str]) -> Optional[Decimal]:
    """Safely parse a monetary string to Decimal without ever guessing missing values."""
    if value is None:
        return None
    cleaned = str(value).strip()
    if not cleaned or cleaned.lower() in {"null", "none", "n/a", "na", "-", "--", "unknown"}:
        return None
    # Strip INR markers, rupee sign, commas, spaces, trailing CR/DR tags handled separately if signed
    cleaned = re.sub(r"(?i)\b(?:inr|rs\.?)\b", "", cleaned)
    cleaned = cleaned.replace("₹", "").replace(",", "").replace(" ", "")
    if cleaned.startswith("(") and cleaned.endswith(")"):
        cleaned = "-" + cleaned[1:-1]
    try:
        dec = Decimal(cleaned)
        if not dec.is_finite():
            return None
        return dec.quantize(TWO_DP, rounding=ROUND_HALF_UP)
    except (InvalidOperation, ValueError):
        return None


def fmt_dec(value: Decimal) -> str:
    return f"{value.quantize(TWO_DP, rounding=ROUND_HALF_UP):.2f}"


def reconcile_statement(extraction: GeminiStatementExtraction) -> ReconciliationBreakdown:
    """Reconcile an extracted credit-card statement using Python Decimal exclusively.

    Formula:
        Computed Total Due = Previous Balance
                           + Purchases & Debits
                           + Fees & Interest
                           + Taxes / GST
                           - Payments & Refunds / Credits

    Status rules:
    - INCOMPLETE_DATA: Missing critical totals (previous_balance or total_due) or
      missing both itemized transactions and category summaries.
    - DISCREPANCY_FOUND: |computed_total_due - statement_total_due| > 0.01.
      Never blames the card issuer solely for non-reconciliation.
    - NEEDS_REVIEW: Exact parity or within 0.01 tolerance, but ambiguous/UNKNOWN or
      flagged line items exist that require user verification.
    - RECONCILED: Exact Decimal parity (<= 0.01) with no unresolved ambiguity flags.
    """
    missing_fields: List[str] = []
    notes: List[str] = []

    prev_balance = parse_decimal(extraction.previous_balance)
    stmt_total_due = parse_decimal(extraction.total_due)
    current_outstanding = parse_decimal(extraction.current_outstanding)

    if prev_balance is None:
        missing_fields.append("previous_balance")
    if stmt_total_due is None:
        missing_fields.append("total_due")

    # Distinguish statement closing balance due vs current/unbilled outstanding if both appear
    if stmt_total_due is not None and current_outstanding is not None and stmt_total_due != current_outstanding:
        notes.append(
            f"Statement Total Due (INR {fmt_dec(stmt_total_due)}) is tracked separately from "
            f"Current Outstanding (INR {fmt_dec(current_outstanding)}), which may include post-statement "
            f"unbilled activity or recent payments."
        )

    # Aggregate itemized transactions strictly with Decimal
    tx_purchases = ZERO
    tx_fees_interest = ZERO
    tx_taxes = ZERO
    tx_payments_refunds = ZERO
    unknown_tx_count = 0
    flagged_tx_count = 0
    unparseable_tx_count = 0

    for tx in extraction.transactions:
        amt = parse_decimal(tx.amount)
        if amt is None:
            unparseable_tx_count += 1
            continue
        abs_amt = abs(amt)
        if tx.needs_review:
            flagged_tx_count += 1
        if tx.type == "DEBIT":
            tx_purchases += abs_amt
        elif tx.type in ("FEE", "INTEREST"):
            tx_fees_interest += abs_amt
        elif tx.type == "TAX":
            tx_taxes += abs_amt
        elif tx.type in ("PAYMENT", "REFUND", "CREDIT"):
            tx_payments_refunds += abs_amt
        else:
            unknown_tx_count += 1
            # Do not silently add UNKNOWN items to either side—flag them explicitly
            notes.append(
                f"Ambiguous transaction '{tx.description}' (INR {fmt_dec(abs_amt)}) has type UNKNOWN "
                f"and was excluded from automatic debit/credit summation pending user review."
            )

    if unparseable_tx_count > 0:
        missing_fields.append(f"unparseable_transaction_amounts ({unparseable_tx_count})")

    has_transactions = len(extraction.transactions) > 0

    # Summary fields (used when itemized transactions are absent, or cross-checked for notes)
    sum_purchases = parse_decimal(extraction.purchases_total)
    sum_fees = parse_decimal(extraction.fees_total)
    sum_interest = parse_decimal(extraction.interest_total)
    sum_tax = parse_decimal(extraction.tax_total)
    sum_payments = parse_decimal(extraction.payments_total)
    sum_refunds = parse_decimal(extraction.refunds_total)

    has_any_summary_components = any(
        val is not None
        for val in (sum_purchases, sum_fees, sum_interest, sum_tax, sum_payments, sum_refunds)
    )

    if not has_transactions and not has_any_summary_components:
        missing_fields.append("transactions_or_category_totals")

    if has_transactions:
        purchases_used = tx_purchases
        fees_interest_used = tx_fees_interest
        taxes_used = tx_taxes
        payments_refunds_used = tx_payments_refunds
    else:
        purchases_used = sum_purchases or ZERO
        fees_interest_used = (sum_fees or ZERO) + (sum_interest or ZERO)
        taxes_used = sum_tax or ZERO
        payments_refunds_used = (sum_payments or ZERO) + (sum_refunds or ZERO)

    formula_summary = (
        "Previous Balance + Purchases/Debits + Fees & Interest + Taxes/GST - Payments & Refunds = Computed Total Due"
    )

    if missing_fields:
        notes.append(
            "Reconciliation could not be completed deterministically because required statement fields "
            f"were missing or unreadable: {', '.join(missing_fields)}."
        )
        steps: List[ReconciliationStep] = []
        if prev_balance is not None:
            steps.append(ReconciliationStep(label="Previous Balance", amount=fmt_dec(prev_balance), operator="+"))
        if has_transactions or has_any_summary_components:
            steps.extend(
                [
                    ReconciliationStep(label="Purchases & Debits", amount=fmt_dec(purchases_used), operator="+"),
                    ReconciliationStep(label="Fees & Interest", amount=fmt_dec(fees_interest_used), operator="+"),
                    ReconciliationStep(label="Taxes & GST", amount=fmt_dec(taxes_used), operator="+"),
                    ReconciliationStep(label="Payments, Refunds & Credits", amount=fmt_dec(payments_refunds_used), operator="-"),
                ]
            )
        if stmt_total_due is not None:
            steps.append(ReconciliationStep(label="Statement Total Due (Extracted)", amount=fmt_dec(stmt_total_due), operator="info"))

        return ReconciliationBreakdown(
            status="INCOMPLETE_DATA",
            formula_summary=formula_summary,
            previous_balance=fmt_dec(prev_balance) if prev_balance is not None else None,
            purchases_and_debits=fmt_dec(purchases_used) if (has_transactions or has_any_summary_components) else None,
            fees_and_interest=fmt_dec(fees_interest_used) if (has_transactions or has_any_summary_components) else None,
            taxes_and_gst=fmt_dec(taxes_used) if (has_transactions or has_any_summary_components) else None,
            payments_and_refunds=fmt_dec(payments_refunds_used) if (has_transactions or has_any_summary_components) else None,
            computed_total_due=None,
            statement_total_due=fmt_dec(stmt_total_due) if stmt_total_due is not None else None,
            variance=None,
            missing_fields=missing_fields,
            notes=notes,
            steps=steps,
            disclaimer=RECONCILIATION_DISCLAIMER,
        )

    assert prev_balance is not None and stmt_total_due is not None

    computed_total_due = (
        prev_balance
        + purchases_used
        + fees_interest_used
        + taxes_used
        - payments_refunds_used
    ).quantize(TWO_DP, rounding=ROUND_HALF_UP)

    variance = (computed_total_due - stmt_total_due).quantize(TWO_DP, rounding=ROUND_HALF_UP)

    steps = [
        ReconciliationStep(
            label="Previous Statement Balance",
            formula="Carried forward opening balance",
            amount=fmt_dec(prev_balance),
            operator="+",
        ),
        ReconciliationStep(
            label="Purchases & Debits",
            formula=f"Sum of extracted debit items ({'itemized' if has_transactions else 'summary'})",
            amount=fmt_dec(purchases_used),
            operator="+",
        ),
        ReconciliationStep(
            label="Finance Charges & Fees",
            formula="Interest, forex markup, late/annual fees",
            amount=fmt_dec(fees_interest_used),
            operator="+",
        ),
        ReconciliationStep(
            label="Taxes & GST",
            formula="IGST / CGST / SGST on fees & charges",
            amount=fmt_dec(taxes_used),
            operator="+",
        ),
        ReconciliationStep(
            label="Payments, Refunds & Waivers",
            formula="Settled repayments, merchant refunds, fee waivers",
            amount=fmt_dec(payments_refunds_used),
            operator="-",
        ),
        ReconciliationStep(
            label="Computed Total Due",
            formula="Deterministic Python Decimal parity check",
            amount=fmt_dec(computed_total_due),
            operator="=",
        ),
        ReconciliationStep(
            label="Statement Total Due (PDF)",
            formula="Closing balance stated on document",
            amount=fmt_dec(stmt_total_due),
            operator="info",
        ),
    ]

    status: ReconciliationStatus
    if abs(variance) > Decimal("0.01"):
        if unknown_tx_count > 0:
            status = "NEEDS_REVIEW"
            notes.append(
                f"Computed total differs from Statement Total Due by INR {fmt_dec(variance)}, and "
                f"{unknown_tx_count} transaction(s) had ambiguous classification (UNKNOWN). "
                "This may reflect OCR omission, unitemized adjustments, reward credits, or classification ambiguity—not necessarily an issuer billing error."
            )
        else:
            status = "DISCREPANCY_FOUND"
            notes.append(
                f"Computed Total Due (INR {fmt_dec(computed_total_due)}) differs from Statement Total Due "
                f"(INR {fmt_dec(stmt_total_due)}) by INR {fmt_dec(variance)}. "
                "Possible explanations include missed PDF line items during extraction, unitemized reward/cashback credits, "
                "EMI principal/interest splits, or rounding differences. This variance alone does not establish an issuer error; "
                "please verify against the original statement PDF."
            )
    elif unknown_tx_count > 0 or flagged_tx_count > 0 or len(extraction.unknowns) > 0:
        status = "NEEDS_REVIEW"
        notes.append(
            f"Arithmetic parity matched Statement Total Due (variance INR {fmt_dec(variance)}), "
            f"but {flagged_tx_count} flagged item(s), {unknown_tx_count} unknown item(s), or "
            f"{len(extraction.unknowns)} extraction note(s) warrant human verification."
        )
    else:
        status = "RECONCILED"
        notes.append(
            f"Exact Decimal arithmetic parity confirmed: computed INR {fmt_dec(computed_total_due)} "
            f"matches extracted Statement Total Due INR {fmt_dec(stmt_total_due)} (variance INR {fmt_dec(variance)})."
        )

    return ReconciliationBreakdown(
        status=status,
        formula_summary=formula_summary,
        previous_balance=fmt_dec(prev_balance),
        purchases_and_debits=fmt_dec(purchases_used),
        fees_and_interest=fmt_dec(fees_interest_used),
        taxes_and_gst=fmt_dec(taxes_used),
        payments_and_refunds=fmt_dec(payments_refunds_used),
        computed_total_due=fmt_dec(computed_total_due),
        statement_total_due=fmt_dec(stmt_total_due),
        variance=fmt_dec(variance),
        missing_fields=missing_fields,
        notes=notes,
        steps=steps,
        disclaimer=RECONCILIATION_DISCLAIMER,
    )
