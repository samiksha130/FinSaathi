import React, { useRef, useState } from 'react';
import { AlertTriangle, Bot, Calculator, Info, Lock, Send, User } from 'lucide-react';
import { EvidenceReference } from './EvidenceReference';
import { formatINR } from '../utils/formatters';
import type { ChatMessage, InvestigationCase, StatementAnalysis } from '../types/finsaathi';

interface ChatPanelProps {
  messages: ChatMessage[];
  statements: StatementAnalysis[];
  cases: InvestigationCase[];
  selectedStatementId: string | null;
  selectedCaseId: string | null;
  onSelectStatementId: (id: string | null) => void;
  onSelectCaseId: (id: string | null) => void;
  onSendMessage: (question: string) => Promise<void>;
  sending?: boolean;
  error?: string | null;
  isSamplePreview?: boolean;
}

const SUGGESTED_PROMPTS = [
  'Why was my AWS charge ₹18,450 when the invoice was $200?',
  'Explain the fees and 18% GST calculation in this statement.',
  'Are there any duplicate or flagged transactions I should review?',
  'Summarize the observed evidence in the selected PaySentry case.',
];

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  statements,
  cases,
  selectedStatementId,
  selectedCaseId,
  onSelectStatementId,
  onSelectCaseId,
  onSendMessage,
  sending = false,
  error = null,
  isSamplePreview = false,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput('');
    await onSendMessage(trimmed);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  const handlePromptClick = async (prompt: string) => {
    if (sending) return;
    await onSendMessage(prompt);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  return (
    <div className="rounded-lg bg-[#171f33] border border-[#1e293b] flex flex-col overflow-hidden">
      {/* Scope Context Selector Header */}
      <div className="p-4 bg-[#131b2e] border-b border-[#1e293b] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#f8fafc]">
              Scoped Evidence Assistant
            </h2>
            <p className="text-xs text-[#94a3b8]">
              Answers strictly from the selected statement, validated Decimal calculations, and PaySentry case records.
            </p>
          </div>
          {isSamplePreview && (
            <span className="font-numeric text-[11px] font-semibold text-[#ffb95f] bg-[#f59e0b]/15 border border-[#f59e0b]/40 rounded px-2 py-0.5">
              SAMPLE PREVIEW THREAD
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="chat-scope-statement" className="block text-[11px] font-medium text-[#94a3b8]">
              Scoped Statement Context
            </label>
            <select
              id="chat-scope-statement"
              value={selectedStatementId || ''}
              onChange={(e) => onSelectStatementId(e.target.value || null)}
              className="w-full rounded bg-[#060e20] border border-[#334155] px-3 py-2 font-numeric text-xs text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
            >
              <option value="">None selected</option>
              {statements.map((s) => (
                <option key={s.statement_id} value={s.statement_id}>
                  {s.filename} ({s.reconciliation.status})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="chat-scope-case" className="block text-[11px] font-medium text-[#94a3b8]">
              Scoped PaySentry Case Context
            </label>
            <select
              id="chat-scope-case"
              value={selectedCaseId || ''}
              onChange={(e) => onSelectCaseId(e.target.value || null)}
              className="w-full rounded bg-[#060e20] border border-[#334155] px-3 py-2 font-numeric text-xs text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
            >
              <option value="">None selected</option>
              {cases.map((c) => (
                <option key={c.case_id} value={c.case_id}>
                  {c.case_id} · {c.tier} ({c.risk_index}/100)
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Messages Viewport */}
      <div className="p-4 sm:p-5 space-y-5 max-h-[540px] min-h-[320px] overflow-y-auto bg-[#0b1326]">
        {messages.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[#f8fafc]">
              No conversation yet for this scope
            </p>
            <p className="text-xs text-[#94a3b8] max-w-md mx-auto">
              Ask about fees, GST formulas, reconciliation variance, flagged charges, or observed scam signals in the selected case.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14b8a6]/15 border border-[#14b8a6]/40 text-[#4fdbc8] mt-0.5">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-lg p-4 space-y-3 ${
                    isUser
                      ? 'bg-[#222a3d] border border-[#334155] text-[#f8fafc]'
                      : 'bg-[#171f33] border border-[#1e293b] text-[#dae2fd]'
                  }`}
                >
                  {!isUser && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1e293b] font-numeric text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          msg.verification_mode === 'DETERMINISTIC_CALC'
                            ? 'text-[#4fdbc8]'
                            : msg.verification_mode === 'UNSUPPORTED_SCOPE'
                            ? 'text-[#ffb95f]'
                            : msg.verification_mode === 'ERROR'
                            ? 'text-[#ffb4ab]'
                            : 'text-[#4fdbc8]'
                        }`}
                      >
                        <Calculator className="h-3.5 w-3.5" />
                        <span>
                          {msg.verification_mode === 'DETERMINISTIC_CALC'
                            ? 'VALIDATED CALCULATION + EVIDENCE'
                            : msg.verification_mode === 'UNSUPPORTED_SCOPE'
                            ? 'OUT OF SCOPED DOCUMENT'
                            : msg.verification_mode === 'ERROR'
                            ? 'BACKEND ERROR'
                            : 'SCOPED EVIDENCE RESPONSE'}
                        </span>
                      </span>
                      {msg.scope_label && (
                        <span className="text-[#64748b] truncate max-w-[240px]">{msg.scope_label}</span>
                      )}
                    </div>
                  )}

                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                  {/* Deterministic Audit Ledger */}
                  {msg.audit_ledger && (
                    <div className="rounded bg-[#060e20] border border-[#222a3d] p-3.5 font-numeric text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e293b] text-[11px]">
                        <span className="text-[#4fdbc8] font-semibold">{msg.audit_ledger.title}</span>
                        {msg.audit_ledger.subtitle && (
                          <span className="text-[#94a3b8]">{msg.audit_ledger.subtitle}</span>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {msg.audit_ledger.rows.map((row, idx) => (
                          <div
                            key={idx}
                            className={`flex items-center justify-between gap-3 ${
                              row.is_total
                                ? 'pt-2 border-t border-[#1e293b] text-sm font-bold text-[#4fdbc8]'
                                : row.highlight
                                ? 'text-[#ffb95f]'
                                : 'text-[#dae2fd]'
                            }`}
                          >
                            <span>{row.label}</span>
                            <span>{formatINR(row.amount)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Evidence Citations */}
                  {msg.evidence_refs && msg.evidence_refs.length > 0 && (
                    <div className="space-y-2">
                      {msg.evidence_refs.map((ref) => (
                        <EvidenceReference key={ref.id} citation={ref} compact />
                      ))}
                    </div>
                  )}

                  {/* Limitations note */}
                  {msg.limitations && (
                    <div className="flex items-start gap-1.5 text-[11px] text-[#94a3b8] pt-1">
                      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#64748b]" />
                      <span>{msg.limitations}</span>
                    </div>
                  )}

                  <div className="text-right font-numeric text-[10px] text-[#64748b]">
                    {msg.timestamp}
                  </div>
                </div>

                {isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#222a3d] border border-[#334155] text-[#dae2fd] mt-0.5">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex items-center gap-2.5 text-xs text-[#94a3b8]">
            <div className="h-4 w-4 rounded-full border-2 border-[#4fdbc8] border-t-transparent animate-spin" />
            <span>Querying FastAPI scoped assistant...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Suggested Prompts */}
      <div className="px-4 py-2.5 bg-[#131b2e] border-t border-[#1e293b] flex items-center gap-2 overflow-x-auto">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => handlePromptClick(prompt)}
            className="shrink-0 rounded bg-[#171f33] border border-[#222a3d] hover:border-[#14b8a6] px-3 py-1.5 text-xs text-[#dae2fd] hover:text-[#4fdbc8] transition-colors whitespace-nowrap"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="mx-4 mt-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#ffb4ab]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#ef4444]" />
          <span>{error}</span>
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="p-4 bg-[#171f33] border-t border-[#1e293b] space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            disabled={sending}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about extracted fees, GST, reconciliation math, or selected PaySentry case..."
            className="flex-1 rounded bg-[#060e20] border border-[#334155] px-3.5 py-2.5 text-sm text-[#f8fafc] placeholder:text-[#64748b] focus:outline-none focus:border-[#14b8a6]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 rounded px-4 py-2.5 text-xs font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send</span>
          </button>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
          <Lock className="h-3.5 w-3.5 text-[#14b8a6] shrink-0" />
          <span>
            Scoped strictly to selected backend records. Questions outside statement or case evidence will be declined cleanly.
          </span>
        </div>
      </form>
    </div>
  );
};
