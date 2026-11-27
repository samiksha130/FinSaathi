import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  API_BASE_URL,
  ApiError,
  checkHealth,
  getPersonalRiskOverview,
  listCases,
  listStatements,
} from '../services/api';
import {
  SAMPLE_CASES,
  SAMPLE_PAYSENTRY_RESULT,
  SAMPLE_RISK_OVERVIEW,
  SAMPLE_STATEMENTS,
} from '../data/demoData';
import type {
  BackendHealth,
  InvestigationCase,
  PaySentryAnalysisResult,
  PersonalRiskOverview,
  StatementAnalysis,
} from '../types/finsaathi';

export interface ToastNotice {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
}

interface FinSaathiContextValue {
  health: BackendHealth;
  refreshHealth: () => Promise<void>;
  /**
   * Explicit visual preview toggle for sample fixtures when the FastAPI backend is offline
   * or empty. Sample fixtures are ALWAYS labelled as preview data and never shown as real API results.
   */
  samplePreviewEnabled: boolean;
  setSamplePreviewEnabled: (enabled: boolean) => void;

  statements: StatementAnalysis[];
  selectedStatement: StatementAnalysis | null;
  selectStatementById: (id: string) => void;
  addOrUpdateStatement: (stmt: StatementAnalysis) => void;
  statementsLoading: boolean;
  statementsError: string | null;
  refreshStatements: () => Promise<void>;

  latestPaySentry: PaySentryAnalysisResult | null;
  setLatestPaySentry: (res: PaySentryAnalysisResult | null) => void;

  cases: InvestigationCase[];
  casesLoading: boolean;
  casesError: string | null;
  refreshCases: () => Promise<void>;
  upsertCase: (item: InvestigationCase) => void;

  riskOverview: PersonalRiskOverview | null;
  riskLoading: boolean;
  riskError: string | null;
  refreshRiskOverview: () => Promise<void>;

  toasts: ToastNotice[];
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const FinSaathiContext = createContext<FinSaathiContextValue | null>(null);

export const FinSaathiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [health, setHealth] = useState<BackendHealth>({
    status: 'offline',
    api_base_url: API_BASE_URL,
    checked_at: new Date().toISOString(),
  });

  // Start with sample preview available so reviewers can inspect UI immediately,
  // while clearly flagging every sample fixture as "SAMPLE PREVIEW — NOT LIVE ANALYSIS".
  const [samplePreviewEnabled, setSamplePreviewEnabled] = useState<boolean>(true);

  const [liveStatements, setLiveStatements] = useState<StatementAnalysis[]>([]);
  const [statementsLoading, setStatementsLoading] = useState<boolean>(false);
  const [statementsError, setStatementsError] = useState<string | null>(null);
  const [selectedStatementId, setSelectedStatementId] = useState<string | null>(null);

  const [livePaySentry, setLivePaySentry] = useState<PaySentryAnalysisResult | null>(null);

  const [liveCases, setLiveCases] = useState<InvestigationCase[]>([]);
  const [casesLoading, setCasesLoading] = useState<boolean>(false);
  const [casesError, setCasesError] = useState<string | null>(null);

