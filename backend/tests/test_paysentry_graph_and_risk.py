from __future__ import annotations

from app.data.db import Database
from app.schemas.paysentry import ScamContext
from app.services.beneficiary_graph import compute_beneficiary_network_features
from app.services.risk_engine import calculate_risk_index


def test_benign_message_and_ordinary_merchant_scores_low(isolated_db: Database):
    net = compute_beneficiary_network_features(
        isolated_db, "demo-freshmart-koramangala@demohdfc", window_hours=48
    )
    assert net.found_in_synthetic_graph is True
    assert net.shortest_path_to_flagged_node is None
    assert net.pass_through_ratio < 0.50

    benign_ctx = ScamContext(
        suspected_scam_category=None,
        urgency_language=False,
        threat_or_coercion=False,
        impersonation_claim=None,
        secrecy_request=False,
        OTP_or_PIN_request=False,
        remote_access_request=False,
        suspicious_link_or_QR=False,
        confidence="HIGH",
    )
    risk = calculate_risk_index(
        scam_context=benign_ctx,
        network_features=net,
        amount_inr="650.00",
        first_time_payee=False,
        stated_purpose="Monthly grocery basket",
        contact_channel="In-Person POS",
        recipient_ref="demo-freshmart-koramangala@demohdfc",
    )
    assert risk.tier == "LOW"
    assert risk.risk_index < 25
    assert risk.is_heuristic_prototype is True


def test_synthetic_mule_cluster_and_coercive_scam_scores_critical(isolated_db: Database):
    net = compute_beneficiary_network_features(
        isolated_db, "demo-power-helpdesk92@demoaxis", window_hours=48
    )
    assert net.found_in_synthetic_graph is True
    assert net.distinct_incoming_counterparties >= 10
    assert net.pass_through_ratio >= 0.85
    assert net.shortest_path_to_flagged_node == 1
    assert len(net.evidence_tx_ids) >= 5

    scam_ctx = ScamContext(
        suspected_scam_category="Utility Disconnection Impersonation",
        urgency_language=True,
        threat_or_coercion=True,
        impersonation_claim="BESCOM Electricity Officer",
        remote_access_request=True,
        suspicious_link_or_QR=True,
        evidence_quotes=["Power will be disconnected at 9:30 PM"],
        confidence="HIGH",
    )
    risk = calculate_risk_index(
        scam_context=scam_ctx,
        network_features=net,
        amount_inr="25000.00",
        first_time_payee=True,
        stated_purpose="Urgent electricity bill disconnection warning",
        contact_channel="SMS",
        recipient_ref="demo-power-helpdesk92@demoaxis",
    )
    assert risk.tier == "CRITICAL"
    assert risk.risk_index >= 75
    assert "SE_REMOTE_ACCESS_REQUEST" in risk.reason_codes
    assert "NET_SYNTHETIC_HIGH_FAN_IN" in risk.reason_codes
    assert "NET_SYNTHETIC_RAPID_PASS_THROUGH" in risk.reason_codes
    assert "TX_FIRST_TIME_HIGH_VALUE_COMBO" in risk.reason_codes


def test_otp_pin_and_kyc_impersonation_elevates_risk_even_for_unknown_beneficiary(
    isolated_db: Database,
):
    net = compute_beneficiary_network_features(
        isolated_db, "unseen-random-handle@demoupi", window_hours=48
    )
    assert net.found_in_synthetic_graph is False

    kyc_ctx = ScamContext(
        suspected_scam_category="Bank KYC / PAN Suspension Impersonation",
        urgency_language=True,
        threat_or_coercion=True,
        impersonation_claim="Bank KYC Officer",
        OTP_or_PIN_request=True,
        secrecy_request=True,
        evidence_quotes=["Share OTP immediately or account freezes tonight"],
        confidence="HIGH",
    )
    risk = calculate_risk_index(
        scam_context=kyc_ctx,
        network_features=net,
        amount_inr="18000.00",
        first_time_payee=True,
        stated_purpose="Urgent KYC refund verification",
        contact_channel="WhatsApp",
        recipient_ref="unseen-random-handle@demoupi",
    )
    assert risk.tier in ("HIGH", "CRITICAL")
    assert "SE_OTP_OR_PIN_REQUEST" in risk.reason_codes
    assert "CTX_PIN_REQUESTED_TO_RECEIVE_FUNDS" in risk.reason_codes
    assert any("not found in the synthetic demo graph" in lim for lim in risk.limitations)
