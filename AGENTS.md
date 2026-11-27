# AGENTS.md — FinSaathi Engineering Constitution

## Stack & Separation of Concerns
- **Frontend (`src/`)**: React + Vite + Tailwind CSS. Strictly frontend-only. Do not add Node.js backend endpoints, Firebase, client-side databases, or direct browser Gemini calls. Route all network calls through `src/services/api.js` using `VITE_API_BASE_URL`.
- **Backend (`backend/`)**: Python 3.11+ + FastAPI + Pydantic v2 + SQLite + NetworkX + official `google-genai` Python SDK.
- **Money Arithmetic**: Use Python `decimal.Decimal` exclusively for all financial calculations and reconciliation. Never use binary floating point for currency totals.

## Gemini SDK Rules
- Use `from google import genai` and `from google.genai import types` (`google-genai` package). Never use deprecated `google-generativeai`.
- Keep `GEMINI_API_KEY` exclusively in `backend/.env` (never in source control or frontend code).
- Keep the model ID configurable via `GEMINI_MODEL` in `backend/app/config.py` (default `gemini-4-hydrogen`); verify with `backend/scripts/smoke_test_gemini.py`.
- Use Pydantic structured outputs (`response_mime_type="application/json"`, `response_schema=...`) for extraction tasks and native function calling (`types.Tool(function_declarations=[...])`) with Python-side argument validation and execution.
- Process sensitive PDFs/screenshots ephemerally via inline `types.Part.from_bytes` without persisting files to external storage.

## Safety & Honesty Rules
- Treat all statement reconciliations, PaySentry risk indices, and assistant responses as **decision support only**.
- Never initiate, approve, block, freeze, or reverse payments or bank accounts.
- Never claim a card issuer made an error solely because extracted figures do not reconcile.
- Clearly label synthetic beneficiary graph data and UI sample fixtures; never silently mock failed API requests.
- Personal Risk Overview is strictly a source-labelled summary of stored app records, never a CIBIL/bureau credit score.