  const [liveRiskOverview, setLiveRiskOverview] = useState<PersonalRiskOverview | null>(null);
  const [riskLoading, setRiskLoading] = useState<boolean>(false);
  const [riskError, setRiskError] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((toast: Omit<ToastNotice, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshStatements = useCallback(async () => {
    setStatementsLoading(true);
    setStatementsError(null);
    try {
      const data = await listStatements();
      setLiveStatements(Array.isArray(data) ? data : []);
      if (Array.isArray(data) && data.length > 0) {
        setSelectedStatementId((curr) => curr || data[0].statement_id);
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to fetch statements.';
      setStatementsError(message);
    } finally {
      setStatementsLoading(false);
    }
  }, []);

  const refreshCases = useCallback(async () => {
    setCasesLoading(true);
    setCasesError(null);
    try {
      const data = await listCases();
      setLiveCases(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to fetch investigation cases.';
      setCasesError(message);
    } finally {
      setCasesLoading(false);
    }
  }, []);

  const refreshRiskOverview = useCallback(async () => {
    setRiskLoading(true);
    setRiskError(null);
    try {
      const data = await getPersonalRiskOverview();
      setLiveRiskOverview(data);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to fetch personal risk overview.';
      setRiskError(message);
    } finally {
      setRiskLoading(false);
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await checkHealth();
      setHealth({
        status: res.status || 'ok',
        service: res.service,
        gemini_model: res.gemini_model,
        gemini_configured: res.gemini_configured,
        database: res.database,
        api_base_url: API_BASE_URL,
        checked_at: new Date().toISOString(),
      });
      // Once live backend is detected, disable sample preview automatically & fetch live records
      setSamplePreviewEnabled(false);
      await Promise.allSettled([refreshStatements(), refreshCases(), refreshRiskOverview()]);
    } catch (err) {
      setHealth({
        status: 'offline',
        api_base_url: API_BASE_URL,
        checked_at: new Date().toISOString(),
        error_message: err instanceof ApiError ? err.message : 'FastAPI backend unreachable',
      });
    }
  }, [refreshCases, refreshRiskOverview, refreshStatements]);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const statements = useMemo(() => {
    if (liveStatements.length > 0) return liveStatements;
    return samplePreviewEnabled ? SAMPLE_STATEMENTS : [];
  }, [liveStatements, samplePreviewEnabled]);

  const selectedStatement = useMemo(() => {
    if (statements.length === 0) return null;
    if (selectedStatementId) {
      const match = statements.find((s) => s.statement_id === selectedStatementId);
      if (match) return match;
    }
    return statements[0];
  }, [statements, selectedStatementId]);

  const cases = useMemo(() => {
    if (liveCases.length > 0) return liveCases;
    return samplePreviewEnabled ? SAMPLE_CASES : [];
  }, [liveCases, samplePreviewEnabled]);

  const latestPaySentry = useMemo(() => {
    if (livePaySentry) return livePaySentry;
    return samplePreviewEnabled ? SAMPLE_PAYSENTRY_RESULT : null;
  }, [livePaySentry, samplePreviewEnabled]);

  const riskOverview = useMemo(() => {
    if (liveRiskOverview) return liveRiskOverview;
    return samplePreviewEnabled ? SAMPLE_RISK_OVERVIEW : null;
  }, [liveRiskOverview, samplePreviewEnabled]);

  const addOrUpdateStatement = useCallback((stmt: StatementAnalysis) => {
    setLiveStatements((prev) => {
      const filtered = prev.filter((item) => item.statement_id !== stmt.statement_id);
      return [stmt, ...filtered];
    });
    setSelectedStatementId(stmt.statement_id);
    setSamplePreviewEnabled(false);
  }, []);

  const upsertCase = useCallback((item: InvestigationCase) => {
    setLiveCases((prev) => {
      const base = prev.length > 0 ? prev : samplePreviewEnabled ? SAMPLE_CASES : [];
      const exists = base.some((c) => c.case_id === item.case_id);
      if (exists) {
        return base.map((c) => (c.case_id === item.case_id ? item : c));
      }
      return [item, ...base];
    });
  }, [samplePreviewEnabled]);

  const value: FinSaathiContextValue = {
    health,
    refreshHealth,
    samplePreviewEnabled,
    setSamplePreviewEnabled,
    statements,
    selectedStatement,
    selectStatementById: setSelectedStatementId,
    addOrUpdateStatement,
    statementsLoading,
    statementsError,
    refreshStatements,
    latestPaySentry,
    setLatestPaySentry: (res) => {
      setLivePaySentry(res);
      if (res && !res.is_sample_fixture) {
        setSamplePreviewEnabled(false);
      }
    },
    cases,
    casesLoading,
    casesError,
    refreshCases,
    upsertCase,
    riskOverview,
    riskLoading,
    riskError,
    refreshRiskOverview,
    toasts,
    pushToast,
    dismissToast,
  };

  return <FinSaathiContext.Provider value={value}>{children}</FinSaathiContext.Provider>;
};

export function useFinSaathi() {
  const ctx = useContext(FinSaathiContext);
  if (!ctx) {
    throw new Error('useFinSaathi must be used inside FinSaathiProvider');
  }
  return ctx;
}
