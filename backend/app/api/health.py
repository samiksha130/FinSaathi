from __future__ import annotations

from fastapi import APIRouter

from app.config import get_settings
from app.data.db import get_db
from app.services.gemini_client import GeminiClientService

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check() -> dict:
    settings = get_settings()
    gemini = GeminiClientService(settings)
    db = get_db()

    db_status = "sqlite_ok"
    try:
        db.count_synthetic_nodes()
    except Exception:
        db_status = "sqlite_error"

    return {
        "status": "ok" if db_status == "sqlite_ok" else "degraded",
        "service": settings.app_name,
        "gemini_model": settings.gemini_model,
        "gemini_configured": gemini.is_configured,
        "database": db_status,
        "mode": "decision_support_demo",
    }
