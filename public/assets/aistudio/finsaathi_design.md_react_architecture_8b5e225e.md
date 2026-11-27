# FinSaathi — Design System & React Architecture Specification
**Understand. Detect. Protect.**
AI-Powered Financial Intelligence & Pre-Payment Threat Protection for India

---

## 1. Executive Product Architecture

FinSaathi unifies two mission-critical financial vectors:
- **Financial Intelligence**: Mathematical statement reconciliation, disguised fee detection (FOREX markups, equalisation levies, dynamic currency conversion), and document-grounded AI audit proofs.
- **PaySentry Threat Protection**: Pre-payment heuristic and neural threat interception for Indian payment vectors (UPI VPAs, BBPS impersonation, SMS phishing, QR reverse pay traps, SIM box blasts, and cyber fraud reporting to 1930/CFR).
- **Personal Risk Exposure**: Activity-based threat surface telemetry and mandate hygiene (strictly non-credit-score).
- **Banking Fraud Investigation**: Demo threat modeling workbench for security analysts and red teams.

---

## 2. Design System Tokens (Vigilant Precision)

### 2.1 Color Tokens & Semantics
| Token Name | Hex Code | Purpose & Usage |
|---|---|---|
| `--color-surface-lowest` | `#060E20` | App canvas, outer background, shell framing |
| `--color-surface-base` | `#0B1326` | Card background, body canvas, chat stream |
| `--color-surface-container` | `#131B2E` | Primary cards, modular sections, input containers |
| `--color-surface-container-high` | `#1E293B` | Nested badges, audit proof ledgers, elevated chips |
| `--color-surface-border` | `#1E293B` | Subtle card borders, dividers, bounding boxes |
| `--color-teal-verified` | `#14B8A6` | Deterministic math verified, trusted rails, BBPS certified |
| `--color-teal-glow` | `rgba(20, 184, 166, 0.15)` | Verified badge glow, highlight states |
| `--color-crimson-threat` | `#EF4444` | High risk scam alert, blocked VPA, critical severity |
| `--color-crimson-glow` | `rgba(239, 68, 68, 0.18)` | Alert radar pulse, critical score halo |
| `--color-amber-caution` | `#F59E0B` | First-time payee alert, dormant subscription, pending review |
| `--color-text-primary` | `#F8FAFC` | Headings, critical amounts, primary verdicts |
| `--color-text-secondary` | `#94A3B8` | Body copy, secondary metadata, helper disclaimers |
| `--color-text-muted` | `#64748B` | Footnotes, timestamps, inactive icons |

### 2.2 Typography Scale
- **Display Font**: Space Grotesk (`font-family: 'Space Grotesk', sans-serif`) — Technical headings, numbers, financial telemetry, verdicts.
- **Body Font**: Inter (`font-family: 'Inter', sans-serif`) — Explanatory narratives, citations, inputs, labels.
- **Monospace Font**: JetBrains Mono (`font-family: 'JetBrains Mono', monospace`) — VPAs, transaction hashes, ledger calculations, forensic tokens.

| Scale Token | Font Size | Line Height | Tracking | Weight |
|---|---|---|---|---|
| `display-lg` | 32px (2rem) | 2.5rem | -0.02em | 700 Bold |
| `display-md` | 24px (1.5rem) | 2rem | -0.015em | 700 Bold |
| `heading-lg` | 20px (1.25rem) | 1.75rem | -0.01em | 600 SemiBold |
| `heading-sm` | 15px (0.9375rem) | 1.25rem | 0 | 600 SemiBold |
| `body-md` | 14px (0.875rem) | 1.25rem | 0 | 400 Regular / 500 Medium |
| `body-sm` | 12px (0.75rem) | 1rem | 0.01em | 400 Regular / 500 Medium |
| `caption-mono`| 11px (0.6875rem) | 0.875rem | 0.05em | 600 SemiBold Uppercase |

### 2.3 Spacing & Radius
- **Spacing Units**: 4px base (`p-1` = 4px, `p-2` = 8px, `p-3` = 12px, `p-4` = 16px, `p-5` = 20px, `p-6` = 24px).
- **Corner Radii**: 
  - Sub-elements & tags: `rounded-lg` (8px)
  - Cards & containers: `rounded-2xl` (16px)
  - Modals & sheets: `rounded-3xl` (24px)
  - Pills & status indicators: `rounded-full` (9999px)

---

## 3. Reusable React Component Library

Below are the production React components specified with TypeScript props interfaces for developer handoff.

