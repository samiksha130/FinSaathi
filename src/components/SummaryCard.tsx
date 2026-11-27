import React from 'react';

interface SummaryCardProps {
  label: string;
  value: string;
  subtext?: string;
  sourceLabel?: string;
  tone?: 'default' | 'teal' | 'amber' | 'crimson';
  numeric?: boolean;
  action?: React.ReactNode;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  label,
  value,
  subtext,
  sourceLabel,
  tone = 'default',
  numeric = true,
  action,
}) => {
  const valueTone =
    tone === 'teal'
      ? 'text-[#4fdbc8]'
      : tone === 'amber'
      ? 'text-[#ffb95f]'
      : tone === 'crimson'
      ? 'text-[#ffb4ab]'
      : 'text-[#f8fafc]';

  const borderTone =
    tone === 'crimson'
      ? 'border-[#ef4444]/40'
      : tone === 'amber'
      ? 'border-[#f59e0b]/35'
      : tone === 'teal'
      ? 'border-[#14b8a6]/35'
      : 'border-[#1e293b]';

  return (
    <div className={`rounded-lg bg-[#171f33] border ${borderTone} p-4 flex flex-col justify-between gap-3`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-[#94a3b8]">{label}</span>
        {sourceLabel && (
          <span className="font-numeric text-[11px] text-[#64748b] truncate max-w-[140px]">
            {sourceLabel}
          </span>
        )}
      </div>

      <div>
        <div className={`text-2xl font-bold tracking-tight ${valueTone} ${numeric ? 'font-numeric' : ''}`}>
          {value}
        </div>
        {subtext && <p className="text-xs text-[#94a3b8] mt-1 leading-snug">{subtext}</p>}
      </div>

      {action && <div className="pt-2 border-t border-[#1e293b]">{action}</div>}
    </div>
  );
};
