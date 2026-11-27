---
name: Vigilant Precision
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#bbcac6'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#859490'
  outline-variant: '#3c4947'
  surface-tint: '#4fdbc8'
  primary: '#4fdbc8'
  on-primary: '#003731'
  primary-container: '#14b8a6'
  on-primary-container: '#00423b'
  inverse-primary: '#006b5f'
  secondary: '#ffb95f'
  on-secondary: '#472a00'
  secondary-container: '#ee9800'
  on-secondary-container: '#5b3800'
  tertiary: '#ffb3ad'
  on-tertiary: '#68000a'
  tertiary-container: '#ff7d76'
  on-tertiary-container: '#7b000e'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#71f8e4'
  primary-fixed-dim: '#4fdbc8'
  on-primary-fixed: '#00201c'
  on-primary-fixed-variant: '#005048'
  secondary-fixed: '#ffddb8'
  secondary-fixed-dim: '#ffb95f'
  on-secondary-fixed: '#2a1700'
  on-secondary-fixed-variant: '#653e00'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3ad'
  on-tertiary-fixed: '#410004'
  on-tertiary-fixed-variant: '#930013'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  headline-xl:
    fontFamily: Space Grotesk
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Space Grotesk
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-numeric:
    fontFamily: JetBrains Mono
    fontSize: 15px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: -0.01em
  label-code:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-badge:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-desktop: 1.5rem
  margin: 1rem
  margin-tablet: 1.5rem
  margin-desktop: 2.5rem
  space-2xs: 0.25rem
  space-xs: 0.375rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
  space-2xl: 2rem
---

## Brand & Style

This design system is engineered for critical financial protection, compliance, and wealth intelligence in the Indian market. The core personality combines institutional credibility with proactive defense: calm under pressure, rigorously precise, watchful, and unmistakable in moments of high risk.

The visual direction uses a Technical Editorial and High-Contrast Cockpit style. Dense arrays of financial data, verification badges, and real-time transaction scrutiny are grounded in deeply saturated dark navy foundations. The interface avoids frivolous ornamentation or heavy blurred gradients, relying instead on razor-sharp borders, explicit state badges, and scannable visual contrast. AI-generated insights are visually and structurally segregated from core deterministic calculations to reinforce user trust and regulatory clarity.

## Colors

The color palette operates in an explicit default dark mode to manage eye fatigue during data-intensive financial audits while emphasizing luminous status signals.

- **Primary (Security Teal - `#14B8A6`):** The signature anchor for safety, system health, verified calculations, and validated NPCI/UPI routes. Variants include `#0D9488` for interactive press/hover states and `#2DD4BF` for micro-accents and positive balance highlights.
- **Secondary (Caution Amber - `#F59E0B`):** Denotes non-fatal risks, items requiring manual review, unverified payees, and pending mandates. Accent highlight: `#FBBF24`.
- **Tertiary (High-Risk Crimson - `#EF4444`):** Reserved strictly for scam patterns, blacklisted account targets, high-severity alerts, and critical anomalies. Accent: `#F87171`.
- **Neutral Backgrounds & Canvas:** 
  - Base canvas: `#0A0F1D` (Deep Ink Navy)
  - Card & Container Surface: `#0F172A` (Slate Navy)
  - Elevated Container / Field Fill: `#1E293B` (Muted Ink)
- **Text & Content Hierarchy:**
  - High emphasis: `#F8FAFC`
  - Medium emphasis (explanatory body, field labels): `#94A3B8`
  - Low emphasis (captions, inactive keys, borders): `#64748B`
- **Borders & Dividers:** Crisp boundaries built using `#334155` at 50% to 100% opacity to maintain structure without introducing visual noise.

## Typography

The typographic hierarchy uses three distinct typefaces to handle distinct cognitive tasks:

1. **Display & Section Headers (`Space Grotesk`):** Delivers a technical, sharp posture suitable for financial diagnostics and metrics.
2. **Body & Interface Narrative (`Hanken Grotesk`):** Provides high legibility at dense scale for financial reports, verification clauses, and advice copy.
3. **Monospaced Data & Verification (`JetBrains Mono`):** Applied to all financial figures, account masks, transaction IDs, security hashes, and badge indicators.

### Currency Formatting Rules (Indian Rupee - ₹)
- Never pair standard sans-serif numerals with an isolated glyph if tabular alignments are required; render full monetary values using `JetBrains Mono`.
- Follow the Indian numbering system convention (`₹1,00,000` rather than `₹100,000`).
- The currency symbol `₹` must match the font size and baseline of the accompanying integer, set in medium weight without artificial horizontal scaling.

## Layout & Spacing

The layout model is optimized for high information density across multi-column data sheets, threat timelines, and verification panels.

