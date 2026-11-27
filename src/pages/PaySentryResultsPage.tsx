import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Briefcase,
  CheckCircle2,
  GitCommitHorizontal,
  ShieldAlert,
} from 'lucide-react';
import { useFinSaathi } from '../context/FinSaathiContext';
import { RiskBreakdown } from '../components/RiskBreakdown';
import { ScamSignalCard } from '../components/ScamSignalCard';
import { BeneficiaryGraph } from '../components/BeneficiaryGraph';
import { formatDateTime, formatINR } from '../utils/formatters';

export const PaySentryResultsPage: React.FC = () => {
  const { latestPaySentry } = useFinSaathi();

  if (!latestPaySentry) {
    return (
      <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-10 text-center space-y-3">
        <h1 className="text-xl font-bold text-[#f8fafc]">No PaySentry Assessment Yet</h1>
        <p className="text-xs text-[#94a3b8] max-w-md mx-auto">
          Submit a payment message, VPA handle, or screenshot on the PaySentry Check page to inspect scam signals and synthetic beneficiary network features.
        </p>
        <div className="pt-2">
          <Link
            to="/paysentry"
            className="inline-flex items-center gap-2 rounded px-4 py-2 text-xs font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8]"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>Run PaySentry Check</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-numeric text-xs">
            <span className="text-[#4fdbc8] font-semibold">Case {latestPaySentry.case_id}</span>
            <span className="text-[#334155]">·</span>
            <span className="text-[#94a3b8]">{formatDateTime(latestPaySentry.created_at)}</span>
            {latestPaySentry.is_sample_fixture && (
              <>
                <span className="text-[#334155]">·</span>
                <span className="text-[#ffb95f] font-semibold">SAMPLE FIXTURE PREVIEW</span>
              </>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#f8fafc]">
            PaySentry Pre-Payment Assessment Report
          </h1>
          <p className="font-numeric text-xs text-[#94a3b8]">
            Recipient: <span className="text-[#f8fafc]">{latestPaySentry.input_summary.recipient_ref}</span> ·
            Amount:{' '}
            <span className="text-[#f8fafc] font-semibold">
              {formatINR(latestPaySentry.input_summary.amount)}
            </span>{' '}
            · Channel: {latestPaySentry.input_summary.contact_channel} ·{' '}
            {latestPaySentry.input_summary.first_time_payee ? 'First-time payee' : 'Repeat payee'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/paysentry"
            className="inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-medium bg-[#171f33] border border-[#334155] text-[#dae2fd] hover:border-[#14b8a6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>New Check</span>
          </Link>
          <Link
            to="/workbench"
            className="inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold bg-[#222a3d] border border-[#334155] text-[#ffb95f] hover:border-[#ffb95f]"
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Review in Workbench</span>
          </Link>
          <Link
            to="/assistant"
            state={{ caseId: latestPaySentry.case_id }}
            className="inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8]"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Ask Copilot</span>
          </Link>
        </div>
      </div>

      {/* Copilot Narrative */}
      <div className="ai-diagnostic-block rounded-lg p-5 space-y-2">
        <div className="flex items-center justify-between gap-2 font-numeric text-[11px]">
          <span className="font-semibold text-[#ffb95f]">
            AI DIAGNOSTIC · CASE COPILOT EXPLANATION (DECISION SUPPORT)
          </span>
          <span className="text-[#94a3b8]">Case Status: {latestPaySentry.case_status}</span>
        </div>
        <p className="text-sm text-[#f8fafc] leading-relaxed">{latestPaySentry.copilot_explanation}</p>
      </div>

      {/* Deterministic Risk Index Breakdown + Safe Checklist */}
      <RiskBreakdown assessment={latestPaySentry.risk_assessment} />

      {/* Scam Signals + Evidence vs Inference */}
      <ScamSignalCard
        context={latestPaySentry.scam_context}
        evidenceVsInference={latestPaySentry.evidence_vs_inference}
      />

      {/* Synthetic Beneficiary Graph */}
      <BeneficiaryGraph network={latestPaySentry.network_features} />

      {/* Orchestrator Tool Execution Trace */}
      {latestPaySentry.orchestrator_trace && latestPaySentry.orchestrator_trace.length > 0 && (
        <section className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#1e293b]">
            <GitCommitHorizontal className="h-4 w-4 text-[#4fdbc8]" />
            <h2 className="text-sm font-semibold text-[#f8fafc]">
              PaySentry Orchestrator Execution Trace
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {latestPaySentry.orchestrator_trace.map((step, idx) => (
              <div
                key={idx}
                className="rounded bg-[#131b2e] border border-[#222a3d] p-3 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#f8fafc]">{step.role}</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4fdbc8] shrink-0" />
                </div>
                {step.tool && (
                  <p className="font-numeric text-[10px] text-[#4fdbc8] break-all">{step.tool}</p>
                )}
                <p className="text-[11px] text-[#94a3b8] leading-snug">{step.summary}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
