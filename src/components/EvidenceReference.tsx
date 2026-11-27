import React from 'react';
import { Calculator, FileText, GitFork, MessageSquareQuote, Receipt } from 'lucide-react';
import type { EvidenceCitation } from '../types/finsaathi';

interface EvidenceReferenceProps {
  citation: EvidenceCitation;
  compact?: boolean;
}

const SOURCE_ICONS: Record<EvidenceCitation['source_type'], React.ComponentType<{ className?: string }>> = {
  STATEMENT: FileText,
  TRANSACTION: Receipt,
  MESSAGE: MessageSquareQuote,
  GRAPH: GitFork,
  CALCULATION: Calculator,
};

export const EvidenceReference: React.FC<EvidenceReferenceProps> = ({ citation, compact = false }) => {
  const Icon = SOURCE_ICONS[citation.source_type] || FileText;

  return (
    <div
      className={`rounded-lg bg-[#060e20] border border-[#222a3d] ${
        compact ? 'px-3 py-2' : 'p-3'
      } flex items-start gap-2.5`}
    >
      <div className="mt-0.5 text-[#4fdbc8] shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-numeric text-xs font-medium text-[#dae2fd]">{citation.label}</span>
          <span className="font-numeric text-[11px] text-[#64748b]">
            {citation.source_type}
            {citation.page ? ` · P.${citation.page}` : ''}
            {citation.line ? `, L.${citation.line}` : ''}
            {citation.date ? ` · ${citation.date}` : ''}
          </span>
        </div>
        {citation.excerpt && (
          <p className="font-numeric text-[11px] text-[#94a3b8] leading-relaxed break-words">
            “{citation.excerpt}”
          </p>
        )}
      </div>
    </div>
  );
};
