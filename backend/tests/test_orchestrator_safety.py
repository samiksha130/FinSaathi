from __future__ import annotations

from typing import Any, Callable, Dict, Sequence, Type

from pydantic import BaseModel

from app.data.db import Database
from app.schemas.chat import ChatRequest
from app.schemas.paysentry import ScamContext
from app.services.chat_service import answer_scoped_chat
from app.services.gemini_client import GeminiClientService, GeminiTimeoutError
from app.services.paysentry_orchestrator import PaySentryOrchestrator


class StubGeminiWithInvalidToolArgs(GeminiClientService):
    """Test double simulating malformed tool calls and unknown tools from the LLM."""

    def generate_structured(
        self,
        *,
        prompt: str,
        response_schema: Type[BaseModel],
        system_instruction: str,
        attachment_bytes=None,
        attachment_mime=None,
    ):
        return ScamContext(
            suspected_scam_category="Ambiguous Payment Request",
            urgency_language=True,
            confidence="LOW",
            unknowns=["Screenshot cropped; sender identity unverified"],
        )

    def run_function_calling_loop(
        self,
        *,
        prompt: str,
        system_instruction: str,
        tool_declarations: Sequence[Dict[str, Any]],
        tool_executor: Callable[[str, Dict[str, Any]], Dict[str, Any]],
        max_rounds: int = 5,
    ) -> str:
        # 1. Invalid args to lookup_demo_beneficiary (empty recipient_ref)
        bad_lookup = tool_executor("lookup_demo_beneficiary", {"recipient_ref": ""})
        assert "error" in bad_lookup

        # 2. Unknown hallucinated tool name
        bad_tool = tool_executor("freeze_bank_account", {"account": "123"})
        assert "error" in bad_tool

        # 3. Valid unknown beneficiary lookup
        unknown_net = tool_executor(
            "get_demo_network_features",
            {"recipient_ref": "unknown-vendor@demoybl", "window_hours": 48},
        )
        assert unknown_net["found_in_synthetic_graph"] is False

        return "Verified with guarded tool outputs; beneficiary not in synthetic demo graph."


class StubGeminiTimeoutOnLoop(GeminiClientService):
    """Test double simulating Gemini timeout during the function-calling narration phase."""

    def generate_structured(
        self,
        *,
        prompt: str,
        response_schema: Type[BaseModel],
        system_instruction: str,
        attachment_bytes=None,
        attachment_mime=None,
    ):
        return ScamContext(
            suspected_scam_category="Remote Access Support Scam",
            remote_access_request=True,
            urgency_language=True,
            evidence_quotes=["Install QuickSupport app to verify payment"],
            confidence="HIGH",
        )

    def run_function_calling_loop(self, **kwargs) -> str:
        raise GeminiTimeoutError("Simulated Gemini timeout")


def test_orchestrator_rejects_invalid_tool_args_and_handles_low_confidence(isolated_db: Database):
    orchestrator = PaySentryOrchestrator(db=isolated_db, gemini=StubGeminiWithInvalidToolArgs())
    result = orchestrator.analyze(
        amount="9500",
        currency="INR",
        recipient_ref="unknown-vendor@demoybl",
        first_time_payee=True,
        stated_purpose="Courier re-delivery fee",
        contact_channel="SMS",
        message_text="Pay quickly to schedule delivery.",
    )
    assert result.scam_context.confidence == "LOW"
    assert result.network_features.found_in_synthetic_graph is False
    assert result.case_status == "NEEDS_REVIEW"
    assert any(step.status == "WARNING" for step in result.orchestrator_trace)
    assert any("LOW confidence" in lim for lim in result.risk_assessment.limitations)
    # Persisted to SQLite workbench
    saved = isolated_db.get_case(result.case_id)
    assert saved is not None


def test_orchestrator_recovers_deterministically_on_tool_loop_timeout(isolated_db: Database):
    orchestrator = PaySentryOrchestrator(db=isolated_db, gemini=StubGeminiTimeoutOnLoop())
    result = orchestrator.analyze(
        amount="25000",
        currency="INR",
        recipient_ref="demo-power-helpdesk92@demoaxis",
        first_time_payee=True,
        stated_purpose="Electricity bill update",
        contact_channel="SMS",
        message_text="Install QuickSupport and pay Rs 25000 now.",
    )
    assert result.risk_assessment.tier in ("HIGH", "CRITICAL")
    assert result.network_features.found_in_synthetic_graph is True
    assert any(step.status == "FALLBACK" for step in result.orchestrator_trace)
    assert "decision support only" in result.copilot_explanation.lower()


