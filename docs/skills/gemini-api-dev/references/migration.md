# Google Gen AI SDK Migration Reference (`google-generativeai` -> `google-genai`)

> **Traceability Reference:** Upstream `https://github.com/google-gemini/gemini-skills` (snapshot commit `c4d0c62c1240e08a90546186bf320600ab6a039a`). Documentation only — not executable code.

| Legacy (Prohibited) | Current Official Pattern (`google-genai`) |
| :--- | :--- |
| `import google.generativeai as genai` | `from google import genai` and `from google.genai import types` |
| `genai.configure(api_key=...)` | `client = genai.Client(api_key=settings.gemini_api_key)` |
| `genai.GenerativeModel("gemini-1.5-flash")` | `client.models.generate_content(model=settings.gemini_model, ...)` |
| Untyped JSON string parsing | `types.GenerateContentConfig(response_mime_type="application/json", response_schema=PydanticSchema)` |
| Persistent file upload without cleanup | Inline `types.Part.from_bytes(data=..., mime_type=...)` or `client.files.delete(name=...)` in `finally` |
| Server-stored interactions by default | `client.interactions.create(..., store=False)` for private financial material |
