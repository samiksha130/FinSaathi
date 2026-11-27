from __future__ import annotations

from fastapi import APIRouter

from app.config import get_settings
from app.data.db import get_db
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.chat_service import answer_scoped_chat
from app.services.gemini_client import GeminiClientService

router = APIRouter(tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
def scoped_chat_endpoint(payload: ChatRequest) -> ChatResponse:
    settings = get_settings()
    db = get_db()
    gemini = GeminiClientService(settings)
    return answer_scoped_chat(db=db, gemini=gemini, request=payload)
