from __future__ import annotations

from app.schemas.statements import ExtractedTransaction, GeminiStatementExtraction
from app.services.reconciliation import reconcile_statement


def test_exact_balance_reconciled_with_decimal_precision():
    """Verify exact Decimal parity (including values that drift in IEEE 754 floats)."""
    extraction = GeminiStatementExtraction(
        issuer="Demo HDFC Bank",
        previous_balance="1000.10",
        total_due="1420.60",
        transactions=[
            ExtractedTransaction(description="Retail Purchase A", amount="500.20", type="DEBIT"),
            ExtractedTransaction(description="Forex Markup Fee", amount="100.25", type="FEE"),
            ExtractedTransaction(description="IGST 18% on Markup", amount="18.05", type="TAX"),
            ExtractedTransaction(description="Merchant Refund", amount="98.00", type="REFUND"),
            ExtractedTransaction(description="NEFT Partial Payment", amount="100.00", type="PAYMENT"),
        ],
    )
    # 1000.10 + 500.20 + 100.25 + 18.05 - (98.00 + 100.00) = 1420.60
    recon = reconcile_statement(extraction)
    assert recon.status == "RECONCILED"
    assert recon.computed_total_due == "1420.60"
    assert recon.statement_total_due == "1420.60"
    assert recon.variance == "0.00"
    assert recon.missing_fields == []


def test_missing_critical_fields_returns_incomplete_data():
    extraction = GeminiStatementExtraction(
        issuer="Demo ICICI",
        previous_balance=None,
        total_due=None,
        transactions=[
            ExtractedTransaction(description="Dining", amount="850.00", type="DEBIT"),
        ],
    )
    recon = reconcile_statement(extraction)
    assert recon.status == "INCOMPLETE_DATA"
    assert "previous_balance" in recon.missing_fields
    assert "total_due" in recon.missing_fields
    assert recon.computed_total_due is None


def test_discrepancy_found_never_blames_issuer_solely():
    extraction = GeminiStatementExtraction(
        issuer="Demo Axis",
        previous_balance="5000.00",
        total_due="7500.00",
        transactions=[
            ExtractedTransaction(description="Flight Booking", amount="2000.00", type="DEBIT"),
            ExtractedTransaction(description="Finance Interest", amount="250.00", type="INTEREST"),
            ExtractedTransaction(description="GST 18%", amount="45.00", type="TAX"),
        ],
    )
    # Computed = 7295.00 vs Statement = 7500.00 -> Variance -205.00
    recon = reconcile_statement(extraction)
    assert recon.status == "DISCREPANCY_FOUND"
    assert recon.computed_total_due == "7295.00"
    assert recon.variance == "-205.00"
    combined_notes = " ".join(recon.notes).lower()
    assert "does not establish an issuer error" in combined_notes
    assert "verify" in combined_notes


def test_ambiguous_unknown_transaction_sets_needs_review():
    extraction = GeminiStatementExtraction(
        issuer="Demo SBI Card",
        previous_balance="2000.00",
        total_due="2500.00",
        transactions=[
            ExtractedTransaction(description="Grocery Store", amount="500.00", type="DEBIT"),
            ExtractedTransaction(
                description="Unreadable Adjustment Line",
                amount="125.00",
                type="UNKNOWN",
                needs_review=True,
                flag_reason="Unclear CR/DR sign on scan",
            ),
        ],
    )
    recon = reconcile_statement(extraction)
    assert recon.status == "NEEDS_REVIEW"
    assert any("UNKNOWN" in note for note in recon.notes)


def test_statement_total_due_vs_current_outstanding_distinction():
    extraction = GeminiStatementExtraction(
        issuer="Demo Kotak",
        previous_balance="0.00",
        total_due="12000.00",
        current_outstanding="15400.00",
        transactions=[
            ExtractedTransaction(description="Electronics Purchase", amount="12000.00", type="DEBIT"),
        ],
    )
    recon = reconcile_statement(extraction)
    assert recon.status == "RECONCILED"
    assert recon.variance == "0.00"
    assert any("Current Outstanding" in n for n in recon.notes)
