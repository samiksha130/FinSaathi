from __future__ import annotations

from fastapi.testclient import TestClient


def test_health_endpoint_returns_ok_and_request_id(api_client: TestClient):
    resp = api_client.get("/api/health")
    assert resp.status_code == 200
    assert "X-Request-ID" in resp.headers
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database"] == "sqlite_ok"
    assert "gemini_model" in body


def test_pdf_validation_rejects_bad_mime_bad_signature_and_oversize(api_client: TestClient):
    # 1. Unsupported MIME type & extension
    resp_mime = api_client.post(
        "/api/statements/analyze",
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert resp_mime.status_code == 400
    assert resp_mime.json()["code"] == "VALIDATION_ERROR"

    # 2. PDF extension but missing %PDF- magic header
    resp_sig = api_client.post(
        "/api/statements/analyze",
        files={"file": ("fake_statement.pdf", b"NOT_A_REAL_PDF_HEADER", "application/pdf")},
    )
    assert resp_sig.status_code == 400
    assert "signature" in resp_sig.json()["message"].lower()

    # 3. Oversized PDF (> 15 MB default)
    oversized = b"%PDF-1.7\n" + (b"0" * (16 * 1024 * 1024))
    resp_big = api_client.post(
        "/api/statements/analyze",
        files={"file": ("huge.pdf", oversized, "application/pdf")},
    )
    assert resp_big.status_code == 400
    assert "exceeds maximum" in resp_big.json()["message"].lower()


def test_cases_list_detail_patch_and_risk_overview(api_client: TestClient):
    # List seeded synthetic cases
    list_resp = api_client.get("/api/cases")
    assert list_resp.status_code == 200
    cases = list_resp.json()
    assert len(cases) >= 3
    first_id = cases[0]["case_id"]

    # Get single case detail
    detail_resp = api_client.get(f"/api/cases/{first_id}")
    assert detail_resp.status_code == 200
    assert detail_resp.json()["case_id"] == first_id

    # Update human review status, reviewer_decision, and analyst note via PATCH
    patch_resp = api_client.patch(
        f"/api/cases/{first_id}",
        json={
            "status": "REVIEWED",
            "reviewer_decision": "CONFIRMED_SCAM_PATTERN",
            "analyst_note": "Verified synthetic demo topology during pytest.",
        },
    )
    assert patch_resp.status_code == 200
    patched = patch_resp.json()
    assert patched["status"] == "REVIEWED"
    assert patched["reviewer_decision"] == "CONFIRMED_SCAM_PATTERN"
    assert "pytest" in patched["analyst_note"]

    # Filter by status
    filtered_resp = api_client.get("/api/cases?status=REVIEWED")
    assert filtered_resp.status_code == 200
    assert any(c["case_id"] == first_id for c in filtered_resp.json())

    # Personal Risk Overview
    overview_resp = api_client.get("/api/risk/overview")
    assert overview_resp.status_code == 200
    overview = overview_resp.json()
    assert "NOT a CIBIL" in overview["prototype_disclaimer"]
    assert overview["paysentry_checks_count"] >= 3
    assert len(overview["indicators"]) >= 3
