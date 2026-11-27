"""FinSaathi Gemini Model Availability Smoke Test.

Run from backend/ after setting GEMINI_API_KEY and GEMINI_MODEL in backend/.env:
    python scripts/smoke_test_gemini.py

Verifies:
1. Official `google-genai` SDK import works.
2. Configured `GEMINI_MODEL` is reachable with your `GEMINI_API_KEY`.
3. Pydantic structured JSON output parses cleanly.
"""

from __future__ import annotations

import sys
from pathlib import Path

from pydantic import BaseModel

# Ensure backend/ is importable when invoked directly
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import get_settings
from app.services.gemini_client import GeminiClientService


class SmokeTestResponse(BaseModel):
    status: str
    model_echo: str
    currency_rule: str


def main() -> int:
    settings = get_settings()
    client = GeminiClientService(settings)

    print(f"[FinSaathi Smoke Test] Target model: {settings.gemini_model}")
    if not client.is_configured:
        print("ERROR: GEMINI_API_KEY is missing or still set to placeholder in backend/.env.")
        return 1

    try:
        result = client.generate_structured(
            prompt=(
                f"Respond with status='ok', model_echo='{settings.gemini_model}', "
                "and currency_rule='Python Decimal only'."
            ),
            response_schema=SmokeTestResponse,
            system_instruction="Return strict JSON matching the requested schema.",
        )
        print("SUCCESS:", result.model_dump_json(indent=2))
        return 0
    except Exception as exc:
        print(f"FAILED: {type(exc).__name__}: {exc}")
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
