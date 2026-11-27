from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, File, Form, UploadFile

from app.config import get_settings
from app.data.db import get_db
from app.schemas.paysentry import PaySentryAnalysisResponse
from app.services.gemini_client import GeminiClientService
from app.services.paysentry_orchestrator import (
    PaySentryOrchestrator,
    validate_screenshot_upload,
)

router = APIRouter(tags=["paysentry"])


@router.post("/paysentry/analyze", response_model=PaySentryAnalysisResponse)
async def run_paysentry_analysis(
    amount: str = Form(...),
    currency: str = Form(default="INR"),
    recipient_ref: str = Form(...),
    first_time_payee: bool = Form(default=True),
    stated_purpose: str = Form(default=""),
    contact_channel: str = Form(default="SMS"),
    message_text: str = Form(default=""),
    user_context: str = Form(default=""),
    screenshot: Optional[UploadFile] = File(default=None),
) -> PaySentryAnalysisResponse:
    settings = get_settings()
    db = get_db()
    gemini = GeminiClientService(settings)

    screenshot_bytes: Optional[bytes] = None
    screenshot_mime: Optional[str] = None
    if screenshot is not None:
        raw_img = await screenshot.read()
        if raw_img:
            screenshot_mime = validate_screenshot_upload(
                content_type=screenshot.content_type,
                file_bytes=raw_img,
                settings=settings,
            )
            screenshot_bytes = raw_img

    orchestrator = PaySentryOrchestrator(db=db, gemini=gemini)
    return orchestrator.analyze(
        amount=amount,
        currency=currency,
        recipient_ref=recipient_ref,
        first_time_payee=first_time_payee,
        stated_purpose=stated_purpose,
        contact_channel=contact_channel,
        message_text=message_text,
        user_context=user_context,
        screenshot_bytes=screenshot_bytes,
        screenshot_mime=screenshot_mime,
    )
