import React from 'react';
import { AlertOctagon, CheckCircle2, Eye, HelpCircle, MessageSquareQuote } from 'lucide-react';
import type { ScamContext } from '../types/finsaathi';

interface ScamSignalCardProps {
  context: ScamContext;
  evidenceVsInference?: {
    observed_evidence: string[];
    model_inferences: string[];
  };
}

const FLAG_ITEMS: Array<{ key: keyof ScamContext; label: string; severity: 'critical' | 'caution' }> = [
  { key: 'OTP_or_PIN_request', label: 'OTP / UPI PIN Request', severity: 'critical' },
  { key: 'remote_access_request', label: 'Remote Access App Request', severity: 'critical' },
  { key: 'threat_or_coercion', label: 'Threat or Coercion', severity: 'critical' },
  { key: 'urgency_language', label: 'Artificial Urgency Language', severity: 'caution' },
  { key: 'secrecy_request', label: 'Secrecy / Do-Not-Share Cue', severity: 'caution' },
  { key: 'suspicious_link_or_QR', label: 'Suspicious Link or Reverse QR', severity: 'critical' },
];

export const ScamSignalCard: React.FC<ScamSignalCardProps> = ({ context, evidenceVsInference }) => {
  return (
    <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#1e293b]">
        <div>
          <p className="font-numeric text-[11px] text-[#94a3b8]">
            Scam Context Analysis · Extraction Confidence: {context.confidence}
          </p>
          <h3 className="text-base font-semibold text-[#f8fafc] mt-0.5">
            {context.suspected_scam_category || 'No Specific Scam Pattern Classified'}
          </h3>
          {context.impersonation_claim && (
            <p className="text-xs text-[#ffb95f] mt-1">
              Claimed Identity: <span className="font-medium">{context.impersonation_claim}</span>
            </p>
          )}
        </div>
        {context.payment_instruction && (
          <div className="rounded bg-[#131b2e] border border-[#222a3d] px-3 py-2 text-xs max-w-sm">
            <span className="block text-[11px] text-[#94a3b8]">Payment Instruction Extracted</span>
            <span className="font-numeric text-[#dae2fd]">{context.payment_instruction}</span>
          </div>
        )}
      </div>

      {/* Signal matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {FLAG_ITEMS.map((item) => {
          const detected = Boolean(context[item.key]);
          return (
            <div
              key={item.key}
              className={`rounded-lg border px-3 py-2.5 flex items-center justify-between gap-2 text-xs ${
                detected
                  ? item.severity === 'critical'
                    ? 'bg-[#ef4444]/10 border-[#ef4444]/50 text-[#ffb4ab]'
                    : 'bg-[#f59e0b]/10 border-[#f59e0b]/45 text-[#ffb95f]'
                  : 'bg-[#131b2e] border-[#222a3d] text-[#94a3b8]'
              }`}
            >
              <span className="font-medium">{item.label}</span>
              <span className="inline-flex items-center gap-1 font-numeric text-[11px] font-semibold shrink-0">
                {detected ? (
                  <>
                    <AlertOctagon className="h-3.5 w-3.5" />
                    <span>DETECTED</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#4fdbc8]" />
                    <span className="text-[#64748b]">NONE</span>
                  </>
                )}
              </span>
            </div>
          );
        })}
      </div>

      {/* Verbatim Evidence Quotes */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#dae2fd]">
          <MessageSquareQuote className="h-4 w-4 text-[#4fdbc8]" />
          <span>Verbatim Quoted Evidence from Message</span>
        </div>
        {context.evidence_quotes.length > 0 ? (
          <div className="space-y-2">
            {context.evidence_quotes.map((quote, idx) => (
              <blockquote
                key={idx}
                className="rounded bg-[#060e20] border border-[#222a3d] px-3.5 py-2.5 font-numeric text-xs text-[#dae2fd] leading-relaxed"
              >
                “{quote}”
              </blockquote>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#94a3b8]">No high-risk verbatim quotes extracted.</p>
        )}
      </div>

      {/* Observed Evidence vs Model Inferences */}
      {evidenceVsInference && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#1e293b]">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4fdbc8]">
              <Eye className="h-3.5 w-3.5" />
              <span>Observed Evidence (Direct Facts)</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[#bbcac6] list-disc pl-4 leading-relaxed">
              {evidenceVsInference.observed_evidence.map((ev, i) => (
                <li key={i}>{ev}</li>
              ))}
            </ul>
          </div>

          <div className="ai-diagnostic-block rounded-lg p-3.5 space-y-2">
            <p className="font-numeric text-[11px] font-semibold text-[#ffb95f]">
              AI DIAGNOSTIC · PROBABILISTIC INFERENCE
            </p>
            <ul className="space-y-1.5 text-xs text-[#bbcac6] list-disc pl-4 leading-relaxed">
              {evidenceVsInference.model_inferences.map((inf, i) => (
                <li key={i}>{inf}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Extracted Entities & Unknowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#1e293b] text-xs">
        <div>
          <p className="font-medium text-[#94a3b8] mb-1.5">Extracted Entities</p>
          {context.extracted_entities.length > 0 ? (
            <p className="font-numeric text-[#dae2fd] leading-relaxed">
              {context.extracted_entities.join(' · ')}
            </p>
          ) : (
            <p className="text-[#64748b]">None extracted</p>
          )}
        </div>
        <div>
          <p className="font-medium text-[#94a3b8] mb-1.5 flex items-center gap-1">
            <HelpCircle className="h-3.5 w-3.5 text-[#64748b]" />
            <span>Preserved Unknowns</span>
          </p>
          {context.unknowns.length > 0 ? (
            <p className="text-[#94a3b8] leading-relaxed">{context.unknowns.join(' · ')}</p>
          ) : (
            <p className="text-[#64748b]">No material missing context fields flagged.</p>
          )}
        </div>
      </div>
    </div>
  );
};
