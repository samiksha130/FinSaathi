/**
 * FinSaathi API Client (Frontend-Only)
 * All network requests to the Python FastAPI backend live exclusively in this module.
 * Reads VITE_API_BASE_URL (default: http://localhost:8000/api).
 * Never calls Gemini directly from browser code and never silently mocks failed backend calls.
 */

const DEFAULT_API_BASE = 'http://localhost:8000/api';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE
).replace(/\/+$/, '');

export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {{ code?: string, status?: number, detail?: unknown, requestId?: string | null }} [meta]
   */
  constructor(message, meta = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = meta.code || 'API_ERROR';
    this.status = meta.status || 0;
    this.detail = meta.detail || null;
    this.requestId = meta.requestId || null;
  }
}

/**
 * Low-level fetch wrapper with timeout & clear backend-offline classification.
 * @param {string} path
 * @param {RequestInit & { timeoutMs?: number }} [options]
 */
async function apiRequest(path, options = {}) {
  const { timeoutMs = 45000, headers = {}, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  try {
    const response = await fetch(url, {
      ...rest,
      headers,
      signal: controller.signal,
    });

    const requestId = response.headers.get('X-Request-ID');
    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => '');

    if (!response.ok) {
      const serverMessage =
        (payload && typeof payload === 'object' && (payload.message || payload.detail)) ||
        (typeof payload === 'string' && payload) ||
        `Request failed with HTTP ${response.status}`;

      throw new ApiError(
        typeof serverMessage === 'string' ? serverMessage : JSON.stringify(serverMessage),
        {
          code: response.status === 422 || response.status === 400 ? 'VALIDATION_ERROR' : 'SERVER_ERROR',
          status: response.status,
          detail: payload,
          requestId,
        }
      );
    }

    return payload;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err && err.name === 'AbortError') {
      throw new ApiError(
        'The FastAPI backend took too long to respond. Please retry or check server logs.',
        { code: 'TIMEOUT', status: 408 }
      );
    }
    throw new ApiError(
      `Cannot reach FinSaathi FastAPI backend at ${API_BASE_URL}. Ensure the Python server is running on port 8000.`,
      { code: 'BACKEND_UNAVAILABLE', status: 0, detail: err?.message || String(err) }
    );
  } finally {
    clearTimeout(timer);
  }
}

/** GET /api/health */
export async function checkHealth() {
  return apiRequest('/health', { method: 'GET', timeoutMs: 4000 });
}

/** POST /api/statements/analyze */
export async function analyzeStatementPdf(file, options = {}) {
  const formData = new FormData();
  formData.append('file', file);
  if (options.password) {
    formData.append('pdf_password', options.password);
  }
  return apiRequest('/statements/analyze', {
    method: 'POST',
    body: formData,
    timeoutMs: 90000,
  });
}

/** GET /api/statements */
export async function listStatements() {
  return apiRequest('/statements', { method: 'GET' });
}

/** GET /api/statements/{statement_id} */
export async function getStatementAnalysis(statementId) {
  return apiRequest(`/statements/${encodeURIComponent(statementId)}`, { method: 'GET' });
}

/** GET /api/statements/{statement_id}/transactions */
export async function getStatementTransactions(statementId) {
  return apiRequest(`/statements/${encodeURIComponent(statementId)}/transactions`, { method: 'GET' });
}

/** POST /api/paysentry/analyze */
export async function analyzePaySentry(payload) {
  const formData = new FormData();
  formData.append('amount', String(payload.amount));
  formData.append('currency', payload.currency || 'INR');
  formData.append('recipient_ref', payload.recipient_ref);
  formData.append('first_time_payee', String(Boolean(payload.first_time_payee)));
  formData.append('stated_purpose', payload.stated_purpose || '');
  formData.append('contact_channel', payload.contact_channel || 'SMS');
  formData.append('message_text', payload.message_text || '');
  if (payload.user_context) {
    formData.append('user_context', payload.user_context);
  }
  if (payload.screenshot) {
    formData.append('screenshot', payload.screenshot);
  }

  return apiRequest('/paysentry/analyze', {
    method: 'POST',
    body: formData,
    timeoutMs: 90000,
  });
}

/** GET /api/cases */
export async function listCases(statusFilter = '') {
  const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
  return apiRequest(`/cases${query}`, { method: 'GET' });
}

/** GET /api/cases/{case_id} */
export async function getCaseDetail(caseId) {
  return apiRequest(`/cases/${encodeURIComponent(caseId)}`, { method: 'GET' });
}

/** PATCH /api/cases/{case_id} */
export async function updateCaseReview(caseId, updatePayload) {
  return apiRequest(`/cases/${encodeURIComponent(caseId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatePayload),
  });
}

/** GET /api/risk/overview */
export async function getPersonalRiskOverview() {
  return apiRequest('/risk/overview', { method: 'GET' });
}

/** POST /api/chat */
export async function sendScopedChat(chatPayload) {
  return apiRequest('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(chatPayload),
    timeoutMs: 60000,
  });
}
