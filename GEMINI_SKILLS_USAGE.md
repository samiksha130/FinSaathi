# Gemini Skills Usage & Traceability

This project implements Gemini API integrations in `backend/app/services/gemini_client.py`, `backend/app/services/statement_service.py`, `backend/app/services/paysentry_orchestrator.py`, and `backend/app/services/chat_service.py` following the `gemini-api-dev` skill guidelines (`https://github.com/google-gemini/gemini-skills`).

> **Traceability Note:** Checked-in Markdown files (`GEMINI_SKILLS_USAGE.md`, `AGENTS.md`, and any optional pinned snapshot under `docs/skills/gemini-api-dev/`) are documentation for developer and audit traceability only. They are **not** executable code and **not** a runtime dependency.

## Applied Patterns

1. **Official SDK (`google-genai`)**:
   - Imports `from google import genai` and `from google.genai import types`.
   - Avoids deprecated `google-generativeai` imports and legacy `gemini-1.5-*` / `gemini-2.0-*` model IDs.
2. **Configurable Model ID**:
   - `GEMINI_MODEL` defaults to `gemini-4-hydrogen` in `backend/app/config.py` and can be overridden via `backend/.env`.
   - Smoke test available at `backend/scripts/smoke_test_gemini.py`.
   - No deprecated sampling parameters (`temperature`, `top_p`, `top_k`) are passed to Gemini 4 models.
3. **Structured Outputs with Pydantic v2**:
   - `GeminiStatementExtraction` (`backend/app/schemas/statements.py`) enforces null-preservation for missing PDF fields.
   - `ScamContext` (`backend/app/schemas/paysentry.py`) enforces structured extraction of social-engineering signals and verbatim evidence quotes.
4. **Native Function Calling with Python Execution**:
   - `PaySentryOrchestrator` declares `lookup_demo_beneficiary`, `get_demo_network_features`, `calculate_risk_index`, and `create_investigation_case` via `types.FunctionDeclaration` with `automatic_function_calling` disabled so Python validates every argument with Pydantic before executing deterministic graph/risk logic.
5. **Ephemeral Multimodal Handling**:
   - Statement PDFs and PaySentry screenshots are passed inline via `types.Part.from_bytes` rather than uploaded to persistent remote file storage.
