import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, Info, RefreshCw, ShieldAlert } from 'lucide-react';
import { useFinSaathi } from '../context/FinSaathiContext';
import { SummaryCard } from '../components/SummaryCard';
import { formatDateTime, formatINR } from '../utils/formatters';

export const PersonalRiskOverviewPage: React.FC = () => {
  const { riskOverview, riskLoading, riskError, refreshRiskOverview } = useFinSaathi();

  if (riskLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-lg bg-[#171f33] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-lg bg-[#171f33] animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-lg bg-[#171f33] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-numeric text-xs">
            <Activity className="h-4 w-4 text-[#4fdbc8]" />
            <span className="text-[#4fdbc8] font-semibold">
              PROTOTYPE EXPOSURE OVERVIEW · SOURCE-LABELLED
            </span>
            {riskOverview?.is_sample_fixture && (
              <span className="text-[#ffb95f]">· SAMPLE FIXTURE</span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#f8fafc]">Personal Risk Intelligence</h1>
          <p className="text-sm text-[#94a3b8] max-w-2xl">
            Aggregates only this user’s analysed credit-card statements and PaySentry safety checks, with explicit date, source, and evidence references for every indicator.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshRiskOverview}
          className="inline-flex items-center gap-2 rounded px-3.5 py-2 text-xs font-medium bg-[#171f33] border border-[#334155] text-[#dae2fd] hover:border-[#14b8a6] self-start sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Overview</span>
        </button>
      </div>

      {/* Mandatory Non-Credit-Score Disclaimer */}
      <div className="rounded-lg bg-[#131b2e] border border-[#f59e0b]/40 p-4 flex items-start gap-3 text-xs">
        <Info className="h-4.5 w-4.5 text-[#ffb95f] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-[#f8fafc]">
            Prototype Exposure Overview — Not a Credit Score or Regulated Advice
          </p>
          <p className="text-[#bbcac6] leading-relaxed">
            {riskOverview?.prototype_disclaimer ||
              'FinSaathi does not compute CIBIL/Experian credit scores, default probabilities, financial health grades, or calibrated fraud risk predictions. Every indicator below is traced strictly to your analysed statement PDFs and PaySentry history.'}
          </p>
        </div>
      </div>

      {riskError && !riskOverview && (
        <div className="rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/50 p-4 flex items-start gap-2.5 text-xs text-[#ffb4ab]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#ef4444]" />
          <span>{riskError}</span>
        </div>
      )}

      {!riskOverview ? (
        <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-[#f8fafc]">No Personal History Yet</h2>
          <p className="text-xs text-[#94a3b8] max-w-md mx-auto">
            Upload a statement PDF or run a PaySentry payment check to populate source-labelled indicators here.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              to="/statements/upload"
              className="rounded px-4 py-2 text-xs font-semibold bg-[#14b8a6] text-[#060e20]"
            >
              Upload Statement
            </Link>
            <Link
              to="/paysentry"
              className="rounded px-4 py-2 text-xs font-semibold bg-[#222a3d] border border-[#334155] text-[#f8fafc]"
            >
              Run PaySentry Check
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Summary Counts Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard
              label="Fee & Interest Burden"
              value={formatINR(riskOverview.fee_and_interest_burden_inr, { fallback: '₹0.00' })}
              subtext={`Across ${riskOverview.statements_analyzed_count} analysed statement(s)`}
              sourceLabel="Statements"
              tone="amber"
            />
            <SummaryCard
              label="PaySentry Safety Checks"
              value={`${riskOverview.paysentry_checks_count}`}
              subtext="Pre-payment checks logged in this workspace"
              sourceLabel="PaySentry"
              tone="teal"
            />
            <SummaryCard
              label="High / Critical Warnings"
              value={`${riskOverview.high_risk_warnings_count}`}
              subtext="Checks returning HIGH or CRITICAL prototype tier"
              sourceLabel="PaySentry"
              tone={riskOverview.high_risk_warnings_count > 0 ? 'crimson' : 'teal'}
            />
            <SummaryCard
              label="Unresolved Review Cases"
              value={`${riskOverview.unresolved_cases_count}`}
              subtext="Cases with status NEW or NEEDS_REVIEW"
              sourceLabel="Case Queue"
              tone={riskOverview.unresolved_cases_count > 0 ? 'amber' : 'teal'}
            />
          </section>

          {/* Source-Labelled Indicators Table */}
          <section className="rounded-lg bg-[#171f33] border border-[#1e293b] overflow-hidden">
            <div className="p-4 border-b border-[#1e293b] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#f8fafc]">
                Source-Labelled Exposure Indicators ({riskOverview.indicators.length})
              </h2>
              <span className="font-numeric text-[11px] text-[#94a3b8]">
                Generated: {formatDateTime(riskOverview.generated_at)}
              </span>
            </div>

            {riskOverview.indicators.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#94a3b8]">
                No indicators recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#131b2e] border-b border-[#1e293b] text-[11px] font-medium text-[#94a3b8]">
                      <th className="py-2.5 px-4">Indicator & Detail</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">Source</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">Observed Date</th>
                      <th className="py-2.5 px-4">Evidence Reference</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">Observed Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e293b] text-xs">
                    {riskOverview.indicators.map((ind) => (
                      <tr key={ind.id} className="hover:bg-[#1e293b]/40">
                        <td className="py-3.5 px-4 align-top max-w-md">
                          <p className="font-semibold text-[#f8fafc]">{ind.label}</p>
                          <p className="text-[#94a3b8] mt-0.5 leading-relaxed">{ind.detail}</p>
                        </td>
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <span className="font-numeric text-[11px] text-[#4fdbc8] block">
                            {ind.source_type}
                          </span>
                          <span className="text-[11px] text-[#94a3b8]">{ind.source_label}</span>
                        </td>
                        <td className="py-3.5 px-4 align-top font-numeric text-[#dae2fd] whitespace-nowrap">
                          {ind.observed_date}
                        </td>
                        <td className="py-3.5 px-4 align-top font-numeric text-[11px] text-[#bbcac6] max-w-xs">
                          {ind.evidence_ref}
                        </td>
                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          <span
                            className={`font-numeric font-bold ${
                              ind.severity === 'ELEVATED'
                                ? 'text-[#ffb4ab]'
                                : ind.severity === 'CAUTION'
                                ? 'text-[#ffb95f]'
                                : 'text-[#4fdbc8]'
                            }`}
                          >
                            {ind.value}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Recent PaySentry Case History */}
          <section className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e293b]">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#ffb95f]" />
                <h2 className="text-sm font-semibold text-[#f8fafc]">
                  Linked PaySentry Case History
                </h2>
              </div>
              <Link to="/workbench" className="text-xs font-medium text-[#4fdbc8] hover:underline">
                Open Workbench →
              </Link>
            </div>

            {riskOverview.recent_case_refs.length === 0 ? (
              <p className="text-xs text-[#94a3b8]">No PaySentry cases logged yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {riskOverview.recent_case_refs.map((ref) => (
                  <Link
                    key={ref.case_id}
                    to="/workbench"
                    className="rounded bg-[#131b2e] border border-[#222a3d] hover:border-[#14b8a6] p-3.5 space-y-1 transition-colors"
                  >
                    <div className="flex items-center justify-between font-numeric text-xs">
                      <span className="font-bold text-[#4fdbc8]">{ref.case_id}</span>
                      <span
                        className={
                          ref.tier === 'CRITICAL' || ref.tier === 'HIGH'
                            ? 'text-[#ffb4ab] font-semibold'
                            : 'text-[#4fdbc8]'
                        }
                      >
                        {ref.tier}
                      </span>
                    </div>
                    <p className="font-numeric text-[11px] text-[#dae2fd] truncate">
                      {ref.recipient_ref}
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      Status: {ref.status} · {formatDateTime(ref.created_at)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
