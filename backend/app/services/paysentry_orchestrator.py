from __future__ import annotations

import json
import logging
import uuid
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, ValidationError

from app.config import Settings, get_settings
from app.data.db import Database, utc_now_iso
from app.schemas.paysentry import (
    BeneficiaryNetworkFeatures,
    CaseStatus,
    EvidenceVsInference,
    InvestigationCaseResponse,
    OrchestratorTraceStep,
    PaySentryAnalysisResponse,
    PaySentryInputSummary,
    RiskAssessment,
    ScamContext,
)
from app.services.beneficiary_graph import (
    compute_beneficiary_network_features,
    lookup_demo_beneficiary,
)
from app.services.gemini_client import (
    GeminiClientService,
    GeminiServiceError,
    GeminiTimeoutError,
)
from app.services.privacy import mask_sensitive_identifiers
from app.services.reconciliation import parse_decimal
from app.services.risk_engine import calculate_risk_index

logger = logging.getLogger("finsaathi.paysentry")

ALLOWED_IMAGE_MIMES = {"image/png", "image/jpeg", "image/webp"}


class ImageValidationError(ValueError):
    """Raised when an uploaded PaySentry screenshot fails MIME or size validation."""


def validate_screenshot_upload(
    *,
    content_type: Optional[str],
    file_bytes: bytes,
    settings: Optional[Settings] = None,
) -> str:
    cfg = settings or get_settings()
    mime = (content_type or "").split(";")[0].strip().lower()
    if mime not in ALLOWED_IMAGE_MIMES:
        raise ImageValidationError(
            f"Unsupported screenshot format '{mime}'. Allowed: PNG, JPEG, WEBP."
        )
    max_bytes = cfg.max_image_size_mb * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise ImageValidationError(
            f"Screenshot exceeds maximum allowed size of {cfg.max_image_size_mb} MB."
        )
    if not file_bytes:
        raise ImageValidationError("Uploaded screenshot is empty.")
    return mime


# --- Pydantic validators for Gemini tool-call arguments ---
class LookupBeneficiaryArgs(BaseModel):
    recipient_ref: str = Field(min_length=1, max_length=200)


class NetworkFeaturesArgs(BaseModel):
    recipient_ref: str = Field(min_length=1, max_length=200)
    window_hours: int = Field(default=48, ge=1, le=720)


class CalculateRiskArgs(BaseModel):
    amount_inr: str = Field(min_length=1, max_length=40)
    first_time_payee: bool = True
    stated_purpose: str = ""
    contact_channel: str = "SMS"
    recipient_ref: str = Field(min_length=1, max_length=200)


class CreateCaseArgs(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    initial_status: CaseStatus = "NEEDS_REVIEW"
    summary: str = Field(default="", max_length=1000)


PAYSENTRY_TOOLS_SCHEMA: List[Dict[str, Any]] = [
    {
        "name": "lookup_demo_beneficiary",
        "description": "Look up a recipient handle in FinSaathi's local synthetic SQLite demo beneficiary registry.",
        "parameters": {
            "type": "object",
            "properties": {
                "recipient_ref": {"type": "string", "description": "UPI VPA, phone, or demo handle."}
            },
            "required": ["recipient_ref"],
        },
    },
    {
        "name": "get_demo_network_features",
        "description": "Compute synthetic NetworkX beneficiary graph features (fan-in, pass-through ratio, velocity, shortest path to flagged demo node).",
        "parameters": {
            "type": "object",
            "properties": {
                "recipient_ref": {"type": "string"},
                "window_hours": {"type": "integer", "description": "Lookback window in hours (default 48)."},
            },
            "required": ["recipient_ref"],
        },
    },
    {
        "name": "calculate_risk_index",
        "description": "Run FinSaathi's deterministic Python prototype heuristic risk index (0-100) using validated scam context and synthetic graph features.",
        "parameters": {
            "type": "object",
            "properties": {
                "amount_inr": {"type": "string"},
                "first_time_payee": {"type": "boolean"},
                "stated_purpose": {"type": "string"},
                "contact_channel": {"type": "string"},
                "recipient_ref": {"type": "string"},
            },
            "required": ["amount_inr", "recipient_ref"],
        },
    },
    {
        "name": "create_investigation_case",
        "description": "Create a human-review investigation case in the local SQLite Banking Investigation Workbench. Never blocks or reverses payments.",
        "parameters": {
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "initial_status": {"type": "string", "enum": ["NEW", "NEEDS_REVIEW"]},
                "summary": {"type": "string"},
            },
            "required": ["title"],
        },
    },
]

