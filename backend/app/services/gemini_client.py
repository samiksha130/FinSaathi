from __future__ import annotations

import logging
from typing import Any, Callable, Dict, List, Optional, Sequence, Type, TypeVar

from pydantic import BaseModel, ValidationError

from app.config import Settings, get_settings

logger = logging.getLogger("finsaathi.gemini")

T = TypeVar("T", bound=BaseModel)


class GeminiNotConfiguredError(RuntimeError):
    """Raised when GEMINI_API_KEY is not configured in the FastAPI environment."""


class GeminiTimeoutError(RuntimeError):
    """Raised when a Gemini API request exceeds the configured timeout."""


class GeminiServiceError(RuntimeError):
    """Raised when Gemini returns an invalid payload or upstream error."""


class GeminiClientService:
    """Thin wrapper over the official `google-genai` Python SDK.

    Architecture rules enforced:
    - Uses `from google import genai` and `from google.genai import types` ONLY.
    - Reads model ID from `settings.gemini_model` (never hardcoded legacy model IDs).
    - Keeps sensitive PDFs/screenshots ephemeral using inline `types.Part.from_bytes`
      (no persistent cloud file uploads).
    - Never passes deprecated sampling parameters to Gemini 4 models.
    - Never silently substitutes mocked responses on error or missing API key.
    """

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    @property
    def is_configured(self) -> bool:
        key = (self.settings.gemini_api_key or "").strip()
        return bool(key) and key != "YOUR_GEMINI_API_KEY"

    def _build_client(self) -> Any:
        if not self.is_configured:
            raise GeminiNotConfiguredError(
                "GEMINI_API_KEY is not configured in the FastAPI backend environment. "
                "Add GEMINI_API_KEY to backend/.env to run live Gemini analysis."
            )
        try:
            from google import genai
            from google.genai import types
        except ImportError as exc:
            raise GeminiServiceError(
                "Official `google-genai` Python SDK is not installed. Run `pip install -r requirements.txt`."
            ) from exc

        return genai.Client(
            api_key=self.settings.gemini_api_key,
            http_options=types.HttpOptions(timeout=self.settings.gemini_timeout_seconds * 1000),
        )

    def generate_structured(
        self,
        *,
        prompt: str,
        response_schema: Type[T],
        system_instruction: str,
        attachment_bytes: Optional[bytes] = None,
        attachment_mime: Optional[str] = None,
    ) -> T:
        """Invoke Gemini with strict Pydantic structured output and optional inline multimodal bytes."""
        client = self._build_client()
        from google.genai import types

        parts: List[Any] = []
        if attachment_bytes and attachment_mime:
            parts.append(
                types.Part.from_bytes(
                    data=attachment_bytes,
                    mime_type=attachment_mime,
                )
            )
        parts.append(prompt)

        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            response_mime_type="application/json",
            response_schema=response_schema,
        )

        try:
            response = client.models.generate_content(
                model=self.settings.gemini_model,
                contents=parts,
                config=config,
            )
        except TimeoutError as exc:
            raise GeminiTimeoutError(
                f"Gemini request timed out after {self.settings.gemini_timeout_seconds}s."
            ) from exc
        except Exception as exc:
            msg = str(exc)
            if "timeout" in msg.lower() or "timed out" in msg.lower() or "deadline" in msg.lower():
                raise GeminiTimeoutError(f"Gemini request timed out: {msg}") from exc
            logger.exception("Gemini structured generation failed")
            raise GeminiServiceError(f"Gemini API call failed: {msg}") from exc

        # Prefer SDK parsed object when available; otherwise validate raw JSON text via Pydantic
        parsed = getattr(response, "parsed", None)
        if isinstance(parsed, response_schema):
            return parsed

        raw_text = (getattr(response, "text", None) or "").strip()
        if not raw_text:
            raise GeminiServiceError("Gemini returned an empty response body.")

        try:
            return response_schema.model_validate_json(raw_text)
        except ValidationError as exc:
            logger.warning("Gemini output failed Pydantic validation: %s", exc)
            raise GeminiServiceError(
                f"Gemini response did not match schema {response_schema.__name__}: {exc}"
            ) from exc

    def delete_remote_file_safely(self, client: Any, file_name: Optional[str]) -> None:
        """Best-effort deletion of any temporary Gemini Files API resource."""
        if not file_name:
            return
        try:
            client.files.delete(name=file_name)
        except Exception as exc:
            logger.warning("Failed to delete temporary Gemini file %s: %s", file_name, exc)

    def generate_text(
        self,
        *,
        prompt: str,
        system_instruction: str,
    ) -> str:
        """Generate grounded plain-text narrative from validated findings.

        Supports opting into the Gemini Interactions API (`GEMINI_USE_INTERACTIONS_API=true`)
        with `store=False` by default so private financial context is not persisted remotely.
        """
        client = self._build_client()
        from google.genai import types

        if self.settings.gemini_use_interactions_api and hasattr(client, "interactions"):
            try:
                interaction = client.interactions.create(
                    model=self.settings.gemini_model,
                    input=prompt,
                    system_instruction=system_instruction,
                    store=self.settings.gemini_store_interactions,
                )
                text = (getattr(interaction, "output_text", None) or "").strip()
                if text:
                    return text
            except Exception as exc:
                logger.warning(
                    "Interactions API call failed (%s); falling back to generate_content.", exc
                )

        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
        )
        try:
            response = client.models.generate_content(
                model=self.settings.gemini_model,
                contents=prompt,
                config=config,
            )
        except TimeoutError as exc:
            raise GeminiTimeoutError(
                f"Gemini request timed out after {self.settings.gemini_timeout_seconds}s."
            ) from exc
        except Exception as exc:
            msg = str(exc)
            if "timeout" in msg.lower() or "timed out" in msg.lower() or "deadline" in msg.lower():
                raise GeminiTimeoutError(f"Gemini request timed out: {msg}") from exc
            raise GeminiServiceError(f"Gemini text generation failed: {msg}") from exc

        text = (getattr(response, "text", None) or "").strip()
        if not text:
            raise GeminiServiceError("Gemini returned an empty text response.")
        return text

    def run_function_calling_loop(
        self,
        *,
        prompt: str,
        system_instruction: str,
        tool_declarations: Sequence[Dict[str, Any]],
        tool_executor: Callable[[str, Dict[str, Any]], Dict[str, Any]],
        max_rounds: int = 5,
    ) -> str:
        """Execute a bounded native Gemini function-calling loop where Python runs all tools.

        Each declared tool is invoked strictly via `tool_executor`, which validates arguments
        and executes deterministic Python code. Gemini only orchestrates tool selection and
        narrates validated tool outputs.
        """
        client = self._build_client()
        from google.genai import types

        func_decls = [
            types.FunctionDeclaration(
                name=td["name"],
                description=td["description"],
                parameters_json_schema=td["parameters"],
            )
            for td in tool_declarations
        ]
        tools = [types.Tool(function_declarations=func_decls)]
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            tools=tools,
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        )

        contents: List[Any] = [types.Content(role="user", parts=[types.Part.from_text(text=prompt)])]

        for _round in range(max_rounds):
            try:
                response = client.models.generate_content(
                    model=self.settings.gemini_model,
                    contents=contents,
                    config=config,
                )
            except TimeoutError as exc:
                raise GeminiTimeoutError(
                    f"Gemini function-calling turn timed out after {self.settings.gemini_timeout_seconds}s."
                ) from exc
            except Exception as exc:
                msg = str(exc)
                if "timeout" in msg.lower() or "timed out" in msg.lower() or "deadline" in msg.lower():
                    raise GeminiTimeoutError(f"Gemini function-calling timed out: {msg}") from exc
                raise GeminiServiceError(f"Gemini function-calling failed: {msg}") from exc

            function_calls = getattr(response, "function_calls", None) or []
            candidates = getattr(response, "candidates", None) or []
            if candidates and getattr(candidates[0], "content", None):
                contents.append(candidates[0].content)

            if not function_calls:
                return (getattr(response, "text", None) or "").strip()

            response_parts: List[Any] = []
            for fc in function_calls:
                fc_name = getattr(fc, "name", "")
                fc_args = dict(getattr(fc, "args", None) or {})
                tool_result = tool_executor(fc_name, fc_args)
                response_parts.append(
                    types.Part.from_function_response(
                        name=fc_name,
                        response=tool_result,
                    )
                )

            contents.append(types.Content(role="user", parts=response_parts))

        raise GeminiServiceError("Gemini function-calling loop exceeded maximum tool rounds.")
