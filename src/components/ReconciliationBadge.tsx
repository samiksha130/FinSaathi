import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { ReconciliationStatus } from '../types/finsaathi';

interface ReconciliationBadgeProps {
  status: ReconciliationStatus;
  variance?: string | null;
}

const STATUS_META: Record<
  ReconciliationStatus,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  RECONCILED: {
    label: 'RECONCILED',
    className: 'bg-[#0d9488]/15 border-[#14b8a6] text-[#4fdbc8]',
    icon: CheckCircle2,
  },
  DISCREPANCY_FOUND: {
    label: 'DISCREPANCY FOUND',
    className: 'bg-[#ef4444]/15 border-[#ef4444] text-[#ffb4ab]',
    icon: AlertCircle,
  },
  INCOMPLETE_DATA: {
    label: 'INCOMPLETE DATA',
    className: 'bg-[#f59e0b]/15 border-[#f59e0b] text-[#ffb95f]',
    icon: HelpCircle,
  },
  NEEDS_REVIEW: {
    label: 'NEEDS REVIEW',
    className: 'bg-[#f59e0b]/15 border-[#f59e0b] text-[#ffb95f]',
    icon: AlertTriangle,
  },
};

export const ReconciliationBadge: React.FC<ReconciliationBadgeProps> = ({ status, variance }) => {
  const meta = STATUS_META[status] || STATUS_META.NEEDS_REVIEW;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-numeric text-[11px] font-semibold tracking-wider whitespace-nowrap ${meta.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{meta.label}</span>
      {variance !== undefined && variance !== null && (
        <span className="opacity-85">· Δ ₹{variance}</span>
      )}
    </span>
  );
};
