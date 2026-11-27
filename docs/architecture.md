# FinSaathi — Architecture & Judging Demo Runbook

**Tagline:** *Understand. Detect. Protect.*

FinSaathi combines **Financial Intelligence** (credit-card statement extraction, Python `Decimal` reconciliation, and evidence-cited Q&A) with **PaySentry** (pre-payment scam context analysis, synthetic NetworkX beneficiary investigation, and explainable prototype risk scoring), connected into **Personal Risk Intelligence** and a **Banking Investigation Workbench**.

---

## 1. System Topology & Strict Separation of Concerns

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Experience (`src/`)** | React 19 + Vite + Tailwind CSS v4 | Responsive customer & analyst UI (8 pages, 14 reusable components). Strictly frontend-only; all HTTP calls go through `src/services/api.js` using `VITE_API_BASE_URL`. |
| **API / Orchestration (`backend/app/api/`)** | Python 3.11+ + FastAPI + Pydantic v2 | Multipart PDF/image validation, CORS, `X-Request-ID` tracing, structured JSON logging, centralized error handling, and REST contracts (`/health`, `/statements/*`, `/paysentry/*`, `/cases/*`, `/risk/overview`, `/chat`). |
| **AI (`backend/app/services/gemini_client.py`)** | Official `google-genai` Python SDK | Configurable `GEMINI_MODEL` (default `gemini-4-hydrogen`), Pydantic structured outputs (`response_schema`), inline ephemeral multimodal bytes (`types.Part.from_bytes`), optional Interactions API (`store=False`), and native function calling. |
| **Deterministic Engines (`backend/app/services/`)** | Python `Decimal` + `NetworkX` | Exact financial balance reconciliation (`reconciliation.py`), synthetic graph topology metrics (`beneficiary_graph.py`), and transparent configurable 0–100 heuristic risk index (`risk_engine.py`). |
| **Persistence (`backend/app/data/`)** | SQLite (`finsaathi_demo.db`) | Parameterized SQL storage for analyzed statements, investigation cases, human analyst decisions, and synthetic beneficiary seed nodes/edges. |

---

## 2. Coordinated Agent Workflow (Single Orchestrator Pattern)

Rather than four heavyweight autonomous microservices, FinSaathi implements five clean logical roles coordinated through Python services and `PaySentryOrchestrator`:

1. **Financial Document Analyst** (`statement_service.py` + `reconciliation.py`): Extracts structured statement metadata & transactions preserving unknowns as `null`, masks card/PAN identifiers, and reconciles balances with Python `Decimal`.
2. **Scam Context Analyst** (`paysentry_orchestrator.py`): Extracts `ScamContext` (urgency, threats, impersonation, secrecy, OTP/PIN, remote access, suspicious links/QR, verbatim quotes, confidence, unknowns) via Gemini multimodal structured output.
3. **Beneficiary Investigator** (`beneficiary_graph.py`): Executes `lookup_demo_beneficiary` and `get_demo_network_features` over the clearly labelled synthetic SQLite/NetworkX graph (fan-in/fan-out, 24h velocity, pass-through ratio, average holding time, shortest path to synthetic flagged nodes).
4. **Risk Analyst** (`risk_engine.py`): Executes `calculate_risk_index` deterministically in Python with exact Playbook weights:
   - **Social Engineering Context**: max `40`
   - **Beneficiary Network (Synthetic)**: max `30`
   - **Transaction Behaviour**: max `20`
   - **Context Consistency**: max `10`
5. **Case Copilot** (`paysentry_orchestrator.py` + `cases.py`): Coordinates native Gemini function calling (with Python validating every tool argument via Pydantic), generates a grounded explanation distinguishing observed evidence from model inferences, and logs a human-review case (`NEW` / `NEEDS_REVIEW` / `REVIEWED` / `CLOSED`) with `reviewer_decision`.

---

## 3. Security & Responsible-Use Guardrails

- **Never shipped as real capabilities:** No live UPI/NPCI/bank lookup, no live fraud database, no automated payment block/freeze/reversal, no KYC validation, no guaranteed fraud verdict, and no CIBIL/Experian credit score.
- **Data Privacy:** `GEMINI_API_KEY` stays strictly in `backend/.env` (excluded from Git). Sensitive PDFs and screenshots are processed ephemerally in RAM via inline `types.Part.from_bytes` without saving raw files or screenshots to disk/DB; 16-digit card numbers and PANs are masked before persistence (`services/privacy.py`); `GEMINI_STORE_INTERACTIONS` defaults to `false`.
- **Honesty:** Sample UI fixtures are explicitly marked as **Sample Fixture Preview** when FastAPI is offline; failed API requests never silently fall back to mocked answers.

---

## 4. Three-Minute Judging Demo Sequence (Playbook Page 11)

1. **0:00 – 0:25 (Vision):** Show the Unified Dashboard (`/`): *"Understand. Detect. Protect."* — one companion connecting statement intelligence, pre-payment safety checks, personal exposure overview, and human analyst triage.
2. **0:25 – 1:10 (Journey A — Financial Intelligence):** Navigate to **Statement Upload** (`/statements/upload`), drop `sample-data/synthetic_hdfc_regalia_oct2024_demo.pdf`, inspect **Statement Analysis** (`/statements/analysis`) showing Gemini structured extraction, exact Python `Decimal` reconciliation, fee/GST breakdown, and ask a scoped question in **Assistant** (`/assistant`).
3. **1:10 – 2:10 (Journey B — PaySentry):** Navigate to **PaySentry Check** (`/paysentry`), select the Electricity Disconnection SMS or Bank KYC OTP preset, submit to `POST /api/paysentry/analyze`, and walk through **PaySentry Results** (`/paysentry/results`): extracted scam quotes, synthetic NetworkX graph (fan-in, pass-through, holding time, hops to flagged node), deterministic `40/30/20/10` risk breakdown, and safe verification checklist.
4. **2:10 – 2:45 (Connected Platform Views):** Open **Banking Investigation Workbench** (`/workbench`) to inspect the generated case, update the human review status (`REVIEWED`) + reviewer disposition + analyst note (`PATCH /api/cases/{case_id}`), and briefly show **Personal Risk Overview** (`/risk-overview`) with source-labelled indicators and non-credit-score disclaimer.
5. **2:45 – 3:00 (Architecture Wrap-Up):** Summarize: *Gemini understands unstructured documents and scam context; Python `Decimal` and `NetworkX` compute deterministic math and graph features; humans retain full decision control.*
