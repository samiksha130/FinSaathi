import React, { useEffect, useState } from 'react';
import { AlertTriangle, Briefcase, Info } from 'lucide-react';
import { useFinSaathi } from '../context/FinSaathiContext';
import { CaseQueue } from '../components/CaseQueue';
import { AnalystCasePanel } from '../components/AnalystCasePanel';
import { ApiError, updateCaseReview } from '../services/api';
import type { CaseStatus, ReviewerDecision } from '../types/finsaathi';

export const InvestigationWorkbenchPage: React.FC = () => {
  const {
    cases,
    casesLoading,
    casesError,
    refreshCases,
    upsertCase,
    pushToast,
  } = useFinSaathi();

  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (cases.length > 0 && (!selectedCaseId || !cases.some((c) => c.case_id === selectedCaseId))) {
      setSelectedCaseId(cases[0].case_id);
    }
  }, [cases, selectedCaseId]);

  const selectedCase = cases.find((c) => c.case_id === selectedCaseId) || null;

  const handleSaveReview = async (
    caseId: string,
    payload: { status: CaseStatus; reviewer_decision: ReviewerDecision; analyst_note: string }
  ) => {
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await updateCaseReview(caseId, payload);
      upsertCase(updated);
      pushToast({
        tone: 'success',
        title: `Case ${caseId} Updated`,
        message: `Status set to ${updated.status} in SQLite via FastAPI.`,
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Failed to update case status on the FastAPI backend.';
      setSaveError(msg);
      pushToast({
        tone: 'error',
        title: 'Review Update Failed',
        message: msg,
      });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 font-numeric text-xs text-[#ffb95f]">
          <Briefcase className="h-4 w-4" />
          <span className="font-semibold">SYNTHETIC DEMO WORKBENCH · HUMAN ANALYST REVIEW</span>
        </div>
        <h1 className="text-2xl font-bold text-[#f8fafc]">Banking Investigation Workbench</h1>
        <p className="text-sm text-[#94a3b8] max-w-3xl">
          Evidence-backed demo cases combining structured scam-context extraction, synthetic beneficiary network topology, and deterministic prototype risk scoring for human triage.
        </p>
      </div>

      {/* Compliance Guardrail Banner */}
      <div className="rounded-lg bg-[#131b2e] border border-[#334155] px-4 py-3 flex items-start gap-2.5 text-xs text-[#bbcac6]">
        <Info className="h-4 w-4 text-[#ffb95f] shrink-0 mt-0.5" />
        <span>
          <strong className="text-[#f8fafc]">Simulation & Training Workbench:</strong> All beneficiary graph nodes and seed cases are synthetic demo fixtures. Human status transitions (<span className="font-numeric">NEW / NEEDS_REVIEW / REVIEWED / CLOSED</span>) persist only in local SQLite and never freeze accounts or block payments.
        </span>
      </div>

      {casesError && cases.length === 0 && (
        <div className="rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/50 p-4 flex items-start gap-2.5 text-xs text-[#ffb4ab]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#ef4444]" />
          <span>{casesError}</span>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-4">
          <CaseQueue
            cases={cases}
            selectedCaseId={selectedCaseId}
            onSelectCase={(id) => {
              setSelectedCaseId(id);
              setSaveError(null);
            }}
            loading={casesLoading}
            onRefresh={refreshCases}
          />
        </div>

        <div className="xl:col-span-8">
          <AnalystCasePanel
            caseData={selectedCase}
            onSaveReview={handleSaveReview}
            saving={saving}
            saveError={saveError}
          />
        </div>
      </div>
    </div>
  );
};