def test_chat_declines_unsupported_scope_without_calling_gemini(isolated_db: Database):
    gemini = GeminiClientService()  # intentionally unconfigured—must NOT be called

    # 1. Payment blocking request
    resp_block = answer_scoped_chat(
        db=isolated_db,
        gemini=gemini,
        request=ChatRequest(question="Please block my UPI payment and freeze the recipient account now"),
    )
    assert resp_block.verification_mode == "UNSUPPORTED_SCOPE"
    assert "1930" in resp_block.content

    # 2. CIBIL credit score request
    resp_cibil = answer_scoped_chat(
        db=isolated_db,
        gemini=gemini,
        request=ChatRequest(question="Calculate my CIBIL credit score for next month"),
    )
    assert resp_cibil.verification_mode == "UNSUPPORTED_SCOPE"

    # 3. Stock tip request
    resp_stock = answer_scoped_chat(
        db=isolated_db,
        gemini=gemini,
        request=ChatRequest(question="Which Nifty stock should I buy tomorrow?"),
    )
    assert resp_stock.verification_mode == "UNSUPPORTED_SCOPE"

    # 4. In-domain question but missing both statement_id and case_id
    resp_no_ctx = answer_scoped_chat(
        db=isolated_db,
        gemini=gemini,
        request=ChatRequest(question="Why was I charged GST on my credit card?"),
    )
    assert resp_no_ctx.verification_mode == "UNSUPPORTED_SCOPE"


def test_contradictory_evidence_and_sensitive_identifier_masking(isolated_db: Database):
    """Verify contradictory claims (refund + UPI PIN request) elevate risk and card/PAN numbers are masked."""
    from app.services.privacy import mask_sensitive_identifiers

    assert mask_sensitive_identifiers("Card 4532 1234 5678 4892 PAN ABCDE1234F") == (
        "Card XXXX-XXXX-XXXX-4892 PAN XXXXX****X"
    )

    class StubContradictoryGemini(GeminiClientService):
        def generate_structured(self, **kwargs):
            return ScamContext(
                suspected_scam_category="Contradictory Refund & PIN Entry Request",
                urgency_language=True,
                impersonation_claim="Official Bank Refund Desk",
                OTP_or_PIN_request=True,
                suspicious_link_or_QR=True,
                evidence_quotes=[
                    "Scan QR and enter UPI PIN to receive refund on card 4532 1234 5678 4892"
                ],
                confidence="MEDIUM",
                unknowns=["Sender claims refund credit yet requests outbound PIN authorization"],
            )

        def run_function_calling_loop(self, **kwargs) -> str:
            return "Contradictory signals detected: receiving a refund never requires entering a UPI PIN."

    orchestrator = PaySentryOrchestrator(db=isolated_db, gemini=StubContradictoryGemini())
    result = orchestrator.analyze(
        amount="18000",
        currency="INR",
        recipient_ref="demo-clearing-qr99@demoicici",
        first_time_payee=True,
        stated_purpose="Official refund verification",
        contact_channel="WhatsApp",
        message_text="Scan QR and enter UPI PIN to receive refund for card 4532 1234 5678 4892 PAN ABCDE1234F",
        user_context="Caller claimed I must enter PIN to receive money back",
    )

    # Verify Playbook Page 5 exact 40/30/20/10 max score distribution
    max_by_key = {c.key: c.max_score for c in result.risk_assessment.contributions}
    assert max_by_key == {
        "social_engineering": 40,
        "beneficiary_network": 30,
        "transaction_behaviour": 20,
        "context_inconsistency": 10,
    }
    assert "CTX_PIN_REQUESTED_TO_RECEIVE_FUNDS" in result.risk_assessment.reason_codes
    assert "4532 1234 5678 4892" not in result.input_summary.message_text
    assert "ABCDE1234F" not in result.input_summary.message_text
    assert "XXXX-XXXX-XXXX-4892" in result.input_summary.message_text


def test_tool_failure_inside_orchestrator_recovers_safely(isolated_db: Database, monkeypatch):
    """Verify an unexpected exception inside a tool call is caught and recovered gracefully."""
    call_counter = {"n": 0}
    from app.services import paysentry_orchestrator as orch_mod

    original_lookup = orch_mod.lookup_demo_beneficiary

    def flaky_lookup(db, recipient_ref):
        call_counter["n"] += 1
        if call_counter["n"] == 1:
            raise RuntimeError("Simulated transient SQLite read error")
        return original_lookup(db, recipient_ref)

    monkeypatch.setattr(orch_mod, "lookup_demo_beneficiary", flaky_lookup)

    class StubCallingFlakyTool(GeminiClientService):
        def generate_structured(self, **kwargs):
            return ScamContext(urgency_language=True, confidence="MEDIUM")

        def run_function_calling_loop(self, *, tool_executor, **kwargs) -> str:
            res = tool_executor("lookup_demo_beneficiary", {"recipient_ref": "demo-kyc-verify77@demoybl"})
            assert "error" in res
            return "Recovered after transient lookup error."

    orchestrator = PaySentryOrchestrator(db=isolated_db, gemini=StubCallingFlakyTool())
    result = orchestrator.analyze(
        amount="12500",
        currency="INR",
        recipient_ref="demo-kyc-verify77@demoybl",
        first_time_payee=True,
        stated_purpose="KYC verification",
        contact_channel="SMS",
        message_text="Urgent KYC update needed.",
    )
    assert any(step.status == "FALLBACK" for step in result.orchestrator_trace)
    assert result.risk_assessment.risk_index >= 0

