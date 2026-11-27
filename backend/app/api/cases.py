from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query

from app.data.db import get_db
from app.schemas.paysentry import (
    CaseReviewUpdateRequest,
    CaseStatus,
    InvestigationCaseResponse,
    PersonalRiskOverviewResponse,
)
from app.services.risk_overview_service import compute_personal_risk_overview

router = APIRouter(tags=["cases", "risk"])


@router.get("/cases", response_model=List[InvestigationCaseResponse])
def list_investigation_cases(
    status: Optional[CaseStatus] = Query(default=None),
) -> List[InvestigationCaseResponse]:
    db = get_db()
    rows = db.list_cases()
    cases = [InvestigationCaseResponse.model_validate(r) for r in rows]
    if status is not None:
        cases = [c for c in cases if c.status == status]
    return cases


@router.get("/cases/{case_id}", response_model=InvestigationCaseResponse)
def get_investigation_case(case_id: str) -> InvestigationCaseResponse:
    db = get_db()
    row = db.get_case(case_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Investigation case '{case_id}' not found.")
    return InvestigationCaseResponse.model_validate(row)


@router.patch("/cases/{case_id}", response_model=InvestigationCaseResponse)
def patch_investigation_case(
    case_id: str,
    payload: CaseReviewUpdateRequest,
) -> InvestigationCaseResponse:
    """Update human analyst review status, disposition, and note. Never triggers automated payment blocks."""
    db = get_db()
    updated = db.update_case_review(
        case_id=case_id,
        status=payload.status,
        analyst_note=payload.analyst_note,
        reviewer_decision=payload.reviewer_decision,
    )
    if not updated:
        raise HTTPException(status_code=404, detail=f"Investigation case '{case_id}' not found.")
    return InvestigationCaseResponse.model_validate(updated)


@router.get("/risk/overview", response_model=PersonalRiskOverviewResponse)
def get_personal_risk_overview() -> PersonalRiskOverviewResponse:
    db = get_db()
    return compute_personal_risk_overview(db)
