# FinSaathi Design System — "Vigilant Precision"

## Visual Identity
- **Product:** FinSaathi — AI-Powered Financial Intelligence & Protection
- **Tagline:** Understand. Detect. Protect.
- **Theme:** Deep navy/ink fintech SaaS surfaces with strict semantic color separation and high-contrast numeric legibility.

## Color Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| Canvas Primary | `#0b1326` | Main application background |
| Deep Rail / Input | `#060e20` | Left navigation rail, form inputs, topology canvas |
| Card Surface | `#171f33` | Primary cards, analysis panels, case dossier |
| Elevated Sub-surface | `#131b2e` | Nested metrics, table strips, compliance callouts |
| Border Default | `#1e293b` / `#334155` | Subtle structural dividers and interactive borders |
| Primary Verified / Safe | `#14b8a6` / `#4fdbc8` | Verified reconciliation, primary actions, active navigation |
| Caution / Heuristic / Sample | `#f59e0b` / `#ffb95f` | Caution alerts, synthetic/sample notices, AI diagnostic blocks |
| High-Risk / Critical Only | `#ef4444` / `#ffb4ab` | Critical PaySentry alerts, discrepancy warnings, flagged nodes |

## Typography
- **Display / Headings:** `Space Grotesk`
- **Body / UI:** `Hanken Grotesk`
- **Monetary Figures, IDs & Telemetry:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` and Indian Rupee (`en-IN`, e.g., `₹1,48,250.00`) formatting.

## Component & State Discipline
- **14 Reusable Components:** `AppShell`, `Sidebar`, `Topbar`, `UploadDropzone`, `SummaryCard`, `TransactionTable`, `ReconciliationBadge`, `EvidenceReference`, `ScamSignalCard`, `RiskBreakdown`, `BeneficiaryGraph`, `CaseQueue`, `AnalystCasePanel`, `ChatPanel`.
- **Mandatory UI States:** Loading, empty, success, `INCOMPLETE_DATA`, `NEEDS_REVIEW`, `DISCREPANCY_FOUND`, backend-offline error, and explicit **Sample Fixture Preview** (never disguised as real API output).
- **Evidence vs Inference Separation:** Verified deterministic Python `Decimal` math uses teal accents; probabilistic AI diagnostics use amber-bordered diagnostic blocks citing page/line or transaction evidence.
