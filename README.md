# FinSaathi — Financial Intelligence & Pre-Payment Threat Protection (India)

FinSaathi is a full-stack decision-support prototype combining **React + Vite** (frontend-only) with a **Python 3.11+ FastAPI + Pydantic v2 + SQLite + NetworkX + official `google-genai` SDK** backend.

> **Safety & Decision-Support Notice:** FinSaathi provides analytical decision support only. It never initiates, approves, blocks, freezes, or reverses payments, never performs live bank/NPCI/UPI lookups, and never computes a regulated credit bureau (CIBIL/Experian) score. All beneficiary graph data is clearly labelled **synthetic demo data**.

---

## Product Pillars

1. **Financial Intelligence (`/statements/upload`, `/statements/analysis`)**: PDF credit-card statement validation (MIME, size, `%PDF-` signature), Gemini multimodal extraction (preserving unknowns as `null`), and deterministic **Python `Decimal`** reconciliation (`RECONCILED`, `DISCREPANCY_FOUND`, `INCOMPLETE_DATA`, `NEEDS_REVIEW`).
2. **PaySentry (`/paysentry`, `/paysentry/results`)**: Pre-payment message & optional screenshot analysis (`ScamContext`), synthetic NetworkX beneficiary graph features (fan-in/fan-out, velocity, pass-through ratio, shortest path to flagged demo node), configurable 0–100 prototype heuristic risk index, and Gemini native function-calling orchestration executed in Python.
3. **Personal Risk Intelligence (`/risk-overview`)**: Source-labelled overview aggregated exclusively from stored statements and PaySentry history (date, source, and evidence reference per indicator). Explicitly **not** a credit score.
4. **Banking Investigation Workbench (`/workbench`)**: Human-analyst case queue (`NEW`, `NEEDS_REVIEW`, `REVIEWED`, `CLOSED`), evidence trail, synthetic graph visualization, and analyst notes (`PATCH /api/cases/{case_id}`).
5. **Scoped Assistant (`/assistant`)**: Statement- and case-scoped Q&A answering strictly from attached validated records and deterministic Decimal calculations, cleanly declining out-of-scope requests.

---

## Architecture Boundaries

- **Frontend (`src/`)**: Pure React + Vite SPA. Zero Node.js API routes, zero Firebase/DB logic, and zero browser Gemini API calls. All HTTP calls live in `src/services/api.js` using `VITE_API_BASE_URL` (default `http://localhost:8000/api`). Sample fixtures in `src/data/demoData.ts` are explicitly labelled as **Sample Fixture Preview** when FastAPI is offline and never silently replace failed API calls.
- **Backend (`backend/`)**: FastAPI + Pydantic v2 + SQLite (`finsaathi_demo.db`) + NetworkX + official `google-genai` Python SDK (`from google import genai`). All money arithmetic uses Python `Decimal`. `GEMINI_API_KEY` stays strictly in `backend/.env`.

---

## Windows PowerShell Setup & Run Commands

### 1. Start the Python FastAPI Backend (Terminal 1)

```powershell
# From the repository root
cd backend

# Create and activate a Python 3.11+ virtual environment
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install dependencies
python -m pip install --upgrade pip
pip install -r requirements.txt

# Configure environment variables (edit backend\.env to add your GEMINI_API_KEY)
Copy-Item .env.example .env
notepad .env

# Optional: verify your GEMINI_API_KEY and GEMINI_MODEL with the smoke test
python scripts\smoke_test_gemini.py

# Run the FastAPI server on http://localhost:8000
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Run Backend Pytest Suite (PowerShell)

```powershell
# From backend/ with .venv activated
pytest -v
```

### 3. Start the React + Vite Frontend (Terminal 2)

```powershell
# From the repository root
npm install

# Optional: configure custom backend URL (defaults to http://localhost:8000/api)
Copy-Item .env.example .env

# Run Vite dev server on http://localhost:3000
npm run dev
```

---

## REST API Endpoints

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend, SQLite, and Gemini config status |
| `POST` | `/api/statements/analyze` | Upload PDF, extract via Gemini, reconcile via `Decimal` |
| `GET` | `/api/statements` | List analyzed statements |
| `GET` | `/api/statements/{statement_id}` | Retrieve statement analysis detail |
| `GET` | `/api/statements/{statement_id}/transactions` | Retrieve extracted transactions |
| `POST` | `/api/paysentry/analyze` | Run PaySentry multimodal + synthetic graph + heuristic risk check |
| `GET` | `/api/cases` | List investigation cases (optional `?status=`) |
| `GET` | `/api/cases/{case_id}` | Retrieve single investigation case |
| `PATCH` | `/api/cases/{case_id}` | Update human review status (`NEW`/`NEEDS_REVIEW`/`REVIEWED`/`CLOSED`) & note |
| `GET` | `/api/risk/overview` | Source-labelled Personal Risk Intelligence overview |
| `POST` | `/api/chat` | Statement/case-scoped Q&A with evidence refs |

---

## Repository Layout

- `src/` — Frontend-only React + Vite application (`services/api.js`, `data/demoData.ts`, 8 routes, 14 reusable components)
- `backend/` — Python 3.11+ FastAPI API (`app/api/{health,statements,paysentry,cases,chat}.py`, `app/schemas/`, `app/services/`, `app/data/`, `tests/`, `scripts/smoke_test_gemini.py`)
- `docs/` — `architecture.md` (with 3-minute judging demo runbook), `DESIGN.md`, `prompts/README.md`, and `skills/gemini-api-dev/` traceability references
- `sample-data/` — Ready-to-upload synthetic demo credit-card statement PDF (`synthetic_hdfc_regalia_oct2024_demo.pdf`) and synthetic scam payloads (`synthetic_scam_messages.json`)

---

## Gemini Skills Traceability Note

This repository follows the official `google-genai` SDK guidance documented in `GEMINI_SKILLS_USAGE.md`, `AGENTS.md`, and `docs/skills/gemini-api-dev/` (upstream reference: `https://github.com/google-gemini/gemini-skills`, snapshot commit `c4d0c62c1240e08a90546186bf320600ab6a039a`, skill `gemini-api-dev`). Checked-in Markdown documentation is strictly for traceability and developer guidance—it is not executable code or a runtime dependency.

