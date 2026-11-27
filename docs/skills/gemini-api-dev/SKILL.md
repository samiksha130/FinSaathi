# gemini-api-dev — Traceability Reference

> **Traceability Notice:** This file is a project documentation reference aligned with the upstream `google-gemini/gemini-skills` repository (`https://github.com/google-gemini/gemini-skills`, snapshot commit `c4d0c62c1240e08a90546186bf320600ab6a039a`). It is **not** executable code and **not** a runtime dependency. Replace with the exact verbatim files from `gemini-skills-main.zip` when syncing your local GitHub repo if desired.

## Core Rules Applied in FinSaathi (`backend/`)

1. **Official SDK Only:** Use `google-genai` (`from google import genai`, `from google.genai import types`). Never use deprecated `google-generativeai`.
2. **Configurable Current Model ID:** Read `GEMINI_MODEL` from `backend/.env` (default `gemini-4-hydrogen`); verify with `backend/scripts/smoke_test_gemini.py`. Never hardcode legacy `gemini-1.5-*` or `gemini-2.0-*` models. Do not pass deprecated sampling parameters (`temperature`, `top_p`, `top_k`) to Gemini 4 models.
3. **Structured Outputs with Pydantic v2:** Pass `response_mime_type="application/json"` and `response_schema=PydanticModel` for statement extraction (`GeminiStatementExtraction`) and scam context extraction (`ScamContext`), validating every output via Pydantic.
4. **Native Function Calling with Python Execution:** Declare tools via `types.Tool(function_declarations=[...])` with `AutomaticFunctionCallingConfig(disable=True)` so Python validates every argument and executes deterministic graph/risk code.
5. **Privacy & Ephemeral Multimodal Inputs:** Pass sensitive PDFs and screenshots inline via `types.Part.from_bytes`; opt out of interaction persistence (`store=False`) when using the Interactions API (`GEMINI_USE_INTERACTIONS_API=true`), and delete any temporary remote file handles in `finally` blocks.
