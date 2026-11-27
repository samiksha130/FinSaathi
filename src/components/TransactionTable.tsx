import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, MessageSquare, Search } from 'lucide-react';
import { formatINR, formatShortDate } from '../utils/formatters';
import type { TransactionItem } from '../types/finsaathi';

interface TransactionTableProps {
  transactions: TransactionItem[];
  onExplainTransaction?: (tx: TransactionItem) => void;
  loading?: boolean;
}

type FilterMode = 'ALL' | 'FLAGGED' | 'FEES_TAX' | 'CREDITS' | 'HIGH_VALUE';

export const TransactionTable: React.FC<TransactionTableProps> = ({
  transactions,
  onExplainTransaction,
  loading = false,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      ALL: transactions.length,
      FLAGGED: transactions.filter((t) => t.needs_review || Boolean(t.flag_reason)).length,
      FEES_TAX: transactions.filter((t) => ['FEE', 'INTEREST', 'TAX'].includes(t.type)).length,
      CREDITS: transactions.filter((t) => ['PAYMENT', 'REFUND', 'CREDIT'].includes(t.type)).length,
      HIGH_VALUE: transactions.filter((t) => Number(t.amount) >= 10000).length,
    };
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter === 'FLAGGED' && !(tx.needs_review || tx.flag_reason)) return false;
      if (filter === 'FEES_TAX' && !['FEE', 'INTEREST', 'TAX'].includes(tx.type)) return false;
      if (filter === 'CREDITS' && !['PAYMENT', 'REFUND', 'CREDIT'].includes(tx.type)) return false;
      if (filter === 'HIGH_VALUE' && Number(tx.amount) < 10000) return false;
      if (q) {
        const hay = `${tx.description} ${tx.merchant_category || ''} ${tx.source_excerpt || ''} ${tx.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, filter, search]);

  if (loading) {
    return (
      <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-3">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="h-11 rounded bg-[#222a3d] animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-[#171f33] border border-[#1e293b] overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-[#1e293b] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `All (${counts.ALL})` },
              { id: 'FLAGGED', label: `Needs Review (${counts.FLAGGED})` },
              { id: 'FEES_TAX', label: `Fees & GST (${counts.FEES_TAX})` },
              { id: 'CREDITS', label: `Payments & Refunds (${counts.CREDITS})` },
              { id: 'HIGH_VALUE', label: `≥ ₹10k (${counts.HIGH_VALUE})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#14b8a6] text-[#060e20] font-semibold'
                  : 'bg-[#131b2e] text-[#94a3b8] hover:text-[#f8fafc] border border-[#222a3d]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="h-3.5 w-3.5 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter merchant or excerpt..."
            className="w-full rounded bg-[#060e20] border border-[#334155] pl-8 pr-3 py-1.5 text-xs text-[#f8fafc] placeholder:text-[#64748b] focus:outline-none focus:border-[#14b8a6]"
          />
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-[#dae2fd]">No matching transactions</p>
          <p className="text-xs text-[#94a3b8] mt-1">
            Try clearing your search query or switching the active filter tab.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1e293b] bg-[#131b2e] text-[11px] font-medium text-[#94a3b8]">
                <th className="py-2.5 px-4 whitespace-nowrap">Date</th>
                <th className="py-2.5 px-4">Description & Source</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Type</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Amount (INR)</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b] text-xs">
              {filtered.map((tx) => {
                const isExpanded = expandedId === tx.id;
                const isCredit = ['PAYMENT', 'REFUND', 'CREDIT'].includes(tx.type);
                const isFeeOrTax = ['FEE', 'INTEREST', 'TAX'].includes(tx.type);

                return (
                  <React.Fragment key={tx.id}>
                    <tr
                      className={`hover:bg-[#1e293b]/50 transition-colors ${
                        tx.needs_review ? 'bg-[#f59e0b]/5' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-numeric text-[#94a3b8] whitespace-nowrap align-top">
                        {formatShortDate(tx.date, 'Unknown')}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-[#f8fafc]">{tx.description}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748b]">
                          {tx.merchant_category && <span>{tx.merchant_category}</span>}
                          {tx.source_page && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-numeric">
                                P.{tx.source_page}
                                {tx.source_line ? `, L.${tx.source_line}` : ''}
                              </span>
                            </>
                          )}
                        </div>
                        {tx.flag_reason && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#ffb95f]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>{tx.flag_reason}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span
                          className={`font-numeric text-[11px] font-medium ${
                            isCredit
                              ? 'text-[#4fdbc8]'
                              : isFeeOrTax
                              ? 'text-[#ffb95f]'
                              : 'text-[#94a3b8]'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-numeric font-semibold whitespace-nowrap align-top ${
                          isCredit
                            ? 'text-[#4fdbc8]'
                            : isFeeOrTax
                            ? 'text-[#ffb95f]'
                            : 'text-[#f8fafc]'
                        }`}
                      >
                        {isCredit ? '-' : ''}
                        {formatINR(tx.amount)}
                      </td>
                      <td className="py-3 px-4 text-right align-top whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : tx.id)}
                          aria-label={isExpanded ? 'Collapse transaction evidence' : 'Expand transaction evidence'}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#94a3b8] hover:text-[#4fdbc8] hover:bg-[#222a3d]"
                        >
                          <span>Evidence</span>
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-[#0b1326]">
                        <td colSpan={5} className="px-4 py-3.5">
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="space-y-2 flex-1 min-w-0">
                              <p className="text-[11px] font-medium text-[#94a3b8]">
                                Extracted Source Excerpt
                              </p>
                              <p className="font-numeric text-xs text-[#dae2fd] bg-[#060e20] border border-[#222a3d] rounded px-3 py-2 break-words">
                                {tx.source_excerpt || 'No verbatim line excerpt returned by extractor.'}
                              </p>

                              {tx.fee_breakdown && (
                                <div className="rounded bg-[#131b2e] border border-[#222a3d] p-3 font-numeric text-xs space-y-1">
                                  <div className="flex justify-between text-[#94a3b8]">
                                    <span>Base Converted Amount</span>
                                    <span className="text-[#f8fafc]">{formatINR(tx.fee_breakdown.base_amount)}</span>
                                  </div>
                                  {tx.fee_breakdown.forex_markup && (
                                    <div className="flex justify-between text-[#ffb95f]">
                                      <span>FOREX Markup</span>
                                      <span>{formatINR(tx.fee_breakdown.forex_markup)}</span>
                                    </div>
                                  )}
                                  {tx.fee_breakdown.gst_amount && (
                                    <div className="flex justify-between text-[#94a3b8]">
                                      <span>GST Component</span>
                                      <span className="text-[#f8fafc]">{formatINR(tx.fee_breakdown.gst_amount)}</span>
                                    </div>
                                  )}
                                  {tx.fee_breakdown.notes && (
                                    <p className="text-[11px] text-[#94a3b8] pt-1 font-sans">
                                      {tx.fee_breakdown.notes}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>

                            {onExplainTransaction && (
                              <button
                                type="button"
                                onClick={() => onExplainTransaction(tx)}
                                className="inline-flex items-center gap-1.5 rounded bg-[#222a3d] border border-[#334155] px-3 py-2 text-xs font-medium text-[#4fdbc8] hover:border-[#14b8a6] whitespace-nowrap shrink-0 self-start"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                <span>Ask Assistant</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
