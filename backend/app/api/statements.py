from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.config import get_settings
from app.data.db import get_db
from app.schemas.statements import StatementAnalysisResponse, TransactionItem
from app.services.gemini_client import GeminiClientService
from app.services.statement_service import analyze_statement_pdf

router = APIRouter(prefix="/statements", tags=["statements"])


@router.post("/analyze", response_model=StatementAnalysisResponse)
async def upload_and_analyze_statement(
    file: UploadFile = File(...),
    pdf_password: Optional[str] = Form(default=None),
) -> StatementAnalysisResponse:
    """Validate an uploaded credit-card PDF, extract structured fields via Gemini, and reconcile with Decimal.

    Note: Password-protected PDFs are not decrypted server-side without an explicit decryption library;
    the optional field is accepted for client contract parity and never persisted or logged.
    """
    _ = pdf_password  # intentionally never logged or stored
    file_bytes = await file.read()
    settings = get_settings()
    db = get_db()
    gemini = GeminiClientService(settings)

    return analyze_statement_pdf(
        db=db,
        gemini=gemini,
        filename=file.filename or "statement.pdf",
        content_type=file.content_type,
        file_bytes=file_bytes,
        settings=settings,
    )


@router.get("", response_model=List[StatementAnalysisResponse])
def list_analyzed_statements() -> List[StatementAnalysisResponse]:
    db = get_db()
    rows = db.list_statements()
    return [StatementAnalysisResponse.model_validate(row) for row in rows]


@router.get("/{statement_id}", response_model=StatementAnalysisResponse)
def get_statement_detail(statement_id: str) -> StatementAnalysisResponse:
    db = get_db()
    row = db.get_statement(statement_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Statement '{statement_id}' not found.")
    return StatementAnalysisResponse.model_validate(row)


@router.get("/{statement_id}/transactions", response_model=List[TransactionItem])
def get_statement_transactions(statement_id: str) -> List[TransactionItem]:
    db = get_db()
    row = db.get_statement(statement_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Statement '{statement_id}' not found.")
    stmt = StatementAnalysisResponse.model_validate(row)
    return stmt.transactions
