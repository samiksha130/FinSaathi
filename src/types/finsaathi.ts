export type ReconciliationStatus =
  | 'RECONCILED'
  | 'DISCREPANCY_FOUND'
  | 'INCOMPLETE_DATA'
  | 'NEEDS_REVIEW';

export type CaseStatus = 'NEW' | 'NEEDS_REVIEW' | 'REVIEWED' | 'CLOSED';

export type ReviewerDecision =
  | 'PENDING'
  | 'CONFIRMED_SCAM_PATTERN'
  | 'FALSE_POSITIVE_BENIGN'
  | 'ESCALATED_FOR_HUMAN_FOLLOWUP'
  | 'NEEDS_MORE_INFO';

export type RiskTier = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export interface EvidenceCitation {
  id: string;
  source_type: 'STATEMENT' | 'TRANSACTION' | 'MESSAGE' | 'GRAPH' | 'CALCULATION';
  label: string;
  page?: number | null;
  line?: number | null;
  excerpt?: string | null;
  date?: string | null;
}

export interface TransactionItem {
  id: string;
  date: string | null;
  description: string;
  merchant_category?: string | null;
  amount: string; // Decimal string
  type: 'DEBIT' | 'CREDIT' | 'FEE' | 'INTEREST' | 'TAX' | 'PAYMENT' | 'REFUND' | 'UNKNOWN';
  currency?: string;
  source_page?: number | null;
  source_line?: number | null;
  source_excerpt?: string | null;
  flag_reason?: string | null;
  needs_review?: boolean;
  extraction_confidence?: 'HIGH' | 'MEDIUM' | 'LOW';
  fee_breakdown?: {
    base_amount: string;
    forex_markup?: string | null;
    gst_amount?: string | null;
    notes?: string | null;
  } | null;
}

export interface ReconciliationStep {
  label: string;
  formula?: string | null;
  amount: string; // Decimal string
  operator: '+' | '-' | '=' | 'info';
}

export interface ReconciliationBreakdown {
  status: ReconciliationStatus;
  formula_summary: string;
  previous_balance: string | null;
  purchases_and_debits: string | null;
  fees_and_interest: string | null;
  taxes_and_gst: string | null;
  payments_and_refunds: string | null;
  computed_total_due: string | null;
  statement_total_due: string | null;
  variance: string | null;
  missing_fields: string[];
  notes: string[];
  steps: ReconciliationStep[];
  disclaimer: string;
}

export interface StatementAnalysis {
  statement_id: string;
  filename: string;
  uploaded_at: string;
  issuer: string | null;
  card_product?: string | null;
  card_last4?: string | null;
  statement_period_start: string | null;
  statement_period_end: string | null;
  statement_date: string | null;
  due_date: string | null;
  previous_balance: string | null;
  total_due: string | null;
  current_outstanding?: string | null;
  minimum_due: string | null;
  credit_limit?: string | null;
  available_credit?: string | null;
  purchases_total: string | null;
  payments_total: string | null;
  refunds_total: string | null;
  fees_total: string | null;
  interest_total: string | null;
  tax_total: string | null;
  reconciliation: ReconciliationBreakdown;
  extraction_status?: 'COMPLETE' | 'PARTIAL' | 'NEEDS_REVIEW';
  transactions: TransactionItem[];
  ai_diagnostic_summary?: string | null;
  ai_diagnostic_citations?: EvidenceCitation[];
  unknowns: string[];
  is_sample_fixture?: boolean;
}

export interface ScamContext {
  suspected_scam_category: string | null;
  urgency_language: boolean;
  threat_or_coercion: boolean;
  impersonation_claim: string | null;
  secrecy_request: boolean;
  OTP_or_PIN_request: boolean;
  remote_access_request: boolean;
  suspicious_link_or_QR: boolean;
  payment_instruction: string | null;
  extracted_entities: string[];
  evidence_quotes: string[];
  confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  unknowns: string[];
}

export interface RiskContribution {
  factor: string;
  key: 'social_engineering' | 'beneficiary_network' | 'transaction_behaviour' | 'context_inconsistency';
  score: number;
  max_score: number;
  reason_codes: string[];
  explanation: string;
}

export interface GraphNode {
  id: string;
  label: string;
  node_type: 'TARGET' | 'SENDER' | 'MULE_HUB' | 'CASH_OUT' | 'FLAGGED_DEMO' | 'ORDINARY';
  bank_label?: string;
  flagged: boolean;
  inflow_inr?: string;
  outflow_inr?: string;
  synthetic_tag: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  tx_id: string;
  amount_inr: string;
  timestamp: string;
  channel: string;
}

