import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ImagePlus,
  Info,
  Loader2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { PAYSENTRY_SCENARIO_PRESETS } from '../data/demoData';
import { analyzePaySentry, ApiError } from '../services/api';
import { useFinSaathi } from '../context/FinSaathiContext';
import { validateScreenshotFile } from '../utils/formatters';

const CHANNELS = ['SMS', 'WhatsApp', 'Telegram', 'OLX / Quikr', 'Phone Call', 'Email', 'In-Person / Known Store'];

const PURPOSE_OPTIONS = [
  'Urgent Electricity Bill Disconnection Warning',
  'Bank Account Blocked / PAN Re-KYC Update',
  'Part-time YouTube Rating / WFH Task Deposit',
  'OLX / Quikr Buyer QR Deposit Request',
  'Courier / Customs Clearance Fee',
  'Monthly Grocery Order Payment',
  'Other / Unspecified',
];

export const PaySentryCheckPage: React.FC = () => {
  const navigate = useNavigate();
  const { setLatestPaySentry, refreshCases, pushToast } = useFinSaathi();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [amount, setAmount] = useState('25000');
  const [currency, setCurrency] = useState('INR');
  const [recipientRef, setRecipientRef] = useState('demo-power-helpdesk92@demoaxis');
  const [firstTimePayee, setFirstTimePayee] = useState(true);
  const [statedPurpose, setStatedPurpose] = useState(PURPOSE_OPTIONS[0]);
  const [contactChannel, setContactChannel] = useState('SMS');
  const [userContext, setUserContext] = useState('');
  const [messageText, setMessageText] = useState(PAYSENTRY_SCENARIO_PRESETS[0].message_text);
  const [screenshot, setScreenshot] = useState<File | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const applyPreset = (presetId: string) => {
    const preset = PAYSENTRY_SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setAmount(preset.amount);
    setCurrency(preset.currency);
    setRecipientRef(preset.recipient_ref);
    setFirstTimePayee(preset.first_time_payee);
    setStatedPurpose(preset.stated_purpose);
    setContactChannel(preset.contact_channel);
    setMessageText(preset.message_text);
    setFormError(null);
  };

  const handleScreenshot = (file: File | undefined | null) => {
    if (!file) return;
    const check = validateScreenshotFile(file);
    if (!check.valid) {
      setFormError(check.error || 'Unsupported screenshot.');
      return;
    }
    setFormError(null);
    setScreenshot(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return; // Repeated submit guard

    const cleanAmount = amount.replace(/,/g, '').trim();
    if (!cleanAmount || Number.isNaN(Number(cleanAmount)) || Number(cleanAmount) <= 0) {
      setFormError('Enter a valid positive INR payment amount.');
      return;
    }
    if (!recipientRef.trim()) {
      setFormError('Enter a recipient UPI VPA, phone reference, or synthetic demo handle.');
      return;
    }
    if (!messageText.trim() && !screenshot) {
      setFormError('Paste the payment message text or attach a screenshot for analysis.');
      return;
    }

    setFormError(null);
    setSubmitting(true);

    try {
      const result = await analyzePaySentry({
        amount: cleanAmount,
        currency,
        recipient_ref: recipientRef.trim(),
        first_time_payee: firstTimePayee,
        stated_purpose: statedPurpose,
        contact_channel: contactChannel,
        message_text: messageText.trim(),
        user_context: userContext.trim(),
        screenshot,
      });

      setLatestPaySentry(result);
      await refreshCases().catch(() => undefined);
      pushToast({
        tone: result.risk_assessment.risk_index >= 70 ? 'warning' : 'success',
        title: `PaySentry Complete (${result.risk_assessment.tier})`,
        message: `Prototype risk index ${result.risk_assessment.risk_index}/100 · Case ${result.case_id} logged.`,
      });
      navigate('/paysentry/results');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'PaySentry analysis failed. Ensure the FastAPI backend is reachable.';
      setFormError(msg);
      pushToast({ tone: 'error', title: 'PaySentry Request Failed', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-numeric text-xs text-[#4fdbc8]">
            PAYSENTRY · PRE-PAYMENT DECISION SUPPORT
          </p>
          <h1 className="text-2xl font-bold text-[#f8fafc]">
            Pre-Payment Scam & Beneficiary Check
          </h1>
          <p className="text-sm text-[#94a3b8] max-w-2xl">
            Inspect payment context, message text, or screenshots alongside our synthetic beneficiary network before authorizing any transfer.
          </p>
        </div>

        <Link
          to="/paysentry/results"
          className="text-xs font-semibold text-[#4fdbc8] hover:underline whitespace-nowrap"
        >
          View Latest Assessment →
        </Link>
      </div>

      {/* Safety Disclaimer Banner */}
      <div className="rounded-lg bg-[#131b2e] border border-[#334155] p-3.5 flex items-start gap-2.5 text-xs text-[#bbcac6]">
        <Info className="h-4 w-4 text-[#ffb95f] shrink-0 mt-0.5" />
        <span>
          <strong className="text-[#f8fafc]">Pre-Payment Decision Support Only:</strong> FinSaathi never initiates, approves, blocks, or reverses payments, and never queries live bank/NPCI/UPI systems. Beneficiary graph features use clearly labelled synthetic demo data.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Input Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-5">
          <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#f8fafc] pb-2 border-b border-[#1e293b]">
              1. Payment Context Parameters
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="ps-amount" className="block text-xs font-medium text-[#bbcac6]">
                  Payment Amount (INR)
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 font-numeric text-sm font-bold text-[#4fdbc8]">₹</span>
                  <input
                    id="ps-amount"
                    type="text"
                    value={amount}
                    disabled={submitting}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="25000"
                    className="w-full rounded bg-[#060e20] border border-[#334155] pl-8 pr-3 py-2.5 font-numeric text-sm text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ps-currency" className="block text-xs font-medium text-[#bbcac6]">
                  Currency
                </label>
                <select
                  id="ps-currency"
                  value={currency}
                  disabled={submitting}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded bg-[#060e20] border border-[#334155] px-3 py-2.5 font-numeric text-sm text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ps-recipient" className="block text-xs font-medium text-[#bbcac6]">
                Recipient VPA / Account Reference (Use Synthetic Demo Handles for Graph Demo)
              </label>
              <input
                id="ps-recipient"
                type="text"
                value={recipientRef}
                disabled={submitting}
                onChange={(e) => setRecipientRef(e.target.value)}
                placeholder="e.g. demo-power-helpdesk92@demoaxis"
                className="w-full rounded bg-[#060e20] border border-[#334155] px-3.5 py-2.5 font-numeric text-xs text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
              />
            </div>

            {/* First-time payee switch */}
            <div className="rounded-lg bg-[#131b2e] border border-[#f59e0b]/35 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#ffb95f]">First-Time Payee</p>
                <p className="text-[11px] text-[#94a3b8]">
                  Indicate whether you have ever successfully paid this beneficiary before.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={firstTimePayee}
                disabled={submitting}
                onClick={() => setFirstTimePayee((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  firstTimePayee ? 'bg-[#ee9800]' : 'bg-[#2d3449]'
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-[#060e20] transition-transform ${
                    firstTimePayee ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ps-purpose" className="block text-xs font-medium text-[#bbcac6]">
                Stated Purpose
              </label>
              <select
                id="ps-purpose"
                value={statedPurpose}
                disabled={submitting}
                onChange={(e) => setStatedPurpose(e.target.value)}
                className="w-full rounded bg-[#060e20] border border-[#334155] px-3 py-2.5 text-xs text-[#f8fafc] focus:outline-none focus:border-[#14b8a6]"
              >
                {PURPOSE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#0b1326]">
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#bbcac6]">Contact Channel</span>
              <div className="flex flex-wrap gap-1.5">
                {CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    disabled={submitting}
                    onClick={() => setContactChannel(ch)}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      contactChannel === ch
                        ? 'bg-[#14b8a6] text-[#060e20] font-semibold'
                        : 'bg-[#131b2e] border border-[#222a3d] text-[#94a3b8] hover:text-[#f8fafc]'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ps-user-context" className="block text-xs font-medium text-[#bbcac6]">
                Reason Given for Paying / Additional Context (Optional)
              </label>
              <input
                id="ps-user-context"
                type="text"
                value={userContext}
                disabled={submitting}
                onChange={(e) => setUserContext(e.target.value)}
                placeholder="e.g. Caller said power will be cut tonight unless paid via this personal VPA"
                className="w-full rounded bg-[#060e20] border border-[#334155] px-3.5 py-2.5 text-xs text-[#f8fafc] placeholder:text-[#64748b] focus:outline-none focus:border-[#14b8a6]"
              />
            </div>
          </div>

          {/* Evidence Payload */}
          <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#f8fafc] pb-2 border-b border-[#1e293b]">
              2. Message Text & Optional Screenshot
            </h2>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="ps-message" className="font-medium text-[#bbcac6]">
                  Pasted SMS / Chat / Payment Prompt
                </label>
                {messageText && (
                  <button
                    type="button"
                    onClick={() => setMessageText('')}
                    className="font-numeric text-[11px] text-[#4fdbc8] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                id="ps-message"
                rows={4}
                value={messageText}
                disabled={submitting}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Paste the exact SMS, WhatsApp text, or payment instruction..."
                className="w-full rounded bg-[#060e20] border border-[#334155] p-3 font-numeric text-xs text-[#f8fafc] placeholder:text-[#64748b] focus:outline-none focus:border-[#14b8a6] leading-relaxed"
              />
            </div>

            {/* Optional Screenshot */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded bg-[#131b2e] border border-[#222a3d] p-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#dae2fd]">
                  Optional Payment / Chat Screenshot
                </p>
                <p className="text-[11px] text-[#94a3b8]">
                  {screenshot
                    ? `${screenshot.name} (${(screenshot.size / 1024).toFixed(0)} KB)`
                    : 'PNG, JPG, or WEBP up to 8 MB for Gemini multimodal inspection'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {screenshot && (
                  <button
                    type="button"
                    onClick={() => setScreenshot(null)}
                    aria-label="Remove screenshot"
                    className="p-1.5 rounded bg-[#222a3d] text-[#94a3b8] hover:text-[#ffb4ab]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded bg-[#222a3d] border border-[#334155] px-3 py-1.5 text-xs font-medium text-[#4fdbc8] hover:border-[#14b8a6]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{screenshot ? 'Replace Image' : 'Attach Screenshot'}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    handleScreenshot(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/50 p-4 flex items-start gap-2.5 text-xs text-[#ffb4ab]"
            >
              <AlertTriangle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-[#ef4444]" />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg py-3 px-5 text-sm font-semibold bg-[#14b8a6] text-[#060e20] hover:bg-[#4fdbc8] disabled:opacity-60 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Running PaySentry Orchestrator...</span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-4.5 w-4.5" />
                <span>Run PaySentry Multi-Vector Analysis</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Right Rail: Synthetic Demo Scenario Presets */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#f8fafc]">Synthetic Test Scenarios</h2>
            <p className="text-xs text-[#94a3b8] leading-relaxed">
              Load fictional Indian payment scenarios to test social-engineering extraction and synthetic beneficiary graph patterns.
            </p>

            <div className="space-y-2.5 pt-1">
              {PAYSENTRY_SCENARIO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => applyPreset(preset.id)}
                  className="w-full text-left rounded-lg bg-[#131b2e] border border-[#222a3d] hover:border-[#14b8a6] p-3 space-y-1 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#f8fafc]">{preset.label}</span>
                  </div>
                  <p className="font-numeric text-[11px] text-[#94a3b8] truncate">
                    {preset.recipient_ref} · ₹{preset.amount}
                  </p>
                  <span
                    className={`inline-block font-numeric text-[10px] font-semibold ${
                      preset.tone === 'crimson'
                        ? 'text-[#ffb4ab]'
                        : preset.tone === 'amber'
                        ? 'text-[#ffb95f]'
                        : 'text-[#4fdbc8]'
                    }`}
                  >
                    {preset.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
