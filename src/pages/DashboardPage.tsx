import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  Briefcase,
  FileSearch,
  FileUp,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useFinSaathi } from '../context/FinSaathiContext';
import { SummaryCard } from '../components/SummaryCard';
import { ReconciliationBadge } from '../components/ReconciliationBadge';
import { formatDateTime, formatINR, formatShortDate } from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const {
    selectedStatement,
    latestPaySentry,
    cases,
    riskOverview,
    samplePreviewEnabled,
    setSamplePreviewEnabled,
  } = useFinSaathi();

  const openCases = cases.filter((c) => c.status === 'NEW' || c.status === 'NEEDS_REVIEW');

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-numeric text-xs text-[#4fdbc8]">
            FinSaathi · Financial Intelligence & Pre-Payment Threat Protection
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
            Command Overview
          </h1>
          <p className="text-sm text-[#94a3b8] max-w-2xl">
            Deterministic statement reconciliation, pre-payment scam analysis, source-labelled exposure history, and evidence-backed analyst review.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/statements/upload"
            className="inline-flex items-center gap-2 rounded px-4 py-2.5 text-xs font-semibold bg-[#171f33] border border-[#334155] text-[#f8fafc] hover:border-[#14b8a6] hover:text-[#4fdbc8] transition-colors whitespace-nowrap"
          >
            <FileUp className="h-4 w-4" />
            <span>Upload Statement PDF</span>
          </Link>
          <Link
            to="/paysentry"
            className="inline-flex items-center gap-2 rounded px-4 py-2.5 text-xs font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8] transition-colors whitespace-nowrap"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>Check Suspicious Payment</span>
          </Link>
        </div>
      </div>

      {/* Empty Workspace State when backend is offline and preview fixtures are hidden */}
      {!selectedStatement && !latestPaySentry && cases.length === 0 && (
        <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-8 text-center space-y-3">
          <h2 className="text-lg font-semibold text-[#f8fafc]">No Live Records Loaded Yet</h2>
          <p className="text-xs text-[#94a3b8] max-w-lg mx-auto leading-relaxed">
            Upload a credit card statement PDF or run a PaySentry pre-payment check once your local FastAPI backend is running, or enable clearly labelled sample preview fixtures to explore all screens now.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setSamplePreviewEnabled(true)}
              className="rounded px-4 py-2 text-xs font-semibold bg-[#ee9800] text-[#060e20] hover:bg-[#ffb95f] transition-colors"
            >
              Load Sample Preview Fixtures
            </button>
            <Link
              to="/statements/upload"
              className="rounded px-4 py-2 text-xs font-semibold bg-[#222a3d] border border-[#334155] text-[#f8fafc] hover:border-[#14b8a6]"
            >
              Go to Statement Upload
            </Link>
          </div>
        </div>
      )}

      {/* Top 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SummaryCard
          label="Latest Statement Due"
          value={selectedStatement ? formatINR(selectedStatement.total_due) : '—'}
          subtext={
            selectedStatement
              ? `${selectedStatement.issuer || 'Unknown Issuer'} · Due ${formatShortDate(selectedStatement.due_date)}`
              : 'Upload a PDF to reconcile'
          }
          sourceLabel={selectedStatement?.is_sample_fixture ? 'Sample Fixture' : 'Statement PDF'}
          tone="teal"
        />

        <SummaryCard
          label="Fee & GST Burden"
          value={riskOverview?.fee_and_interest_burden_inr ? formatINR(riskOverview.fee_and_interest_burden_inr) : '—'}
          subtext="Extracted fees, interest & 18% IGST across analysed statements"
          sourceLabel={riskOverview?.is_sample_fixture ? 'Sample Fixture' : 'Decimal Sum'}
          tone="amber"
        />

        <SummaryCard
          label="Latest PaySentry Index"
          value={latestPaySentry ? `${latestPaySentry.risk_assessment.risk_index}/100` : '—'}
          subtext={
            latestPaySentry
              ? `${latestPaySentry.risk_assessment.tier} · Prototype heuristic index`
              : 'No payment checks run yet'
          }
          sourceLabel={latestPaySentry?.is_sample_fixture ? 'Sample Fixture' : 'PaySentry'}
          tone={
            latestPaySentry && latestPaySentry.risk_assessment.risk_index >= 70
              ? 'crimson'
              : latestPaySentry && latestPaySentry.risk_assessment.risk_index >= 40
              ? 'amber'
              : 'teal'
          }
        />

        <SummaryCard
          label="Open Analyst Cases"
          value={`${openCases.length}`}
          subtext={`${cases.length} total synthetic demo cases in review queue`}
          sourceLabel="Human Review"
          tone={openCases.length > 0 ? 'amber' : 'teal'}
        />
      </section>

      {/* Main 2-Column Pillars Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Pillar 1: Financial Intelligence */}
        <section className="lg:col-span-7 rounded-lg bg-[#171f33] border border-[#1e293b] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e293b]">
              <div className="flex items-center gap-2">
                <FileSearch className="h-4.5 w-4.5 text-[#4fdbc8]" />
                <h2 className="text-base font-semibold text-[#f8fafc]">
                  1. Financial Intelligence
                </h2>
              </div>
              {selectedStatement && (
                <ReconciliationBadge
                  status={selectedStatement.reconciliation.status}
                  variance={selectedStatement.reconciliation.variance}
                />
              )}
            </div>

            {selectedStatement ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#94a3b8]">
                      {selectedStatement.issuer || 'Credit Card Statement'}
                      {selectedStatement.card_last4 ? ` · Ending ••${selectedStatement.card_last4}` : ''}
                    </p>
                    <p className="font-numeric text-2xl font-bold text-[#f8fafc] mt-0.5">
                      {formatINR(selectedStatement.total_due)}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-[#94a3b8]">Minimum Due</p>
                    <p className="font-numeric text-sm font-semibold text-[#ffb95f]">
                      {formatINR(selectedStatement.minimum_due)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 rounded-lg bg-[#131b2e] border border-[#222a3d] p-3 text-xs">
                  <div>
                    <span className="block text-[#94a3b8]">Purchases</span>
                    <span className="font-numeric font-semibold text-[#f8fafc]">
                      {formatINR(selectedStatement.purchases_total, { showDecimals: false })}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#94a3b8]">Fees & Interest</span>
                    <span className="font-numeric font-semibold text-[#ffb95f]">
                      {formatINR(selectedStatement.fees_total)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#94a3b8]">GST / Tax</span>
                    <span className="font-numeric font-semibold text-[#4fdbc8]">
                      {formatINR(selectedStatement.tax_total)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#bbcac6] leading-relaxed">
                  {selectedStatement.reconciliation.notes[0] || selectedStatement.reconciliation.formula_summary}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#94a3b8]">
                Upload a credit card PDF statement to run Gemini structured extraction and Python Decimal reconciliation.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/statements/analysis"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4fdbc8] hover:underline"
            >
              <span>Inspect Statement Analysis & Audit Ledger</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/statements/upload"
              className="text-xs text-[#94a3b8] hover:text-[#f8fafc]"
            >
              Upload another PDF
            </Link>
          </div>
        </section>

        {/* Pillar 2: PaySentry Protection */}
        <section className="lg:col-span-5 rounded-lg bg-[#171f33] border border-[#1e293b] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1e293b]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4.5 w-4.5 text-[#4fdbc8]" />
                <h2 className="text-base font-semibold text-[#f8fafc]">
                  2. PaySentry Pre-Payment Guard
                </h2>
              </div>
              <span className="font-numeric text-[11px] text-[#94a3b8]">Decision Support</span>
            </div>

            {latestPaySentry ? (
              <div className="space-y-3">
                <div className="rounded-lg bg-[#131b2e] border border-[#ef4444]/40 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-numeric text-xs font-bold text-[#ffb4ab]">
                      {latestPaySentry.risk_assessment.tier} ({latestPaySentry.risk_assessment.risk_index}/100)
                    </span>
                    <span className="font-numeric text-[11px] text-[#94a3b8]">
                      {latestPaySentry.case_id}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#f8fafc]">
                    {latestPaySentry.scam_context.suspected_scam_category || 'Payment Risk Check'}
                  </p>
                  <p className="font-numeric text-xs text-[#94a3b8] truncate">
                    Target: {latestPaySentry.input_summary.recipient_ref} ·{' '}
                    {formatINR(latestPaySentry.input_summary.amount, { showDecimals: false })}
                  </p>
                </div>

                <p className="text-xs text-[#bbcac6] leading-relaxed line-clamp-3">
                  {latestPaySentry.copilot_explanation}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                Analyze suspicious UPI IDs, SMS/WhatsApp urgency scripts, and payment screenshots before authorizing a transfer.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#1e293b] flex items-center justify-between gap-3">
            <Link
              to="/paysentry/results"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4fdbc8] hover:underline"
            >
              <span>Open Latest Assessment</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/paysentry"
              className="rounded bg-[#222a3d] border border-[#334155] px-3 py-1.5 text-xs font-medium text-[#f8fafc] hover:border-[#14b8a6]"
            >
              New Check
            </Link>
          </div>
        </section>
      </div>

      {/* Bottom 2-Column Row: Pillar 3 (Personal Risk) + Pillar 4 (Workbench) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Pillar 3: Personal Risk Intelligence */}
        <section className="lg:col-span-6 rounded-lg bg-[#171f33] border border-[#1e293b] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1e293b]">
              <div className="flex items-center gap-2">
                <Activity className="h-4.5 w-4.5 text-[#4fdbc8]" />
                <h2 className="text-base font-semibold text-[#f8fafc]">
                  3. Personal Risk Overview
                </h2>
              </div>
              <span className="font-numeric text-[11px] text-[#ffb95f]">Not a Credit Score</span>
            </div>

            {riskOverview ? (
              <div className="space-y-2.5">
                {riskOverview.indicators.slice(0, 3).map((ind) => (
                  <div
                    key={ind.id}
                    className="rounded bg-[#131b2e] border border-[#222a3d] px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#f8fafc] truncate">{ind.label}</p>
                      <p className="font-numeric text-[11px] text-[#64748b] truncate">
                        {ind.source_type} · {ind.observed_date} · {ind.evidence_ref}
                      </p>
                    </div>
                    <span
                      className={`font-numeric text-xs font-bold shrink-0 ${
                        ind.severity === 'ELEVATED'
                          ? 'text-[#ffb4ab]'
                          : ind.severity === 'CAUTION'
                          ? 'text-[#ffb95f]'
                          : 'text-[#4fdbc8]'
                      }`}
                    >
                      {ind.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#94a3b8]">
                Source-labelled indicators appear here once statements or PaySentry checks exist.
              </p>
            )}

            <div className="rounded bg-[#060e20] border border-[#222a3d] p-2.5 flex items-start gap-2 text-[11px] text-[#94a3b8]">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#64748b]" />
              <span>
                Prototype exposure overview built only from this user’s analysed statements and PaySentry history. Never a credit rating.
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1e293b] flex items-center justify-between">
            <Link
              to="/risk-overview"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4fdbc8] hover:underline"
            >
              <span>View Full Source-Labelled Overview</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-1.5 text-xs text-[#94a3b8] hover:text-[#4fdbc8]"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Open Scoped Assistant</span>
            </Link>
          </div>
        </section>

        {/* Pillar 4: Banking Investigation Workbench */}
        <section className="lg:col-span-6 rounded-lg bg-[#171f33] border border-[#1e293b] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1e293b]">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4.5 w-4.5 text-[#ffb95f]" />
                <h2 className="text-base font-semibold text-[#f8fafc]">
                  4. Banking Investigation Workbench
                </h2>
              </div>
              <span className="font-numeric text-[11px] text-[#ffb95f]">Synthetic Demo Queue</span>
            </div>

            {cases.length > 0 ? (
              <div className="space-y-2.5">
                {cases.slice(0, 3).map((c) => (
                  <Link
                    key={c.case_id}
                    to="/workbench"
                    className="block rounded bg-[#131b2e] border border-[#222a3d] hover:border-[#475569] px-3.5 py-2.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-numeric text-xs font-bold text-[#4fdbc8]">{c.case_id}</span>
                      <span className="font-numeric text-[11px] text-[#ffb95f]">
                        {c.status} · {c.risk_index}/100 ({c.tier})
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#f8fafc] mt-0.5 truncate">{c.title}</p>
                    <p className="font-numeric text-[11px] text-[#64748b] mt-0.5">
                      {c.recipient_ref} · {formatDateTime(c.updated_at)}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#94a3b8]">No investigation cases in queue.</p>
            )}
          </div>

          <div className="pt-3 border-t border-[#1e293b] flex items-center justify-between">
            <Link
              to="/workbench"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffb95f] hover:underline"
            >
              <span>Open Human Analyst Workbench</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {samplePreviewEnabled && (
              <span className="font-numeric text-[11px] text-[#64748b]">Sample Fixtures Active</span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
