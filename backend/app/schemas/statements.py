from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


ReconciliationStatus = Literal[
    "RECONCILED",
    "DISCREPANCY_FOUND",
    "INCOMPLETE_DATA",
    "NEEDS_REVIEW",
]

TransactionType = Literal[
    "DEBIT",
    "CREDIT",
    "FEE",
    "INTEREST",
    "TAX",
    "PAYMENT",
    "REFUND",
    "UNKNOWN",
]


class EvidenceCitation(BaseModel):
    id: str
    source_type: Literal["STATEMENT", "TRANSACTION", "MESSAGE", "GRAPH", "CALCULATION"]
    label: str
    page: Optional[int] = None
    line: Optional[int] = None
    excerpt: Optional[str] = None
    date: Optional[str] = None


class FeeBreakdown(BaseModel):
    base_amount: str
    forex_markup: Optional[str] = None
    gst_amount: Optional[str] = None
    notes: Optional[str] = None


class ExtractedTransaction(BaseModel):
    date: Optional[str] = None
    description: str
    merchant_category: Optional[str] = None
    amount: str = Field(description="Unsigned decimal string, e.g. '18450.00'")
    type: TransactionType = "UNKNOWN"
    currency: str = "INR"
    source_page: Optional[int] = None
    source_line: Optional[int] = None
    source_excerpt: Optional[str] = None
    flag_reason: Optional[str] = None
    needs_review: bool = False
    extraction_confidence: Literal["HIGH", "MEDIUM", "LOW"] = "HIGH"
    fee_breakdown: Optional[FeeBreakdown] = None


class TransactionItem(ExtractedTransaction):
    id: str


class GeminiStatementExtraction(BaseModel):
    """Pydantic schema enforced on Gemini multimodal PDF extraction.
    All unreadable or missing values MUST be preserved as null, never guessed.
    """

    issuer: Optional[str] = None
    card_product: Optional[str] = None
    card_last4: Optional[str] = None
    statement_period_start: Optional[str] = None
    statement_period_end: Optional[str] = None
    statement_date: Optional[str] = None
    due_date: Optional[str] = None
    previous_balance: Optional[str] = None
    total_due: Optional[str] = None
    current_outstanding: Optional[str] = None
    minimum_due: Optional[str] = None
    credit_limit: Optional[str] = None
    available_credit: Optional[str] = None
    purchases_total: Optional[str] = None
    payments_total: Optional[str] = None
    refunds_total: Optional[str] = None
    fees_total: Optional[str] = None
    interest_total: Optional[str] = None
    tax_total: Optional[str] = None
    transactions: List[ExtractedTransaction] = Field(default_factory=list)
    ai_diagnostic_summary: Optional[str] = None
    unknowns: List[str] = Field(default_factory=list)


class ReconciliationStep(BaseModel):
    label: str
    formula: Optional[str] = None
    amount: str
    operator: Literal["+", "-", "=", "info"]


class ReconciliationBreakdown(BaseModel):
    status: ReconciliationStatus
    formula_summary: str
    previous_balance: Optional[str] = None
    purchases_and_debits: Optional[str] = None
    fees_and_interest: Optional[str] = None
    taxes_and_gst: Optional[str] = None
    payments_and_refunds: Optional[str] = None
    computed_total_due: Optional[str] = None
    statement_total_due: Optional[str] = None
    variance: Optional[str] = None
    missing_fields: List[str] = Field(default_factory=list)
    notes: List[str] = Field(default_factory=list)
    steps: List[ReconciliationStep] = Field(default_factory=list)
    disclaimer: str


class StatementAnalysisResponse(BaseModel):
    statement_id: str
    filename: str
    uploaded_at: str
    issuer: Optional[str] = None
    card_product: Optional[str] = None
    card_last4: Optional[str] = None
    statement_period_start: Optional[str] = None
    statement_period_end: Optional[str] = None
    statement_date: Optional[str] = None
    due_date: Optional[str] = None
    previous_balance: Optional[str] = None
    total_due: Optional[str] = None
    current_outstanding: Optional[str] = None
    minimum_due: Optional[str] = None
    credit_limit: Optional[str] = None
    available_credit: Optional[str] = None
    purchases_total: Optional[str] = None
    payments_total: Optional[str] = None
    refunds_total: Optional[str] = None
    fees_total: Optional[str] = None
    interest_total: Optional[str] = None
    tax_total: Optional[str] = None
    reconciliation: ReconciliationBreakdown
    extraction_status: Literal["COMPLETE", "PARTIAL", "NEEDS_REVIEW"] = "COMPLETE"
    transactions: List[TransactionItem] = Field(default_factory=list)
    ai_diagnostic_summary: Optional[str] = None
    ai_diagnostic_citations: List[EvidenceCitation] = Field(default_factory=list)
    unknowns: List[str] = Field(default_factory=list)