- **Grid Strategy:** A fluid 12-column grid on desktop screens (`≥1024px`), 8-column layout on tablet devices (`640px` to `1023px`), and a 4-column compact flow on mobile devices (`<640px`).
- **Rhythm & Gaps:** Column gutters shift from `1rem` on handheld screens to `1.5rem` on desktop displays. Outer margins maintain strict containment with `1rem` for mobile devices and expand up to `2.5rem` for widescreen terminal views.
- **Component Flow:** Padding and layout gaps rely strictly on the `space-*` scale. Core financial data widgets and line-item rows prioritize compact vertical padding (`space-xs` to `space-sm`) to maximize visible surface area without clipping essential transaction metadata.

## Elevation & Depth

This design system avoids soft dropshadows and heavy Gaussian blurs. Visual depth is established through **Tonal Stacking and Crisp Boundary Lines**:

- **Level 0 (Canvas Base):** Solid `#0A0F1D`. All primary viewport real estate resides here.
- **Level 1 (Card & Module Layer):** Solid `#0F172A` with a 1px border colored `#1E293B`.
- **Level 2 (Nested Panels, Inputs, Table Cells):** Solid `#1E293B` with a 1px border colored `#334155`.
- **Level 3 (Modals, Overlays, Floating Tooltips):** Background `#0F172A` resting behind a 1px hairline border in `#475569`. Paired with a subtle directional ambient boundary: `0 8px 24px -4px rgba(2, 6, 23, 0.7)`. No colorful diffuse glows are permitted.
- **State Highlighting:** Critical states elevate their boundary color directly (e.g., a high-risk security alert triggers a 1px solid `#EF4444` border and a `#EF444410` background tint).

## Shapes

The geometric architecture uses structured, low-radius shaping (Soft, level `1`) to reinforce precision, efficiency, and architectural discipline.

- **Base Elements (Buttons, Inputs, Table Rows):** Standard `0.25rem` (4px) corner radii.
- **Cards and Containers:** `rounded-lg` (`0.5rem` / 8px).
- **Modals and Threat Warning Panels:** `rounded-xl` (`0.75rem` / 12px).
- **Pill Badges and Status Dots:** Excluded from the base level radius; status indicators and code-level verification chips employ a full-bleed rounded contour (`rounded-full`) to immediately contrast against angular data containers.

## Components

### Buttons
- **Primary Safe Action:** Filled Teal `#14B8A6` with `#0A0F1D` bold text. Hover shifts to `#0D9488`.
- **Destructive/High-Risk Action:** Filled Crimson `#EF4444` with `#F8FAFC` text.
- **Secondary/Neutral Action:** Deep navy container `#1E293B`, 1px border `#334155`, text `#F8FAFC`.
- **Dimensions:** Compact height (36px desktop / 40px mobile), 4px border radius, monospaced or medium-weighted tracking.

### Badges & Verification Tags
- **Deterministic/Verified Badge:** Hex `#0D94881A` background, 1px border `#14B8A6`, text `#2DD4BF`. Prefixed by a discrete numeric check glyph.
- **Review Needed / Ambiguous:** Hex `#F59E0B1A` background, 1px border `#F59E0B`, text `#FBBF24`.
- **High-Risk Scam Flag:** Hex `#EF44441A` background, 1px border `#EF4444`, text `#F87171`. All uppercase using `label-badge`.

### Input Fields & Controls
- **Standard Field:** Background `#0F172A`, 1px border `#334155`, text `#F8FAFC`. Focus ring utilizes a sharp 1px `#14B8A6` inset/outset with zero multi-pixel blur.
- **Checkboxes & Radios:** Sharp square and circular controls with 1px border `#475569`. Active states toggle solid `#14B8A6` with black glyph interiors.

### Cards & Layout Modules
- Primary containers sit on `#0F172A` with a 1px `#1E293B` outer stroke.
- Header bars within cards carry an explicit divider border (`1px solid #1E293B`) to separate metadata from body metrics.

### AI Explanations vs. Verified Calculations
- **Deterministic Math Blocks (System Source):** Presented inside structured tabular containers with sharp borders, fixed-pitch typography (`JetBrains Mono`), neutral labels, and a subtle "VERIFIED ENGINE" badge in Security Teal.
- **AI-Generated Intelligence Blocks:** Housed within a dedicated container style:
  - Outer border features a dashed or segmented pattern (`1px dashed #64748B`).
  - Subtle background fill `#131C31`.
  - Mandatory header tag: "AI DIAGNOSTIC · PROBABILISTIC".
  - Body text set in `Hanken Grotesk` with high editorial spacing to prevent users from mistaking predictive recommendations for ledger-audited balances.