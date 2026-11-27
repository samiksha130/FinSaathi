from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from typing import List

from app.schemas.paysentry import (
    BeneficiaryNetworkFeatures,
    RiskAssessment,
    RiskContribution,
    RiskTier,
    ScamContext,
)
from app.services.reconciliation import parse_decimal


@dataclass(frozen=True)
class RiskWeightsConfig:
    """Configurable weights for the prototype heuristic PaySentry Risk Index (0-100).

    Aligned with FinSaathi Product Playbook (Page 5):
    - Social engineering context: max 40
    - Beneficiary network: max 30
    - Transaction behaviour: max 20
    - Context consistency: max 10
    """

    max_social_engineering: int = 40
    max_beneficiary_network: int = 30
    max_transaction_behaviour: int = 20
    max_context_inconsistency: int = 10

    # Thresholds (INR)
    high_value_inr: Decimal = Decimal("15000.00")
    very_high_value_inr: Decimal = Decimal("50000.00")
    moderate_value_inr: Decimal = Decimal("5000.00")


DEFAULT_WEIGHTS = RiskWeightsConfig()

INSTITUTIONAL_PURPOSE_KEYWORDS = (
    "electricity",
    "power",
    "bill",
    "utility",
    "bescom",
    "mahavitaran",
    "kyc",
    "pan",
    "bank",
    "rbi",
    "customs",
    "police",
    "tax",
    "refund",
    "salary",
    "hr",
    "task",
)

UNOFFICIAL_CHANNELS = {"SMS", "WHATSAPP", "TELEGRAM", "OLX / QUIKR", "OLX", "VOICE CALL"}


def _tier_for_score(score: int) -> RiskTier:
    if score >= 75:
        return "CRITICAL"
    if score >= 50:
        return "HIGH"
    if score >= 25:
        return "MODERATE"
    return "LOW"


