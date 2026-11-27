import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RiskAssessment } from '../types/finsaathi';

interface RiskBreakdownProps {
  assessment: RiskAssessment;
}

export const RiskBreakdown: React.FC<RiskBreakdownProps> = ({ assessment }) => {
  const isCritical = assessment.tier === 'CRITICAL';
  const isHigh = assessment.tier === 'HIGH';
  const isModerate = assessment.tier === 'MODERATE';

  const accentText =
    isCritical || isHigh
      ? 'text-[#ffb4ab]'
      : isModerate
      ? 'text-[#ffb95f]'
      : 'text-[#4fdbc8]';

  const barBg =
    isCritical || isHigh
      ? 'bg-[#ef4444]'
      : isModerate
      ? 'bg-[#f59e0b]'
      : 'bg-[#14b8a6]';

  const borderTone =
    isCritical || isHigh
      ? 'border-[#ef4444]/50'
      : isModerate
      ? 'border-[#f59e0b]/45'
      : 'border-[#14b8a6]/45';

  return (
    <div className="space-y-5">
      {/* Deterministic Heuristic Score Banner */}
      <div className={`rounded-lg bg-[#171f33] border ${borderTone} p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-numeric font-semibold">
              {isCritical || isHigh ? (
                <ShieldAlert className="h-4 w-4 text-[#ef4444]" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-[#14b8a6]" />
              )}
              <span className={accentText}>
                PROTOTYPE RISK TIER: {assessment.tier} · DETERMINISTIC ENGINE
              </span>
            </div>
            <h3 className="text-lg font-bold text-[#f8fafc]">
              Heuristic Prototype Risk Index Breakdown
            </h3>
            <p className="text-xs text-[#94a3b8] max-w-2xl leading-relaxed">
              {assessment.methodology_note}
            </p>
          </div>

          <div className="shrink-0 sm:text-right">
            <div className={`font-numeric text-4xl font-bold tracking-tight ${accentText}`}>
              {assessment.risk_index}
              <span className="text-lg text-[#64748b]">/100</span>
            </div>
            <p className="font-numeric text-[11px] text-[#94a3b8]">Heuristic Index (Not Fraud %)</p>
          </div>
        </div>

        {/* 4 Documented Factor Contributions */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {assessment.contributions.map((item) => {
            const pct = item.max_score > 0 ? Math.min(100, Math.round((item.score / item.max_score) * 100)) : 0;
            const itemBar =
              pct >= 75 ? 'bg-[#ef4444]' : pct >= 45 ? 'bg-[#f59e0b]' : 'bg-[#14b8a6]';

            return (
              <div
                key={item.key}
                className="rounded-lg bg-[#131b2e] border border-[#222a3d] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#f8fafc]">{item.factor}</span>
                  <span className="font-numeric text-xs font-bold text-[#dae2fd]">
                    {item.score} / {item.max_score}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#222a3d] overflow-hidden">
                  <div className={`h-full rounded-full ${itemBar}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-[#94a3b8] leading-relaxed">{item.explanation}</p>
                {item.reason_codes.length > 0 && (
                  <p className="font-numeric text-[11px] text-[#64748b]">
                    Codes: {item.reason_codes.join(' · ')}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Evidence IDs */}
        {assessment.evidence_ids.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#1e293b] flex flex-wrap items-center gap-2 text-xs text-[#94a3b8]">
            <span className="font-medium text-[#dae2fd]">Evidence Transaction IDs:</span>
            <span className="font-numeric text-[#4fdbc8]">
              {assessment.evidence_ids.join(' · ')}
            </span>
          </div>
        )}
      </div>

      {/* Safe Action Checklist & Human Checks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg bg-[#171f33] border border-[#14b8a6]/35 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#4fdbc8]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Pre-Payment Safe Action Checklist</span>
          </div>
          <ul className="space-y-2 text-xs text-[#dae2fd] leading-relaxed">
            {assessment.safe_action_checklist.map((step, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className={`mt-1 h-1.5 w-1.5 rounded-full shrink-0 ${barBg}`} />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#ffb95f]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Recommended Independent Human Checks</span>
          </div>
          <ul className="space-y-2 text-xs text-[#bbcac6] leading-relaxed list-disc pl-4">
            {assessment.recommended_human_checks.map((chk, i) => (
              <li key={i}>{chk}</li>
            ))}
          </ul>
          <div className="pt-2 border-t border-[#1e293b] flex items-start gap-2 text-[11px] text-[#94a3b8]">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#64748b]" />
            <span>{assessment.limitations.join(' ')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
