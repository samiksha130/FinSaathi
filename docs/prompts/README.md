# FinSaathi Build Playbook Prompts Index

Reference summary of the prompt stages from `FinSaathi_Product_Vision_and_Build_Playbook.pdf`:

- **Google Stitch UI Design (Prompts S1 – S3):** Unified dark-navy fintech SaaS design system (*"Understand. Detect. Protect."*), 8 core screens, 14 reusable components, explicit evidence vs inference styling, and strict separation of sample fixtures from live FastAPI data.
- **AI Studio Build — Frontend (Prompts A1 – A2):** Frontend-only React + Vite SPA (`src/`), centralized `src/services/api.js` using `VITE_API_BASE_URL`, zero browser Gemini calls or Node business logic.
- **AI Studio Build — Python Backend (Prompts B1 – B6):**
  - **B1:** FastAPI foundation (`main.py`, `config.py`, CORS, structured logging, `X-Request-ID`, SQLite, `/api/health`).
  - **B2:** Financial Intelligence PDF validation (`%PDF-`, MIME, size), Gemini extraction preserving unknowns as `null`, pure Python `Decimal` reconciliation, scoped `/api/chat`.
  - **B3:** PaySentry multimodal `ScamContext` extraction, evidence quotes, safe action checklist.
  - **B4:** Synthetic SQLite/NetworkX beneficiary graph (fan-in/out, velocity, pass-through ratio, holding time, hops to flagged demo node) + deterministic `40/30/20/10` heuristic risk index.
  - **B5:** Single `PaySentryOrchestrator` coordinating logical roles with native Gemini function calling executed in Python + human-review case statuses and `reviewer_decision`.
  - **B6:** Source-labelled Personal Risk Intelligence overview (strictly non-credit-score).
