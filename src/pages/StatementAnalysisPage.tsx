import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  Calculator,
  FileUp,
  Info,
  Sparkles,
} from 'lucide-react';
import { useFinSaathi } from '../context/FinSaathiContext';
import { SummaryCard } from '../components/SummaryCard';
import { ReconciliationBadge } from '../components/ReconciliationBadge';
import { TransactionTable } from '../components/TransactionTable';
import { EvidenceReference } from '../components/EvidenceReference';
import { formatINR, formatShortDate } from '../utils/formatters';
import type { TransactionItem } from '../types/finsaathi';

export const StatementAnalysisPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    statements,
    selectedStatement,
    selectStatementById,
    statementsLoading,
    statementsError,
  } = useFinSaathi();

  const handleExplainTransaction = (tx: TransactionItem) => {
    navigate('/assistant', {
      state: {
        prefillQuestion: `Explain the transaction "${tx.description}" for ${formatINR(tx.amount)} on ${formatShortDate(tx.date)} (Page ${tx.source_page || '?'}).`,
        statementId: selectedStatement?.statement_id,
      },
    });
  };

  if (statementsLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-lg bg-[#171f33] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-lg bg-[#171f33] animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-lg bg-[#171f33] animate-pulse" />
      </div>
    );
  }

  if (!selectedStatement) {
    return (
      <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-10 text-center space-y-3">
        <h1 className="text-xl font-bold text-[#f8fafc]">No Statement Analysed Yet</h1>
        <p className="text-xs text-[#94a3b8] max-w-md mx-auto">
          {statementsError ||
            'Upload a credit card PDF statement to inspect extracted transactions, fee/GST breakdowns, and Python Decimal reconciliation.'}
        </p>
        <div className="pt-2">
          <Link
            to="/statements/upload"
            className="inline-flex items-center gap-2 rounded px-4 py-2 text-xs font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8]"
          >
            <FileUp className="h-4 w-4" />
            <span>Upload Statement PDF</span>
          </Link>
        </div>
      </div>
    );
  }

  const recon = selectedStatement.reconciliation;
  const isIncomplete = recon.status === 'INCOMPLETE_DATA';
  const hasDiscrepancy = recon.status === 'DISCREPANCY_FOUND' || recon.status === 'NEEDS_REVIEW';

  return (
    <div className="space-y-6">
      {/* Header & Statement Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-numeric text-xs text-[#94a3b8]">
              {selectedStatement.issuer || 'Unknown Issuer'}
              {selectedStatement.card_last4 ? ` · ••${selectedStatement.card_last4}` : ''}
            </span>
            {selectedStatement.is_sample_fixture && (
              <span className="font-numeric text-[11px] font-semibold text-[#ffb95f] bg-[#f59e0b]/15 border border-[#f59e0b]/40 rounded px-2 py-0.5">
                SAMPLE FIXTURE
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#f8fafc]">
            {selectedStatement.card_product || selectedStatement.filename}
          </h1>
          <p className="font-numeric text-xs text-[#94a3b8]">
            Period: {formatShortDate(selectedStatement.statement_period_start)} –{' '}
            {formatShortDate(selectedStatement.statement_period_end)} · Statement Date:{' '}
            {formatShortDate(selectedStatement.statement_date)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {statements.length > 1 && (
            <select
              aria-label="Select analysed statement"
              value={selectedStatement.statement_id}
              onChange={(e) => selectStatementById(e.target.value)}
              className="rounded bg-[#171f33] border border-[#334155] px-3 py-2 font-numeric text-xs text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
            >
              {statements.map((stmt) => (
                <option key={stmt.statement_id} value={stmt.statement_id}>
                  {stmt.filename} ({stmt.reconciliation.status})
                </option>
              ))}
            </select>
          )}
          <ReconciliationBadge status={recon.status} variance={recon.variance} />
        </div>
      </div>

      {/* Incomplete Data or Needs Review Alert */}
      {(isIncomplete || hasDiscrepancy) && (
        <div
          role="status"
          className={`rounded-lg border p-4 flex items-start gap-3 ${
            recon.status === 'DISCREPANCY_FOUND'
              ? 'bg-[#ef4444]/10 border-[#ef4444]/50'
              : 'bg-[#f59e0b]/10 border-[#f59e0b]/45'
          }`}
        >
          <AlertTriangle
            className={`h-5 w-5 shrink-0 mt-0.5 ${
              recon.status === 'DISCREPANCY_FOUND' ? 'text-[#ef4444]' : 'text-[#ffb95f]'
            }`}
          />
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-[#f8fafc]">
              {isIncomplete
                ? 'Incomplete Data Extracted — Unknown Fields Preserved as Null'
                : 'Balance Variance / Review Required'}
            </p>
            <p className="text-[#dae2fd] leading-relaxed">{recon.disclaimer}</p>
            {recon.missing_fields.length > 0 && (
              <p className="font-numeric text-[#ffb95f]">
                Missing fields: {recon.missing_fields.join(', ')}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Statement Totals Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          label="Statement Total Due"
          value={formatINR(selectedStatement.total_due)}
          subtext={`Due ${formatShortDate(selectedStatement.due_date)}${
            selectedStatement.current_outstanding
              ? ` · Current Unbilled: ${formatINR(selectedStatement.current_outstanding)}`
              : ''
          }`}
          tone="teal"
        />
        <SummaryCard
          label="Minimum Amount Due"
          value={formatINR(selectedStatement.minimum_due)}
          subtext="Paying only minimum accrues revolving interest"
          tone="amber"
        />
        <SummaryCard
          label="Fees & Interest"
          value={formatINR(
            selectedStatement.fees_total || selectedStatement.interest_total
              ? String(
                  (Number(selectedStatement.fees_total || 0) +
                    Number(selectedStatement.interest_total || 0)).toFixed(2)
                )
              : null
          )}
          subtext={`Fees: ${formatINR(selectedStatement.fees_total, { fallback: 'Null' })} · Interest: ${formatINR(selectedStatement.interest_total, { fallback: 'Null' })}`}
          tone="amber"
        />
        <SummaryCard
          label="GST / Taxes Extracted"
          value={formatINR(selectedStatement.tax_total)}
          subtext="Statutory 18% IGST on eligible bank fees & markup"
          tone="default"
        />
      </section>

      {/* Deterministic Reconciliation vs AI Diagnostic Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Deterministic Decimal Math Block */}
        <section className="lg:col-span-7 rounded-lg bg-[#171f33] border border-[#14b8a6]/35 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e293b]">
            <div className="flex items-center gap-2 text-[#4fdbc8]">
              <Calculator className="h-4.5 w-4.5" />
              <h2 className="text-base font-semibold text-[#f8fafc]">
                Deterministic Decimal Reconciliation
              </h2>
            </div>
            <span className="font-numeric text-[11px] font-semibold text-[#4fdbc8]">
              VERIFIED ENGINE · PYTHON DECIMAL
            </span>
          </div>

          <p className="text-xs text-[#94a3b8] leading-relaxed">{recon.formula_summary}</p>

          <div className="rounded-lg bg-[#060e20] border border-[#222a3d] p-4 font-numeric text-xs space-y-2">
            {recon.steps.map((step, idx) => (
              <div
                key={idx}
                className={`flex items-start justify-between gap-3 ${
                  step.operator === '='
                    ? 'pt-2.5 mt-1 border-t border-[#1e293b] text-sm font-bold text-[#4fdbc8]'
                    : 'text-[#dae2fd]'
                }`}
              >
                <div>
                  <span>
                    {step.operator !== 'info' && step.operator !== '=' ? `${step.operator} ` : ''}
                    {step.label}
                  </span>
                  {step.formula && (
                    <span className="block text-[11px] text-[#64748b] font-sans mt-0.5">
                      {step.formula}
                    </span>
                  )}
                </div>
                <span className="shrink-0">{formatINR(step.amount)}</span>
              </div>
            ))}

            <div className="pt-2.5 border-t border-[#1e293b] flex items-center justify-between text-xs">
              <span className="text-[#94a3b8]">Printed Statement Total Due</span>
              <span className="text-[#f8fafc] font-semibold">
                {formatINR(recon.statement_total_due)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94a3b8]">Computed Variance (Δ)</span>
              <span
                className={`font-bold ${
                  recon.variance === '0.00'
                    ? 'text-[#4fdbc8]'
                    : recon.variance === null
                    ? 'text-[#ffb95f]'
                    : 'text-[#ffb4ab]'
                }`}
              >
                {recon.variance !== null ? formatINR(recon.variance) : 'Not computable (null fields)'}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            {recon.notes.map((note, idx) => (
              <p key={idx} className="text-xs text-[#bbcac6] flex items-start gap-2">
                <Info className="h-3.5 w-3.5 text-[#4fdbc8] shrink-0 mt-0.5" />
                <span>{note}</span>
              </p>
            ))}
          </div>
        </section>

        {/* Segregated AI Diagnostic Block */}
        <section className="lg:col-span-5 ai-diagnostic-block rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#334155]/60">
              <div className="flex items-center gap-2 text-[#ffb95f]">
                <Sparkles className="h-4 w-4" />
                <span className="font-numeric text-xs font-semibold">
                  AI DIAGNOSTIC · PROBABILISTIC
                </span>
              </div>
              <span className="font-numeric text-[11px] text-[#94a3b8]">Non-Authoritative</span>
            </div>

            <p className="text-sm text-[#dae2fd] leading-relaxed">
              {selectedStatement.ai_diagnostic_summary ||
                'No additional probabilistic anomalies highlighted for this statement.'}
            </p>

            {selectedStatement.ai_diagnostic_citations &&
              selectedStatement.ai_diagnostic_citations.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#94a3b8]">Referenced Statement Lines</p>
                  {selectedStatement.ai_diagnostic_citations.map((cit) => (
                    <EvidenceReference key={cit.id} citation={cit} compact />
                  ))}
                </div>
              )}

            {selectedStatement.unknowns.length > 0 && (
              <div className="rounded bg-[#060e20] border border-[#334155] p-3 text-xs text-[#ffb95f]">
                <span className="font-semibold">Preserved Null / Unknown Fields: </span>
                <span className="font-numeric">{selectedStatement.unknowns.join(', ')}</span>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#334155]/60 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                navigate('/assistant', {
                  state: { statementId: selectedStatement.statement_id },
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8] transition-colors"
            >
              <Bot className="h-4 w-4" />
              <span>Ask Assistant About This Statement</span>
            </button>
          </div>
        </section>
      </div>

      {/* Extracted Transactions Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#f8fafc]">
            Extracted Transactions ({selectedStatement.transactions.length})
          </h2>
          <Link
            to="/statements/upload"
            className="text-xs font-medium text-[#4fdbc8] hover:underline"
          >
            + Analyze New PDF
          </Link>
        </div>

        <TransactionTable
          transactions={selectedStatement.transactions}
          onExplainTransaction={handleExplainTransaction}
        />
      </section>
    </div>
  );
};