SCAM_CONTEXT_SYSTEM_PROMPT = """
You are FinSaathi's Scam Context Analyst for pre-payment safety checks in India.
Inspect the submitted payment context, message text, and optional screenshot to populate the ScamContext JSON schema.

RULES:
1. Extract ONLY signals grounded in the submitted text/image. Never fabricate quotes or claim live bank verification.
2. Flag OTP_or_PIN_request=true if the message asks for an OTP, UPI PIN, CVV, or scanning a QR/entering PIN to "receive" money.
3. Flag remote_access_request=true if it asks to install AnyDesk, TeamViewer, QuickSupport, RustDesk, or screen-sharing APKs.
4. Copy short verbatim snippets into `evidence_quotes` (empty list if none).
5. If inputs are brief, contradictory, or ambiguous, set confidence="LOW" and list gaps in `unknowns`.
""".strip()

ORCHESTRATOR_SYSTEM_PROMPT = """
You are FinSaathi's PaySentry Case Copilot orchestrating four validated Python tools:
1. lookup_demo_beneficiary
2. get_demo_network_features
3. calculate_risk_index
4. create_investigation_case

RULES:
- Call the tools in sequence to gather validated synthetic network facts and deterministic heuristic risk scores before writing your final explanation.
- Clearly distinguish OBSERVED EVIDENCE (message quotes, submitted fields, synthetic graph IDs) from MODEL INFERENCES.
- Explicitly note that beneficiary network features come from a synthetic demo graph, NOT live bank/NPCI data.
- Never claim to block, freeze, approve, or reverse a payment. Give calm, actionable pre-payment guidance for human verification.
- Keep your final explanation concise (3-5 sentences) and strictly grounded in tool outputs.
""".strip()


