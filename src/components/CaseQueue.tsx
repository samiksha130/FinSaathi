import React, { useMemo, useState } from 'react';
import { Briefcase, RefreshCw } from 'lucide-react';
import { formatDateTime, formatINR } from '../utils/formatters';
import type { CaseStatus, InvestigationCase } from '../types/finsaathi';

interface CaseQueueProps {
  cases: InvestigationCase[];
  selectedCaseId: string | null;
  onSelectCase: (caseId: string) => void;
  loading?: boolean;
  onRefresh?: () => void;
}

const STATUS_FILTERS: Array<{ id: 'ALL' | CaseStatus; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'NEW', label: 'New' },
  { id: 'NEEDS_REVIEW', label: 'Needs Review' },
  { id: 'REVIEWED', label: 'Reviewed' },
  { id: 'CLOSED', label: 'Closed' },
];

export const CaseQueue: React.FC<CaseQueueProps> = ({
  cases,
  selectedCaseId,
  onSelectCase,
  loading = false,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | CaseStatus>('ALL');

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return cases;
    return cases.filter((c) => c.status === statusFilter);
  }, [cases, statusFilter]);

  return (
    <div className="rounded-lg bg-[#171f33] border border-[#1e293b] overflow-hidden flex flex-col">
      <div className="p-4 border-b border-[#1e293b] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#ffb95f]" />
            <h2 className="text-sm font-semibold text-[#f8fafc]">Analyst Case Queue</h2>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh case queue"
              className="flex h-7 w-7 items-center justify-center rounded bg-[#131b2e] border border-[#222a3d] text-[#94a3b8] hover:text-[#4fdbc8]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                statusFilter === item.id
                  ? 'bg-[#14b8a6] text-[#060e20] font-semibold'
                  : 'bg-[#131b2e] text-[#94a3b8] hover:text-[#f8fafc]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-4 space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded bg-[#222a3d] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center space-y-1.5">
          <p className="text-sm font-medium text-[#dae2fd]">Case queue is empty</p>
          <p className="text-xs text-[#94a3b8]">
            {statusFilter === 'ALL'
              ? 'Run a PaySentry check to generate a new synthetic demo case for human analyst review.'
              : `No cases currently have status "${statusFilter}".`}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#1e293b] max-h-[680px] overflow-y-auto">
          {filtered.map((item) => {
            const active = item.case_id === selectedCaseId;
            const tierColor =
              item.tier === 'CRITICAL' || item.tier === 'HIGH'
                ? 'text-[#ffb4ab]'
                : item.tier === 'MODERATE'
                ? 'text-[#ffb95f]'
                : 'text-[#4fdbc8]';

            return (
              <button
                key={item.case_id}
                type="button"
                onClick={() => onSelectCase(item.case_id)}
                className={`w-full text-left p-4 transition-colors ${
                  active ? 'bg-[#222a3d]' : 'hover:bg-[#131b2e]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-numeric text-xs font-bold text-[#4fdbc8]">
                    {item.case_id}
                  </span>
                  <span className={`font-numeric text-[11px] font-bold ${tierColor}`}>
                    {item.risk_index}/100 · {item.tier}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#f8fafc] mt-1 line-clamp-1">
                  {item.title}
                </p>
                <p className="font-numeric text-[11px] text-[#94a3b8] truncate mt-0.5">
                  {item.recipient_ref} · {formatINR(item.amount_inr, { showDecimals: false })}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#64748b]">
                  <span className="font-numeric text-[#dae2fd]">{item.status}</span>
                  <span>{formatDateTime(item.updated_at)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
