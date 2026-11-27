import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Save } from 'lucide-react';
import { BeneficiaryGraph } from './BeneficiaryGraph';
import { RiskBreakdown } from './RiskBreakdown';
import { ScamSignalCard } from './ScamSignalCard';
import { formatDateTime, formatINR } from '../utils/formatters';
import type { CaseStatus, InvestigationCase, ReviewerDecision } from '../types/finsaathi';

interface AnalystCasePanelProps {
  caseData: InvestigationCase | null;
  onSaveReview: (
    caseId: string,
    payload: { status: CaseStatus; reviewer_decision: ReviewerDecision; analyst_note: string }
  ) => Promise<void>;
  saving?: boolean;
  saveError?: string | null;
}

const STATUS_OPTIONS: CaseStatus[] = ['NEW', 'NEEDS_REVIEW', 'REVIEWED', 'CLOSED'];

const DECISION_OPTIONS: Array<{ value: ReviewerDecision; label: string }> = [
  { value: 'PENDING', label: 'PENDING — Awaiting Triage' },
  { value: 'CONFIRMED_SCAM_PATTERN', label: 'CONFIRMED_SCAM_PATTERN (Advisory)' },
  { value: 'FALSE_POSITIVE_BENIGN', label: 'FALSE_POSITIVE_BENIGN' },
  { value: 'ESCALATED_FOR_HUMAN_FOLLOWUP', label: 'ESCALATED_FOR_HUMAN_FOLLOWUP' },
  { value: 'NEEDS_MORE_INFO', label: 'NEEDS_MORE_INFO' },
];

export const AnalystCasePanel: React.FC<AnalystCasePanelProps> = ({
  caseData,
  onSaveReview,
  saving = false,
  saveError = null,
}) => {
  const [status, setStatus] = useState<CaseStatus>('NEEDS_REVIEW');
  const [reviewerDecision, setReviewerDecision] = useState<ReviewerDecision>('PENDING');
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (caseData) {
      setStatus(caseData.status);
      setReviewerDecision(caseData.reviewer_decision || 'PENDING');
      setNote(caseData.analyst_note || '');
      setSavedNotice(false);
    }
  }, [caseData]);

  if (!caseData) {
    return (
      <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-10 text-center space-y-2">
        <p className="text-base font-semibold text-[#f8fafc]">Select a Case to Inspect</p>
        <p className="text-xs text-[#94a3b8]">
          Choose an evidence-backed demo investigation case from the queue to inspect graph signals and record human review notes.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(false);
    await onSaveReview(caseData.case_id, {
      status,
      reviewer_decision: reviewerDecision,
      analyst_note: note,
    });
    setSavedNotice(true);
  };

  return (
    <div className="space-y-5">
      {/* Case Header Card */}
      <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 font-numeric text-xs">
              <span className="text-[#4fdbc8] font-bold">{caseData.case_id}</span>
              <span className="text-[#334155]">·</span>
              <span className="text-[#ffb95f]">SYNTHETIC DEMO CASE</span>
              {caseData.is_sample_fixture && (
                <>
                  <span className="text-[#334155]">·</span>
                  <span className="text-[#94a3b8]">SAMPLE FIXTURE PREVIEW</span>
                </>
              )}
            </div>
            <h2 className="text-xl font-bold text-[#f8fafc]">{caseData.title}</h2>
            <p className="text-xs text-[#94a3b8]">
              Recipient: <span className="font-numeric text-[#dae2fd]">{caseData.recipient_ref}</span> · Amount:{' '}
              <span className="font-numeric text-[#f8fafc] font-semibold">{formatINR(caseData.amount_inr)}</span> · Updated:{' '}
              {formatDateTime(caseData.updated_at)}
            </p>
          </div>

          <div className="text-right">
            <span className="font-numeric text-xs font-semibold px-2.5 py-1 rounded border border-[#334155] bg-[#131b2e] text-[#dae2fd]">
              Status: {caseData.status}
            </span>
          </div>
        </div>

        {/* Copilot Explanation */}
        <div className="ai-diagnostic-block rounded-lg p-4 space-y-1.5">
          <p className="font-numeric text-[11px] font-semibold text-[#ffb95f]">
            AI CASE COPILOT SUMMARY · DECISION SUPPORT ONLY
          </p>
          <p className="text-sm text-[#dae2fd] leading-relaxed">{caseData.copilot_explanation}</p>
        </div>
      </div>

      {/* Human Review Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-lg bg-[#171f33] border border-[#14b8a6]/35 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e293b]">
          <div>
            <h3 className="text-base font-semibold text-[#f8fafc]">Human Analyst Review & Disposition</h3>
            <p className="text-xs text-[#94a3b8]">
              Record review status and rationale. No automated account freeze, payment block, or bank action is triggered.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="case-review-status" className="block text-xs font-medium text-[#bbcac6]">
              Review Status
            </label>
            <select
              id="case-review-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as CaseStatus)}
              className="w-full rounded bg-[#060e20] border border-[#334155] px-3 py-2.5 font-numeric text-xs text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-[#0b1326]">
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="case-reviewer-decision" className="block text-xs font-medium text-[#bbcac6]">
              Human Reviewer Decision
            </label>
            <select
              id="case-reviewer-decision"
              value={reviewerDecision}
              onChange={(e) => setReviewerDecision(e.target.value as ReviewerDecision)}
              className="w-full rounded bg-[#060e20] border border-[#334155] px-3 py-2.5 font-numeric text-xs text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
            >
              {DECISION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#0b1326]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="case-analyst-note" className="block text-xs font-medium text-[#bbcac6]">
              Analyst Investigation Note
            </label>
            <textarea
              id="case-analyst-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Document observed graph evidence, verification steps, and human disposition rationale..."
              className="w-full rounded bg-[#060e20] border border-[#334155] p-3 text-xs text-[#f8fafc] placeholder:text-[#64748b] focus:outline-none focus:border-[#14b8a6]"
            />
          </div>
        </div>

        {saveError && (
          <div
            role="alert"
            className="rounded bg-[#ef4444]/10 border border-[#ef4444]/50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#ffb4ab]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#ef4444]" />
            <span>{saveError}</span>
          </div>
        )}

        {savedNotice && !saveError && (
          <div className="rounded bg-[#14b8a6]/10 border border-[#14b8a6]/45 px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#4fdbc8]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Case review status and analyst note updated via FastAPI.</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-[11px] text-[#94a3b8]">
            <Info className="h-3.5 w-3.5 text-[#ffb95f] shrink-0" />
            <span>Demo workbench only — does not execute live bank blocks or NPCI advisories.</span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded px-4 py-2 text-xs font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving Review...' : 'Save Human Review'}</span>
          </button>
        </div>
      </form>

      {/* Evidence Modules */}
      <BeneficiaryGraph network={caseData.network_features} />
      <RiskBreakdown assessment={caseData.risk_assessment} />
      <ScamSignalCard context={caseData.scam_context} />
    </div>
  );
};