def calculate_risk_index(
    scam_context: ScamContext,
    network_features: BeneficiaryNetworkFeatures,
    amount_inr: str,
    first_time_payee: bool,
    stated_purpose: str,
    contact_channel: str,
    recipient_ref: str,
    weights: RiskWeightsConfig = DEFAULT_WEIGHTS,
) -> RiskAssessment:
    """Deterministic prototype heuristic risk index (0-100).

    Explicitly NOT a calibrated fraud probability, NOT a bank authorization decision,
    and NOT a credit score.
    """
    amount_dec = parse_decimal(amount_inr) or Decimal("0.00")
    reason_codes: List[str] = []
    evidence_ids: List[str] = []
    limitations: List[str] = [
        "Prototype heuristic index (0-100) using configurable additive rules—not a statistically calibrated fraud probability.",
        "FinSaathi provides pre-payment decision support only and never initiates, blocks, approves, or reverses bank transfers.",
    ]

    # --- 1. Social Engineering Contribution (max 35) ---
    se_score = 0
    se_reasons: List[str] = []
    if scam_context.OTP_or_PIN_request:
        se_score += 15
        se_reasons.append("SE_OTP_OR_PIN_REQUEST")
    if scam_context.remote_access_request:
        se_score += 15
        se_reasons.append("SE_REMOTE_ACCESS_REQUEST")
    if scam_context.threat_or_coercion:
        se_score += 10
        se_reasons.append("SE_THREAT_OR_COERCION")
    if scam_context.urgency_language:
        se_score += 8
        se_reasons.append("SE_URGENCY_PRESSURE")
    if scam_context.impersonation_claim:
        se_score += 8
        se_reasons.append("SE_IMPERSONATION_CLAIM")
    if scam_context.secrecy_request:
        se_score += 7
        se_reasons.append("SE_SECRECY_INSTRUCTION")
    if scam_context.suspicious_link_or_QR:
        se_score += 7
        se_reasons.append("SE_SUSPICIOUS_LINK_OR_QR")

    se_score = min(se_score, weights.max_social_engineering)
    reason_codes.extend(se_reasons)

    for idx, _quote in enumerate(scam_context.evidence_quotes[:5], start=1):
        evidence_ids.append(f"MSG-QUOTE-{idx}")

    if se_reasons:
        se_explanation = (
            f"Detected {len(se_reasons)} social-engineering indicator(s) from message/screenshot context "
            f"({', '.join(se_reasons)})."
        )
    else:
        se_explanation = "No explicit coercion, OTP/PIN, remote-access, or urgency manipulation signals extracted."

    # --- 2. Beneficiary Network Contribution (max 30, Synthetic Demo Graph) ---
    net_score = 0
    net_reasons: List[str] = []
    if network_features.found_in_synthetic_graph:
        if network_features.distinct_incoming_counterparties >= 5:
            net_score += 10
            net_reasons.append("NET_SYNTHETIC_HIGH_FAN_IN")
        elif network_features.distinct_incoming_counterparties >= 3 and network_features.pass_through_ratio >= 0.70:
            net_score += 5
            net_reasons.append("NET_SYNTHETIC_ELEVATED_FAN_IN")

        if network_features.pass_through_ratio >= 0.80:
            net_score += 10
            net_reasons.append("NET_SYNTHETIC_RAPID_PASS_THROUGH")
        elif network_features.pass_through_ratio >= 0.55:
            net_score += 5
            net_reasons.append("NET_SYNTHETIC_MODERATE_PASS_THROUGH")

        if network_features.shortest_path_to_flagged_node is not None:
            if network_features.shortest_path_to_flagged_node <= 1:
                net_score += 10
                net_reasons.append("NET_SYNTHETIC_DIRECT_FLAGGED_LINK")
            elif network_features.shortest_path_to_flagged_node == 2:
                net_score += 6
                net_reasons.append("NET_SYNTHETIC_2HOP_FLAGGED_LINK")

        if network_features.transaction_velocity_per_24h >= 5.0:
            net_score += 5
            net_reasons.append("NET_SYNTHETIC_HIGH_VELOCITY")

        if (
            network_features.avg_holding_time_hours is not None
            and network_features.avg_holding_time_hours <= 6.0
            and network_features.pass_through_ratio >= 0.70
        ):
            net_score += 4
            net_reasons.append("NET_SYNTHETIC_SHORT_HOLDING_TIME")

        net_score = min(net_score, weights.max_beneficiary_network)
        reason_codes.extend(net_reasons)
        evidence_ids.extend(network_features.evidence_tx_ids[:6])
        limitations.append(
            "Beneficiary network features are computed strictly over FinSaathi's synthetic demo SQLite/NetworkX graph—not live NPCI or bank ledgers."
        )
        if net_reasons:
            net_explanation = (
                f"Synthetic demo graph shows {network_features.distinct_incoming_counterparties} incoming counterparties, "
                f"{int(round(network_features.pass_through_ratio * 100))}% pass-through ratio, and "
                f"shortest path {network_features.shortest_path_to_flagged_node} to a flagged synthetic node."
            )
        else:
            net_explanation = (
                f"Recipient appears as an ordinary synthetic demo node with {network_features.distinct_incoming_counterparties} "
                f"incoming counterparties, {int(round(network_features.pass_through_ratio * 100))}% pass-through, and no flagged links."
            )
    else:
        limitations.append(
            f"Recipient '{recipient_ref}' was not found in the synthetic demo graph; absence from demo seed data does NOT verify legitimacy."
        )
        net_explanation = (
            "Recipient not present in synthetic demo graph (0 network points added; verify beneficiary independently)."
        )

    # --- 3. Transaction Behaviour Contribution (max 20) ---
    beh_score = 0
    beh_reasons: List[str] = []
    if first_time_payee:
        beh_score += 8
        beh_reasons.append("TX_FIRST_TIME_PAYEE")

    if amount_dec >= weights.very_high_value_inr:
        beh_score += 10
        beh_reasons.append("TX_VERY_HIGH_VALUE_INR")
    elif amount_dec >= weights.high_value_inr:
        beh_score += 7
        beh_reasons.append("TX_HIGH_VALUE_INR")
    elif amount_dec >= weights.moderate_value_inr:
        beh_score += 4
        beh_reasons.append("TX_MODERATE_VALUE_INR")

    if first_time_payee and amount_dec >= weights.high_value_inr:
        beh_score += 5
        beh_reasons.append("TX_FIRST_TIME_HIGH_VALUE_COMBO")

    beh_score = min(beh_score, weights.max_transaction_behaviour)
    reason_codes.extend(beh_reasons)
    beh_explanation = (
        f"Payment of INR {amount_dec:.2f} to a {'first-time' if first_time_payee else 'previously used'} beneficiary "
        f"via {contact_channel or 'unspecified'} contact channel."
    )

    # --- 4. Context Inconsistency Contribution (max 15) ---
    ctx_score = 0
    ctx_reasons: List[str] = []
    lower_purpose = (stated_purpose or "").lower()
    lower_ref = (recipient_ref or "").lower()
    upper_channel = (contact_channel or "").strip().upper()

    is_institutional_claim = any(kw in lower_purpose for kw in INSTITUTIONAL_PURPOSE_KEYWORDS) or bool(
        scam_context.impersonation_claim
    )
    if is_institutional_claim and upper_channel in UNOFFICIAL_CHANNELS:
        ctx_score += 7
        ctx_reasons.append("CTX_OFFICIAL_CLAIM_VIA_UNOFFICIAL_CHANNEL")

    if is_institutional_claim and ("@" in lower_ref) and not any(
        tag in lower_ref for tag in ("bbps", "gov", "official", "merchant")
    ):
        ctx_score += 5
        ctx_reasons.append("CTX_PERSONAL_OR_UNVERIFIED_HANDLE_FOR_INSTITUTIONAL_CLAIM")

    if scam_context.OTP_or_PIN_request and ("refund" in lower_purpose or "receive" in lower_purpose or "buyer" in lower_purpose):
        ctx_score += 8
        ctx_reasons.append("CTX_PIN_REQUESTED_TO_RECEIVE_FUNDS")

    if scam_context.confidence == "LOW":
        limitations.append(
            "Scam context extraction reported LOW confidence due to sparse, noisy, or ambiguous evidence; human review is strongly advised."
        )

    ctx_score = min(ctx_score, weights.max_context_inconsistency)
    reason_codes.extend(ctx_reasons)

    if ctx_reasons:
        ctx_explanation = (
            f"Stated purpose / channel mismatch detected ({', '.join(ctx_reasons)})."
        )
    else:
        ctx_explanation = "No major channel-to-purpose inconsistency flagged in submitted parameters."

    total_score = max(0, min(100, se_score + net_score + beh_score + ctx_score))
    tier = _tier_for_score(total_score)

    contributions = [
        RiskContribution(
            factor="Social Engineering Signals",
            key="social_engineering",
            score=se_score,
            max_score=weights.max_social_engineering,
            reason_codes=se_reasons,
            explanation=se_explanation,
        ),
        RiskContribution(
            factor="Synthetic Beneficiary Network",
            key="beneficiary_network",
            score=net_score,
            max_score=weights.max_beneficiary_network,
            reason_codes=net_reasons,
            explanation=net_explanation,
        ),
        RiskContribution(
            factor="Transaction Behaviour",
            key="transaction_behaviour",
            score=beh_score,
            max_score=weights.max_transaction_behaviour,
            reason_codes=beh_reasons,
            explanation=beh_explanation,
        ),
        RiskContribution(
            factor="Context Inconsistency",
            key="context_inconsistency",
            score=ctx_score,
            max_score=weights.max_context_inconsistency,
            reason_codes=ctx_reasons,
            explanation=ctx_explanation,
        ),
    ]

    recommended_human_checks: List[str] = []
    safe_action_checklist: List[str] = []

    if tier in ("CRITICAL", "HIGH"):
        recommended_human_checks.extend(
            [
                "Pause before approving any transfer—verify the billing/merchant claim independently through the official app, BBPS biller portal, or official helpline on the back of your card.",
                "Inspect whether the counterparty requested a UPI PIN, OTP, screen-sharing app, or QR scan to 'receive' funds (legitimate inbound credits never require a PIN).",
                "Cross-check the recipient VPA / phone number through a second trusted channel not provided inside the suspicious message.",
            ]
        )
        safe_action_checklist.extend(
            [
                "Do NOT enter your UPI PIN, OTP, CVV, or install remote-access software (AnyDesk, QuickSupport, RustDesk).",
                "Verify electricity, bank KYC, or courier status directly inside the official website/app—never via SMS/WhatsApp links.",
                "If money was already sent or credentials were shared, contact your bank's official fraud desk immediately and report to India's National Cyber Crime Helpline (1930) or cybercrime.gov.in.",
            ]
        )
    elif tier == "MODERATE":
        recommended_human_checks.extend(
            [
                "Confirm the beneficiary's identity via an independent phone call or official merchant invoice before transferring.",
                "Double-check the payee display name inside your UPI app prior to authorizing.",
            ]
        )
        safe_action_checklist.extend(
            [
                "Avoid rushing under artificial deadlines; take two minutes to verify the recipient handle.",
                "Never share OTPs or enter your UPI PIN to receive money or claim refunds.",
            ]
        )
    else:
        recommended_human_checks.extend(
            [
                "Confirm the recipient display name and exact amount inside your payment app before proceeding.",
            ]
        )
        safe_action_checklist.extend(
            [
                "Standard hygiene: verify beneficiary name on your payment screen and retain your receipt.",
                "Remember that a low heuristic index reflects limited risk signals in provided inputs, not a guarantee of safety.",
            ]
        )

    methodology_note = (
        "Prototype Heuristic Risk Index (0-100): additive breakdown across Social Engineering Context (max 40), "
        "Synthetic Beneficiary Network (max 30), Transaction Behaviour (max 20), and Context Consistency (max 10). "
        "Decision support only; not a calibrated fraud probability, credit score, or authoritative bank determination."
    )

    return RiskAssessment(
        risk_index=total_score,
        tier=tier,
        is_heuristic_prototype=True,
        methodology_note=methodology_note,
        contributions=contributions,
        reason_codes=list(dict.fromkeys(reason_codes)),
        evidence_ids=list(dict.fromkeys(evidence_ids)),
        limitations=limitations,
        recommended_human_checks=recommended_human_checks,
        safe_action_checklist=safe_action_checklist,
    )
