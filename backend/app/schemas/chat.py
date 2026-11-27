from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field
from app.schemas.statements import EvidenceCitation


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1500)
    statement_id: Optional[str] = None
    case_id: Optional[str] = None


class ChatAuditRow(BaseModel):
    label: str
    amount: str
    highlight: bool = False
    is_total: bool = False


class ChatAuditLedger(BaseModel):
    title: str
    subtitle: Optional[str] = None
    rows: List[ChatAuditRow] = Field(default_factory=list)


class ChatResponse(BaseModel):
    id: str
    role: Literal["assistant"] = "assistant"
    content: str
    timestamp: str
    scope_label: Optional[str] = None
    verification_mode: Literal[
        "DETERMINISTIC_CALC",
        "SCOPED_AI_WITH_EVIDENCE",
        "UNSUPPORTED_SCOPE",
        "ERROR",
    ] = "SCOPED_AI_WITH_EVIDENCE"
    evidence_refs: List[EvidenceCitation] = Field(default_factory=list)
    audit_ledger: Optional[ChatAuditLedger] = None
    limitations: Optional[str] = None
