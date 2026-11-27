from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


CaseStatus = Literal["NEW", "NEEDS_REVIEW", "REVIEWED", "CLOSED"]
RiskTier = Literal["LOW", "MODERATE", "HIGH", "CRITICAL"]
ReviewerDecision = Literal[
    "PENDING",
    "CONFIRMED_SCAM_PATTERN",
    "FALSE_POSITIVE_BENIGN",
    "ESCALATED_FOR_HUMAN_FOLLOWUP",
    "NEEDS_MORE_INFO",
]


class ScamContext(BaseModel):
    """Pydantic-validated structured output for Gemini PaySentry multimodal context analysis."""

    suspected_scam_category: Optional[str] = None
    urgency_language: bool = False
    threat_or_coercion: bool = False
    impersonation_claim: Optional[str] = None
    secrecy_request: bool = False
    OTP_or_PIN_request: bool = False
    remote_access_request: bool = False
    suspicious_link_or_QR: bool = False
    payment_instruction: Optional[str] = None
    extracted_entities: List[str] = Field(default_factory=list)
    evidence_quotes: List[str] = Field(default_factory=list)
    confidence: Literal["LOW", "MEDIUM", "HIGH"] = "MEDIUM"
    unknowns: List[str] = Field(default_factory=list)


class GraphNode(BaseModel):
    id: str
    label: str
    node_type: Literal["TARGET", "SENDER", "MULE_HUB", "CASH_OUT", "FLAGGED_DEMO", "ORDINARY"]
    bank_label: Optional[str] = None
    flagged: bool = False
    inflow_inr: Optional[str] = None
    outflow_inr: Optional[str] = None
    synthetic_tag: str = "SYNTHETIC DEMO NODE"


class GraphEdge(BaseModel):
    source: str
    target: str
    tx_id: str
    amount_inr: str
    timestamp: str
    channel: str


class BeneficiaryNetworkFeatures(BaseModel):
    recipient_ref: str
    found_in_synthetic_graph: bool
    window_hours: int
    distinct_incoming_counterparties: int
    distinct_outgoing_counterparties: int
    transaction_velocity_per_24h: float
    total_inflow_inr: str
    total_outflow_inr: str
    pass_through_ratio: float
    avg_holding_time_hours: Optional[float] = None
    shortest_path_to_flagged_node: Optional[int] = None
    evidence_tx_ids: List[str] = Field(default_factory=list)
    nodes: List[GraphNode] = Field(default_factory=list)
    edges: List[GraphEdge] = Field(default_factory=list)
    synthetic_notice: str = (
        "SYNTHETIC DEMO NETWORK ONLY: Computed over fictional SQLite/NetworkX seed data. "
        "No live bank, UPI, NPCI, or credit-bureau lookup was performed."
    )


class RiskContribution(BaseModel):
    factor: str
    key: Literal[
        "social_engineering",
        "beneficiary_network",
        "transaction_behaviour",
        "context_inconsistency",
    ]
    score: int
    max_score: int
    reason_codes: List[str] = Field(default_factory=list)
    explanation: str


class RiskAssessment(BaseModel):
    risk_index: int = Field(ge=0, le=100)
    tier: RiskTier
    is_heuristic_prototype: Literal[True] = True
    methodology_note: str
    contributions: List[RiskContribution]
    reason_codes: List[str] = Field(default_factory=list)
    evidence_ids: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)
    recommended_human_checks: List[str] = Field(default_factory=list)
    safe_action_checklist: List[str] = Field(default_factory=list)


class PaySentryInputSummary(BaseModel):
    amount: str
    currency: str = "INR"
    recipient_ref: str
    first_time_payee: bool = True
    stated_purpose: str = ""
    contact_channel: str = "SMS"
    message_text: str = ""
    user_context: str = ""


class OrchestratorTraceStep(BaseModel):
    role: str
    tool: Optional[str] = None
    status: Literal["OK", "WARNING", "FALLBACK"] = "OK"
    summary: str


class EvidenceVsInference(BaseModel):
    observed_evidence: List[str] = Field(default_factory=list)
    model_inferences: List[str] = Field(default_factory=list)


class PaySentryAnalysisResponse(BaseModel):
    analysis_id: str
    case_id: str
    created_at: str
    input_summary: PaySentryInputSummary
    scam_context: ScamContext
    network_features: BeneficiaryNetworkFeatures
    risk_assessment: RiskAssessment
    copilot_explanation: str
    evidence_vs_inference: EvidenceVsInference
    orchestrator_trace: List[OrchestratorTraceStep] = Field(default_factory=list)
    case_status: CaseStatus = "NEEDS_REVIEW"


class InvestigationCaseResponse(BaseModel):
    case_id: str
    title: str
    created_at: str
    updated_at: str
    status: CaseStatus
    reviewer_decision: ReviewerDecision = "PENDING"
    analyst_note: str = ""
    assigned_analyst: str = "Human Review Queue (Demo)"
    recipient_ref: str
    amount_inr: str
    risk_index: int
    tier: RiskTier
    scam_category: str
    scam_context: ScamContext
    network_features: BeneficiaryNetworkFeatures
    risk_assessment: RiskAssessment
    copilot_explanation: str
    evidence_ids: List[str] = Field(default_factory=list)
    is_synthetic_demo: bool = True


class CaseReviewUpdateRequest(BaseModel):
    status: CaseStatus
    reviewer_decision: ReviewerDecision = "PENDING"
    analyst_note: str = Field(default="", max_length=2000)


class RiskOverviewIndicator(BaseModel):
    id: str
    label: str
    value: str
    severity: Literal["NORMAL", "CAUTION", "ELEVATED"]
    source_type: Literal["STATEMENT", "PAYSENTRY", "CASE_QUEUE"]
    source_label: str
    observed_date: str
    evidence_ref: str
    detail: str


class PersonalRiskCaseRef(BaseModel):
    case_id: str
    recipient_ref: str
    tier: RiskTier
    status: CaseStatus
    created_at: str


class PersonalRiskOverviewResponse(BaseModel):
    generated_at: str
    prototype_disclaimer: str
    statements_analyzed_count: int
    paysentry_checks_count: int
    high_risk_warnings_count: int
    unresolved_cases_count: int
    fee_and_interest_burden_inr: Optional[str] = None
    indicators: List[RiskOverviewIndicator] = Field(default_factory=list)
    recent_case_refs: List[PersonalRiskCaseRef] = Field(default_factory=list)
