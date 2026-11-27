import type {
  CaseStatus,
  ChatMessage,
  InvestigationCase,
  PaySentryAnalysisResult,
  PaySentryAnalyzeRequest,
  PersonalRiskOverview,
  ReviewerDecision,
  StatementAnalysis,
  TransactionItem,
} from '../types/finsaathi';

export const API_BASE_URL: string;

export class ApiError extends Error {
  code: string;
  status: number;
  detail: unknown;
  requestId: string | null;
  constructor(
    message: string,
    meta?: { code?: string; status?: number; detail?: unknown; requestId?: string | null }
  );
}

export function checkHealth(): Promise<{
  status: 'ok' | 'degraded';
  service: string;
  gemini_model: string;
  gemini_configured: boolean;
  database: string;
}>;

export function analyzeStatementPdf(
  file: File,
  options?: { password?: string }
): Promise<StatementAnalysis>;

export function listStatements(): Promise<StatementAnalysis[]>;
export function getStatementAnalysis(statementId: string): Promise<StatementAnalysis>;
export function getStatementTransactions(statementId: string): Promise<TransactionItem[]>;

export function analyzePaySentry(
  payload: PaySentryAnalyzeRequest
): Promise<PaySentryAnalysisResult>;

export function listCases(statusFilter?: string): Promise<InvestigationCase[]>;
export function getCaseDetail(caseId: string): Promise<InvestigationCase>;
export function updateCaseReview(
  caseId: string,
  updatePayload: { status: CaseStatus; reviewer_decision?: ReviewerDecision; analyst_note: string }
): Promise<InvestigationCase>;

export function getPersonalRiskOverview(): Promise<PersonalRiskOverview>;

export function sendScopedChat(chatPayload: {
  question: string;
  statement_id?: string | null;
  case_id?: string | null;
}): Promise<ChatMessage>;