class PaySentryOrchestrator:
    """Single clean orchestrator coordinating PaySentry's 4 logical roles:
    1. Scam Context Analyst (Gemini multimodal structured output)
    2. Beneficiary Investigator (Python NetworkX/SQLite tool)
    3. Risk Analyst (Deterministic Python heuristic risk engine tool)
    4. Case Copilot (Gemini native function calling + validated narrative)
    """

    def __init__(self, db: Database, gemini: GeminiClientService) -> None:
        self.db = db
        self.gemini = gemini

    def _build_deterministic_fallback_narrative(
        self,
        scam_context: ScamContext,
        network_features: BeneficiaryNetworkFeatures,
        risk: RiskAssessment,
        recipient_ref: str,
        amount_inr: str,
        fallback_reason: Optional[str] = None,
    ) -> str:
        parts = [
            f"Pre-payment assessment for INR {amount_inr} to '{recipient_ref}' returned a prototype heuristic Risk Index of "
            f"{risk.risk_index}/100 ({risk.tier})."
        ]
        if scam_context.suspected_scam_category:
            parts.append(f"Extracted message context aligns with: {scam_context.suspected_scam_category}.")
        if network_features.found_in_synthetic_graph:
            parts.append(
                f"In FinSaathi's synthetic demo graph, this handle shows {network_features.distinct_incoming_counterparties} "
                f"incoming counterparties and a {int(round(network_features.pass_through_ratio * 100))}% pass-through ratio."
            )
        else:
            parts.append(
                "This recipient is not in FinSaathi's synthetic demo graph; absence from demo records does not verify safety."
            )
        if fallback_reason:
            parts.append(f"Note: {fallback_reason}")
        parts.append(
            "FinSaathi provides decision support only and does not block, approve, or execute payments—verify via official channels before paying."
        )
        return " ".join(parts)

    def _build_evidence_vs_inference(
        self,
        input_summary: PaySentryInputSummary,
        scam_context: ScamContext,
        network_features: BeneficiaryNetworkFeatures,
        risk: RiskAssessment,
    ) -> EvidenceVsInference:
        observed: List[str] = [
            f"Submitted transfer context: INR {input_summary.amount} to '{input_summary.recipient_ref}' "
            f"(first-time payee: {'Yes' if input_summary.first_time_payee else 'No'}, channel: {input_summary.contact_channel})."
        ]
        for q in scam_context.evidence_quotes[:4]:
            observed.append(f'Message excerpt: "{q}"')
        if network_features.found_in_synthetic_graph:
            observed.append(
                f"Synthetic demo graph ({network_features.window_hours}h window): "
                f"{network_features.distinct_incoming_counterparties} incoming counterparties, "
                f"inflow INR {network_features.total_inflow_inr}, outflow INR {network_features.total_outflow_inr}, "
                f"evidence tx IDs: {', '.join(network_features.evidence_tx_ids[:4]) or 'none'}."
            )
        else:
            observed.append(
                f"Synthetic demo graph lookup: '{input_summary.recipient_ref}' not present in demo seed dataset."
            )

        inferences: List[str] = [
            f"Prototype heuristic risk index {risk.risk_index}/100 ({risk.tier}) based on reason codes: "
            f"{', '.join(risk.reason_codes) if risk.reason_codes else 'NONE'}."
        ]
        if scam_context.suspected_scam_category:
            inferences.append(
                f"Model-inferred pattern ({scam_context.confidence} confidence): {scam_context.suspected_scam_category}."
            )
        if scam_context.impersonation_claim:
            inferences.append(f"Possible impersonation claim inferred: {scam_context.impersonation_claim}.")
        if scam_context.unknowns:
            inferences.append(f"Unverified unknowns noted: {'; '.join(scam_context.unknowns[:3])}.")

        return EvidenceVsInference(observed_evidence=observed, model_inferences=inferences)

    def analyze(
        self,
        *,
        amount: str,
        currency: str,
        recipient_ref: str,
        first_time_payee: bool,
        stated_purpose: str,
        contact_channel: str,
        message_text: str,
        user_context: str = "",
        screenshot_bytes: Optional[bytes] = None,
        screenshot_mime: Optional[str] = None,
    ) -> PaySentryAnalysisResponse:
        clean_amount_dec = parse_decimal(amount)
        if clean_amount_dec is None or clean_amount_dec <= 0:
            raise ValueError("Payment amount must be a positive numeric value in INR.")
        amount_str = f"{clean_amount_dec:.2f}"
        clean_recipient = (recipient_ref or "").strip()
        if not clean_recipient:
            raise ValueError("Recipient reference (UPI ID, phone, or handle) is required.")

        masked_message = mask_sensitive_identifiers((message_text or "").strip()) or ""
        masked_user_context = mask_sensitive_identifiers((user_context or "").strip()) or ""

        input_summary = PaySentryInputSummary(
            amount=amount_str,
            currency=(currency or "INR").upper(),
            recipient_ref=clean_recipient,
            first_time_payee=bool(first_time_payee),
            stated_purpose=(stated_purpose or "").strip(),
            contact_channel=(contact_channel or "SMS").strip(),
            message_text=masked_message,
            user_context=masked_user_context,
        )

        trace: List[OrchestratorTraceStep] = []

        # Role 1: Scam Context Analyst (Gemini multimodal structured output; screenshot stays ephemeral in RAM)
        scam_prompt = (
            f"Payment context:\n"
            f"- Amount: {input_summary.currency} {input_summary.amount}\n"
            f"- Recipient Ref: {input_summary.recipient_ref}\n"
            f"- First-time payee: {input_summary.first_time_payee}\n"
            f"- Stated purpose: {input_summary.stated_purpose or 'Not provided'}\n"
            f"- User additional context / reason given: {input_summary.user_context or 'None provided'}\n"
            f"- Contact channel: {input_summary.contact_channel}\n"
            f"- Submitted message text:\n{input_summary.message_text or '(No text provided; inspect screenshot if attached.)'}\n"
        )
        scam_context: ScamContext = self.gemini.generate_structured(
            prompt=scam_prompt,
            response_schema=ScamContext,
            system_instruction=SCAM_CONTEXT_SYSTEM_PROMPT,
            attachment_bytes=screenshot_bytes,
            attachment_mime=screenshot_mime,
        )
        # Mask any accidental sensitive numbers in extracted evidence quotes before persistence
        scam_context.evidence_quotes = [
            mask_sensitive_identifiers(q) or q for q in scam_context.evidence_quotes
        ]
        trace.append(
            OrchestratorTraceStep(
                role="Scam Context Analyst",
                tool="gemini_structured_extraction",
                status="WARNING" if scam_context.confidence == "LOW" else "OK",
                summary=(
                    f"Extracted ScamContext (confidence={scam_context.confidence}, "
                    f"category={scam_context.suspected_scam_category or 'None'})."
                ),
            )
        )

        # Shared state populated by validated Python tool calls
        state: Dict[str, Any] = {
            "beneficiary_lookup": None,
            "network_features": None,
            "risk_assessment": None,
            "created_case": None,
        }

        def execute_tool(tool_name: str, raw_args: Dict[str, Any]) -> Dict[str, Any]:
            try:
                if tool_name == "lookup_demo_beneficiary":
                    parsed = LookupBeneficiaryArgs.model_validate(raw_args)
                    res = lookup_demo_beneficiary(self.db, parsed.recipient_ref)
                    state["beneficiary_lookup"] = res
                    trace.append(
                        OrchestratorTraceStep(
                            role="Beneficiary Investigator",
                            tool=tool_name,
                            status="OK" if res.get("found") else "WARNING",
                            summary=f"Synthetic lookup for {parsed.recipient_ref}: found={res.get('found')}.",
                        )
                    )
                    return res

                if tool_name == "get_demo_network_features":
                    parsed = NetworkFeaturesArgs.model_validate(raw_args)
                    net = compute_beneficiary_network_features(
                        self.db, parsed.recipient_ref, window_hours=parsed.window_hours
                    )
                    state["network_features"] = net
                    trace.append(
                        OrchestratorTraceStep(
                            role="Beneficiary Investigator",
                            tool=tool_name,
                            status="OK" if net.found_in_synthetic_graph else "WARNING",
                            summary=(
                                f"Computed NetworkX features (found={net.found_in_synthetic_graph}, "
                                f"in_counterparties={net.distinct_incoming_counterparties}, "
                                f"pass_through={net.pass_through_ratio})."
                            ),
                        )
                    )
                    return {
                        "found_in_synthetic_graph": net.found_in_synthetic_graph,
                        "distinct_incoming_counterparties": net.distinct_incoming_counterparties,
                        "distinct_outgoing_counterparties": net.distinct_outgoing_counterparties,
                        "transaction_velocity_per_24h": net.transaction_velocity_per_24h,
                        "total_inflow_inr": net.total_inflow_inr,
                        "total_outflow_inr": net.total_outflow_inr,
                        "pass_through_ratio": net.pass_through_ratio,
                        "shortest_path_to_flagged_node": net.shortest_path_to_flagged_node,
                        "evidence_tx_ids": net.evidence_tx_ids[:6],
                        "synthetic_notice": net.synthetic_notice,
                    }

                if tool_name == "calculate_risk_index":
                    parsed = CalculateRiskArgs.model_validate(raw_args)
                    net_for_risk = state["network_features"] or compute_beneficiary_network_features(
                        self.db, clean_recipient, window_hours=48
                    )
                    state["network_features"] = net_for_risk
                    risk = calculate_risk_index(
                        scam_context=scam_context,
                        network_features=net_for_risk,
                        amount_inr=amount_str,
                        first_time_payee=input_summary.first_time_payee,
                        stated_purpose=input_summary.stated_purpose,
                        contact_channel=input_summary.contact_channel,
                        recipient_ref=clean_recipient,
                    )
                    state["risk_assessment"] = risk
                    trace.append(
                        OrchestratorTraceStep(
                            role="Risk Analyst",
                            tool=tool_name,
                            status="OK",
                            summary=f"Deterministic heuristic risk index={risk.risk_index}/100 ({risk.tier}).",
                        )
                    )
                    return {
                        "risk_index": risk.risk_index,
                        "tier": risk.tier,
                        "reason_codes": risk.reason_codes,
                        "evidence_ids": risk.evidence_ids,
                        "limitations": risk.limitations,
                    }

                if tool_name == "create_investigation_case":
                    parsed = CreateCaseArgs.model_validate(raw_args)
                    state["case_proposal"] = parsed.model_dump()
                    trace.append(
                        OrchestratorTraceStep(
                            role="Case Copilot",
                            tool=tool_name,
                            status="OK",
                            summary=f"Prepared workbench review case proposal '{parsed.title}' ({parsed.initial_status}).",
                        )
                    )
                    return {
                        "accepted": True,
                        "status": parsed.initial_status,
                        "note": "Case queued for human analyst review (no payment action taken).",
                    }

                trace.append(
                    OrchestratorTraceStep(
                        role="Orchestrator Guard",
                        tool=tool_name,
                        status="WARNING",
                        summary=f"Rejected unknown tool call '{tool_name}'.",
                    )
                )
                return {"error": f"Unknown tool '{tool_name}'."}

            except ValidationError as exc:
                trace.append(
                    OrchestratorTraceStep(
                        role="Orchestrator Guard",
                        tool=tool_name,
                        status="WARNING",
                        summary=f"Invalid arguments passed to '{tool_name}'; validation rejected.",
                    )
                )
                return {"error": f"Invalid tool arguments: {exc.errors()}"}
            except Exception as exc:
                logger.exception("Tool execution failed for %s", tool_name)
                trace.append(
                    OrchestratorTraceStep(
                        role="Orchestrator Guard",
                        tool=tool_name,
                        status="FALLBACK",
                        summary=f"Tool '{tool_name}' raised an error; deterministic fallback will ensure completion.",
                    )
                )
                return {"error": f"Tool execution error: {str(exc)}"}

        # Role 2-4: Native Gemini function-calling orchestration with deterministic guardrails
        orchestrator_prompt = (
            "Run the PaySentry investigation workflow for this pre-payment check using the declared tools, "
            "then provide a concise, evidence-grounded explanation.\n\n"
            f"Input Summary: {json.dumps(input_summary.model_dump())}\n"
            f"Validated ScamContext: {json.dumps(scam_context.model_dump())}\n"
        )

        copilot_explanation = ""
        fallback_note: Optional[str] = None
        try:
            copilot_explanation = self.gemini.run_function_calling_loop(
                prompt=orchestrator_prompt,
                system_instruction=ORCHESTRATOR_SYSTEM_PROMPT,
                tool_declarations=PAYSENTRY_TOOLS_SCHEMA,
                tool_executor=execute_tool,
            )
            trace.append(
                OrchestratorTraceStep(
                    role="Case Copilot",
                    tool="gemini_native_function_calling",
                    status="OK",
                    summary="Generated evidence-grounded explanation from validated tool outputs.",
                )
            )
        except (GeminiTimeoutError, GeminiServiceError) as exc:
            logger.warning("Gemini function-calling loop failed; completing deterministically: %s", exc)
            fallback_note = f"Copilot narrative fell back to deterministic summary because Gemini tool-loop did not finish ({exc})."
            trace.append(
                OrchestratorTraceStep(
                    role="Case Copilot",
                    tool="deterministic_fallback",
                    status="FALLBACK",
                    summary=fallback_note,
                )
            )

        # Ensure deterministic Python tools always ran even if the model skipped one or timed out
        network_features: BeneficiaryNetworkFeatures = state["network_features"]
        if network_features is None:
            network_features = compute_beneficiary_network_features(
                self.db, clean_recipient, window_hours=48
            )
            trace.append(
                OrchestratorTraceStep(
                    role="Beneficiary Investigator",
                    tool="get_demo_network_features",
                    status="FALLBACK",
                    summary="Ran deterministic NetworkX lookup directly to guarantee complete evidence.",
                )
            )

        risk_assessment: RiskAssessment = state["risk_assessment"]
        if risk_assessment is None:
            risk_assessment = calculate_risk_index(
                scam_context=scam_context,
                network_features=network_features,
                amount_inr=amount_str,
                first_time_payee=input_summary.first_time_payee,
                stated_purpose=input_summary.stated_purpose,
                contact_channel=input_summary.contact_channel,
                recipient_ref=clean_recipient,
            )
            trace.append(
                OrchestratorTraceStep(
                    role="Risk Analyst",
                    tool="calculate_risk_index",
                    status="FALLBACK",
                    summary=f"Ran deterministic risk engine directly ({risk_assessment.risk_index}/100 {risk_assessment.tier}).",
                )
            )

        if not copilot_explanation:
            copilot_explanation = self._build_deterministic_fallback_narrative(
                scam_context=scam_context,
                network_features=network_features,
                risk=risk_assessment,
                recipient_ref=clean_recipient,
                amount_inr=amount_str,
                fallback_reason=fallback_note,
            )

        # Persist investigation case to SQLite
        now_iso = utc_now_iso()
        analysis_id = f"PS-{uuid.uuid4().hex[:8].upper()}"
        case_id = f"CASE-{uuid.uuid4().hex[:6].upper()}"
        case_proposal = state.get("case_proposal") or {}
        case_status: CaseStatus = (
            "NEEDS_REVIEW"
            if risk_assessment.tier in ("HIGH", "CRITICAL") or scam_context.confidence == "LOW"
            else case_proposal.get("initial_status", "NEW")
        )
        scam_category = (
            scam_context.suspected_scam_category
            or ("Low-Signal Pre-Payment Check" if risk_assessment.tier == "LOW" else "Suspicious Payment Context")
        )
        case_title = case_proposal.get("title") or f"{scam_category}: {clean_recipient}"

        case_record = InvestigationCaseResponse(
            case_id=case_id,
            title=case_title,
            created_at=now_iso,
            updated_at=now_iso,
            status=case_status,
            analyst_note="",
            assigned_analyst="Human Review Queue (Demo)",
            recipient_ref=clean_recipient,
            amount_inr=amount_str,
            risk_index=risk_assessment.risk_index,
            tier=risk_assessment.tier,
            scam_category=scam_category,
            scam_context=scam_context,
            network_features=network_features,
            risk_assessment=risk_assessment,
            copilot_explanation=copilot_explanation,
            evidence_ids=risk_assessment.evidence_ids,
            is_synthetic_demo=network_features.found_in_synthetic_graph,
        )
        self.db.save_case(case_record.model_dump())

        evidence_vs_inference = self._build_evidence_vs_inference(
            input_summary=input_summary,
            scam_context=scam_context,
            network_features=network_features,
            risk=risk_assessment,
        )

        return PaySentryAnalysisResponse(
            analysis_id=analysis_id,
            case_id=case_id,
            created_at=now_iso,
            input_summary=input_summary,
            scam_context=scam_context,
            network_features=network_features,
            risk_assessment=risk_assessment,
            copilot_explanation=copilot_explanation,
            evidence_vs_inference=evidence_vs_inference,
            orchestrator_trace=trace,
            case_status=case_status,
        )
