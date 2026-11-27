import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { UploadDropzone } from '../components/UploadDropzone';
import { analyzeStatementPdf, ApiError } from '../services/api';
import { useFinSaathi } from '../context/FinSaathiContext';

export const StatementUploadPage: React.FC = () => {
  const navigate = useNavigate();
  const { addOrUpdateStatement, pushToast, health } = useFinSaathi();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return; // Prevent repeated submit

    if (!selectedFile) {
      setValidationError('Please select a PDF credit card statement before running analysis.');
      return;
    }

    setValidationError(null);
    setSubmitError(null);
    setSubmitting(true);

    try {
      const result = await analyzeStatementPdf(selectedFile, {
        password: password.trim() || undefined,
      });
      addOrUpdateStatement(result);
      pushToast({
        tone: 'success',
        title: 'Statement Analysed & Reconciled',
        message: `${result.filename} processed (${result.reconciliation.status}).`,
      });
      navigate('/statements/analysis');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Statement analysis failed. Please verify the PDF and FastAPI server.';
      setSubmitError(msg);
      pushToast({
        tone: 'error',
        title: 'Upload Failed',
        message: msg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header & Stepper */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-numeric">
          <span className="text-[#4fdbc8] font-semibold">STEP 01 · DOCUMENT INGESTION</span>
          <span className="text-[#94a3b8]">PDF Validation → Gemini Extraction → Decimal Reconciliation</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="h-1 rounded-full bg-[#14b8a6]" />
          <div className={`h-1 rounded-full ${submitting ? 'bg-[#14b8a6]/60 animate-pulse' : 'bg-[#222a3d]'}`} />
          <div className="h-1 rounded-full bg-[#222a3d]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#f8fafc]">Upload Credit Card Statement</h1>
          <p className="text-sm text-[#94a3b8] mt-1">
            Extract transactions, fees, interest, and 18% GST with source page citations, then reconcile balances using strict Python Decimal arithmetic.
          </p>
        </div>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleAnalyze} className="space-y-5">
        <UploadDropzone
          selectedFile={selectedFile}
          onFileSelect={setSelectedFile}
          password={password}
          onPasswordChange={setPassword}
          disabled={submitting}
          validationError={validationError}
          onValidationError={setValidationError}
        />

        {/* Processing State */}
        {submitting && (
          <div className="rounded-lg bg-[#131b2e] border border-[#14b8a6]/45 p-4 flex items-center gap-3">
            <Loader2 className="h-5 w-5 text-[#4fdbc8] animate-spin shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#f8fafc]">
                Analyzing statement via FastAPI & Gemini multimodal document extractor...
              </p>
              <p className="text-xs text-[#94a3b8] mt-0.5">
                Validating PDF signature, preserving unknown fields as null, and running Decimal reconciliation.
              </p>
            </div>
          </div>
        )}

        {/* Backend / Submission Error */}
        {submitError && (
          <div
            role="alert"
            className="rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/50 p-4 flex items-start gap-3"
          >
            <AlertTriangle className="h-5 w-5 text-[#ef4444] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#ffb4ab]">Unable to Complete Analysis</p>
              <p className="text-xs text-[#dae2fd] leading-relaxed">{submitError}</p>
              {health.status !== 'ok' && (
                <p className="font-numeric text-[11px] text-[#94a3b8] pt-1">
                  Start FastAPI locally with: uvicorn app.main:app --reload --port 8000 (inside backend/)
                </p>
              )}
            </div>
          </div>
        )}

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/statements/analysis"
            className="text-xs font-medium text-[#94a3b8] hover:text-[#4fdbc8] transition-colors"
          >
            Inspect existing / sample statement analysis →
          </Link>

          <button
            type="submit"
            disabled={submitting || !selectedFile}
            className="inline-flex items-center gap-2 rounded px-5 py-2.5 text-sm font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing PDF...</span>
              </>
            ) : (
              <>
                <span>Analyze & Reconcile Statement</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Privacy & Ephemeral Processing Notice */}
      <div className="rounded-lg bg-[#131b2e] border border-[#1e293b] p-4 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-[#4fdbc8] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-[#f8fafc]">
            Ephemeral Server-Side Processing & Strict Data Hygiene
          </h2>
          <p className="text-xs text-[#94a3b8] leading-relaxed">
            PDFs are validated (MIME, 15 MB cap, %PDF- header) on the Python FastAPI server. FinSaathi requests ephemeral processing (interaction storage disabled where supported), deletes temporary remote files, preserves unreadable fields as null instead of guessing, and never claims an issuer error solely because extracted figures do not reconcile.
          </p>
        </div>
      </div>

      {/* Troubleshooting Accordion */}
      <div className="rounded-lg bg-[#171f33] border border-[#1e293b] overflow-hidden">
        <button
          type="button"
          onClick={() => setFaqOpen((prev) => !prev)}
          aria-expanded={faqOpen}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#222a3d]/50 transition-colors"
        >
          <span className="text-sm font-semibold text-[#f8fafc]">
            Troubleshooting PDF Parsing & Incomplete Extractions
          </span>
          {faqOpen ? (
            <ChevronUp className="h-4 w-4 text-[#94a3b8]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#94a3b8]" />
          )}
        </button>

        {faqOpen && (
          <div className="px-5 pb-4 pt-1 border-t border-[#1e293b] space-y-3 text-xs text-[#94a3b8] leading-relaxed">
            <div>
              <p className="font-semibold text-[#dae2fd]">Scanned or Photographed PDFs</p>
              <p>
                Download the native digital e-statement PDF from NetBanking or your issuer email for crisp transaction tables. Blurry photos may result in <span className="font-numeric text-[#ffb95f]">INCOMPLETE_DATA</span>.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#dae2fd]">Password-Protected Statements</p>
              <p>
                Indian bank PDFs typically use the first 4 letters of your name + DDMM or your full PAN in uppercase. Enter it in the optional password box before submitting.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#dae2fd]">Statement Total Due vs. Current Outstanding</p>
              <p>
                FinSaathi reconciles the printed Statement Total Due as of the statement date. Post-statement unbilled spends or subsequent payments are tracked separately so reconciliation stays exact.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