```tsx
// ==========================================
// 1. RISK VERDICT GAUGE COMPONENT
// ==========================================
import React from 'react';

export interface RiskGaugeProps {
  score: number; // 0 to 100
  title: string;
  subtitle: string;
  category: 'CRITICAL_RISK' | 'HIGH_RISK' | 'MODERATE_RISK' | 'LOW_EXPOSURE' | 'VERIFIED_SAFE';
  showRadarAnimation?: boolean;
}

export const RiskGauge: React.FC<RiskGaugeProps> = ({
  score,
  title,
  subtitle,
  category,
  showRadarAnimation = true
}) => {
  const isHighRisk = score >= 75;
  const isLowRisk = score <= 30;
  
  const strokeColor = isHighRisk ? '#EF4444' : isLowRisk ? '#14B8A6' : '#F59E0B';
  const badgeBg = isHighRisk ? 'bg-red-500/10 border-red-500/30' : isLowRisk ? 'bg-teal-500/10 border-teal-500/30' : 'bg-amber-500/10 border-amber-500/30';
  const textColor = isHighRisk ? 'text-red-400' : isLowRisk ? 'text-teal-400' : 'text-amber-400';

  return (
    <div className={`relative p-5 rounded-2xl border ${badgeBg} overflow-hidden backdrop-blur-md`}>
      {showRadarAnimation && isHighRisk && (
        <span className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-red-500/10 animate-ping pointer-events-none" />
      )}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-2 h-2 rounded-full ${isHighRisk ? 'bg-red-500 animate-pulse' : 'bg-teal-400'}`} />
            <span className="font-mono text-xs uppercase tracking-wider text-slate-400">{category.replace('_', ' ')}</span>
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight">{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
        </div>
        <div className="text-right">
          <div className={`text-4xl font-extrabold ${textColor} font-mono tracking-tight`}>
            {score}<span className="text-lg text-slate-500">/100</span>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Deterministic Weight</span>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 2. AUDIT PROOF LEDGER COMPONENT
// ==========================================
export interface AuditProofItem {
  label: string;
  amount: number;
  highlight?: boolean;
  type?: 'base' | 'markup' | 'tax' | 'total';
}

export interface AuditProofLedgerProps {
  referenceDocument: string;
  citation: string;
  interbankRate: string;
  items: AuditProofItem[];
  currencySymbol?: string;
}

export const AuditProofLedger: React.FC<AuditProofLedgerProps> = ({
  referenceDocument,
  citation,
  interbankRate,
  items,
  currencySymbol = '₹'
}) => (
  <div className="bg-[#0e172a] border border-slate-800 rounded-xl p-4 font-mono text-xs">
    <div className="flex justify-between items-center pb-2.5 border-b border-slate-800 text-slate-400 text-[11px]">
      <span className="text-teal-400 font-semibold flex items-center gap-1.5">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        DETERMINISTIC MATH AUDIT
      </span>
      <span>Ref: {interbankRate}</span>
    </div>

    <div className="py-2.5 space-y-1.5">
      {items.map((item, idx) => (
        <div key={idx} className={`flex justify-between ${item.type === 'total' ? 'pt-2 border-t border-slate-800 font-bold text-sm text-teal-300' : 'text-slate-300'}`}>
          <span className={item.highlight ? 'text-amber-400' : ''}>{item.label}</span>
          <span className={item.highlight ? 'text-amber-400 font-semibold' : ''}>
            {currencySymbol}{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>
      ))}
    </div>

    <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
      <span>{referenceDocument}</span>
      <span className="text-teal-400/90 underline cursor-pointer">{citation}</span>
    </div>
  </div>
);

// ==========================================
// 3. THREAT VECTOR CITATION CHIP
// ==========================================
export interface ThreatCitationChipProps {
  vectorId: string;
  sourceDB: string;
  matchCount?: number;
  region?: string;
}

export const ThreatCitationChip: React.FC<ThreatCitationChipProps> = ({
  vectorId,
  sourceDB,
  matchCount,
  region
}) => (
  <div className="bg-[#121a2d] border border-slate-700/80 rounded-lg p-2.5 flex items-start gap-2.5">
    <div className="p-1 rounded bg-red-500/20 text-red-400 mt-0.5">
      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2L1 21h22L12 2zm0 3.8L19.5 19h-15L12 5.8zM11 10h2v4h-2v-4zm0 6h2v2h-2v-2z"/>
      </svg>
    </div>
    <div className="text-xs">
      <div className="text-slate-300 font-semibold">
        {sourceDB} • <span className="font-mono text-red-400">{vectorId}</span>
      </div>
      {matchCount && region && (
        <div className="text-slate-400 text-[11px] mt-0.5">
          {matchCount.toLocaleString('en-IN')} incidents confirmed in {region} over past 7 days.
        </div>
      )}
    </div>
  </div>
);
```

---

## 4. Architectural Rules & Safety Constraints
1. **Separation of Determinism and Probabilistic AI**:
   - Math calculations (closing balance, IGST, FOREX sum, fees) must be rendered via verified formulas and labelled with `Δ ₹0.00 Variance`.
   - Heuristics and scam intent extraction must be clearly labelled as `AI DIAGNOSTIC (PROBABILISTIC)` citing specific dataset tokens or statement lines.
2. **Indian Rupee Formatting Rule**:
   - Always format INR using `en-IN` locale: `₹1,48,250.00` (e.g., thousands, then lakhs).
3. **Privacy by Design**:
   - Never send cleartext PAN, CVV, or passwords to remote servers. All PDF processing happens locally in-memory.