export interface BeneficiaryNetworkFeatures {
  recipient_ref: string;
  found_in_synthetic_graph: boolean;
  window_hours: number;
  distinct_incoming_counterparties: number;
  distinct_outgoing_counterparties: number;
  transaction_velocity_per_24h: number;
  total_inflow_inr: string;
  total_outflow_inr: string;
  pass_through_ratio: number;
  avg_holding_time_hours?: number | null;
  shortest_path_to_flagged_node: number | null;
  evidence_tx_ids: string[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  synthetic_notice: string;
}

export interface RiskAssessment {
  risk_index: number; // 0-100 deterministic heuristic prototype index
  tier: RiskTier;
  is_heuristic_prototype: true;
  methodology_note: string;
  contributions: RiskContribution[];
  reason_codes: string[];
  evidence_ids: string[];
  limitations: string[];
  recommended_human_checks: string[];
  safe_action_checklist: string[];
}

export interface PaySentryAnalyzeRequest {
  amount: string;
  currency: string;
  recipient_ref: string;
  first_time_payee: boolean;
  stated_purpose: string;
  contact_channel: string;
  message_text: string;
  user_context?: string;
  screenshot?: File | null;
}

export interface PaySentryAnalysisResult {
  analysis_id: string;
  case_id: string;
  created_at: string;
  input_summary: {
    amount: string;
    currency: string;
    recipient_ref: string;
    first_time_payee: boolean;
    stated_purpose: string;
    contact_channel: string;
    message_text: string;
    user_context?: string;
  };
  scam_context: ScamContext;
  network_features: BeneficiaryNetworkFeatures;
  risk_assessment: RiskAssessment;
  copilot_explanation: string;
  evidence_vs_inference: {
    observed_evidence: string[];
    model_inferences: string[];
  };
  orchestrator_trace: Array<{
    role: string;
    tool?: string;
    status: 'OK' | 'WARNING' | 'FALLBACK';
    summary: string;
  }>;
  case_status: CaseStatus;
  is_sample_fixture?: boolean;
}

export interface InvestigationCase {
  case_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  status: CaseStatus;
  reviewer_decision?: ReviewerDecision;
  analyst_note: string;
  assigned_analyst?: string;
  recipient_ref: string;
  amount_inr: string;
  risk_index: number;
  tier: RiskTier;
  scam_category: string;
  scam_context: ScamContext;
  network_features: BeneficiaryNetworkFeatures;
  risk_assessment: RiskAssessment;
  copilot_explanation: string;
  evidence_ids: string[];
  is_synthetic_demo: boolean;
  is_sample_fixture?: boolean;
}

export interface RiskOverviewIndicator {
  id: string;
  label: string;
  value: string;
  severity: 'NORMAL' | 'CAUTION' | 'ELEVATED';
  source_type: 'STATEMENT' | 'PAYSENTRY' | 'CASE_QUEUE';
  source_label: string;
  observed_date: string;
  evidence_ref: string;
  detail: string;
}

export interface PersonalRiskOverview {
  generated_at: string;
  prototype_disclaimer: string;
  statements_analyzed_count: number;
  paysentry_checks_count: number;
  high_risk_warnings_count: number;
  unresolved_cases_count: number;
  fee_and_interest_burden_inr: string | null;
  indicators: RiskOverviewIndicator[];
  recent_case_refs: Array<{
    case_id: string;
    recipient_ref: string;
    tier: RiskTier;
    status: CaseStatus;
    created_at: string;
  }>;
  is_sample_fixture?: boolean;
}

export interface ChatAuditRow {
  label: string;
  amount: string;
  highlight?: boolean;
  is_total?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  scope_label?: string;
  verification_mode?: 'DETERMINISTIC_CALC' | 'SCOPED_AI_WITH_EVIDENCE' | 'UNSUPPORTED_SCOPE' | 'ERROR';
  evidence_refs?: EvidenceCitation[];
  audit_ledger?: {
    title: string;
    subtitle?: string;
    rows: ChatAuditRow[];
  } | null;
  limitations?: string | null;
}

export interface BackendHealth {
  status: 'ok' | 'degraded' | 'offline';
  service?: string;
  gemini_model?: string;
  gemini_configured?: boolean;
  database?: string;
  api_base_url: string;
  checked_at: string;
  error_message?: string;
}
