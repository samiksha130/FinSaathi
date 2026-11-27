from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import List, Tuple

from app.data.db import Database


def _iso_hours_ago(hours: float) -> str:
    dt = datetime.now(timezone.utc) - timedelta(hours=hours)
    return dt.replace(microsecond=0).isoformat()


def seed_synthetic_graph(db: Database) -> None:
    """Seeds clearly fictional synthetic beneficiary nodes & edges for demo investigation.

    Includes:
    1. Mule-like high fan-in / rapid pass-through cluster (utility disconnection impersonation)
    2. Telegram prepaid task deposit cluster
    3. KYC/PAN suspension impersonation cluster
    4. OLX reverse-payment QR cluster
    5. Ordinary low-risk local retail merchant (contrast baseline)
    """
    nodes: List[Tuple[str, str, str, str, bool]] = [
        # Cluster 1: Electricity Bill Phishing Mule Cluster
        ("demo-power-helpdesk92@demoaxis", "demo-power-helpdesk92@demoaxis", "MULE_HUB", "Demo Axis Virtual Rail", False),
        ("demo-relay-mule04@demoicici", "demo-relay-mule04@demoicici", "MULE_HUB", "Demo ICICI Virtual Rail", True),
        ("DEMO-CASHOUT-POS-03", "DEMO-CASHOUT-POS-03 (Synthetic POS)", "CASH_OUT", "Synthetic Micro-ATM Cluster", True),
        ("demo-victim-01@demohdfc", "Synthetic Sender #01", "SENDER", "Demo HDFC", False),
        ("demo-victim-02@demosbi", "Synthetic Sender #02", "SENDER", "Demo SBI", False),
        ("demo-victim-03@demoybl", "Synthetic Sender #03", "SENDER", "Demo YBL", False),
        ("demo-victim-04@demoaxis", "Synthetic Sender #04", "SENDER", "Demo Axis", False),
        ("demo-victim-05@demoicici", "Synthetic Sender #05", "SENDER", "Demo ICICI", False),
        ("demo-victim-06@demokotak", "Synthetic Sender #06", "SENDER", "Demo Kotak", False),
        ("demo-victim-07@demosbi", "Synthetic Sender #07", "SENDER", "Demo SBI", False),
        ("demo-victim-08@demohdfc", "Synthetic Sender #08", "SENDER", "Demo HDFC", False),
        ("demo-victim-09@demoaxis", "Synthetic Sender #09", "SENDER", "Demo Axis", False),
        ("demo-victim-10@demoybl", "Synthetic Sender #10", "SENDER", "Demo YBL", False),
        ("demo-victim-11@demoicici", "Synthetic Sender #11", "SENDER", "Demo ICICI", False),
        ("demo-victim-12@demopnb", "Synthetic Sender #12", "SENDER", "Demo PNB", False),
        ("demo-secondary-sink@demoybl", "demo-secondary-sink@demoybl", "FLAGGED_DEMO", "Demo YBL", True),

        # Cluster 2: Telegram Task Deposit Cluster
        ("demo-task-hr-deposit@demoybl", "demo-task-hr-deposit@demoybl", "MULE_HUB", "Demo YBL", False),
        ("demo-task-collector09@demoaxis", "demo-task-collector09@demoaxis", "FLAGGED_DEMO", "Demo Axis", True),
        ("DEMO-P2P-EXIT-01", "DEMO-P2P-EXIT-01 (Synthetic Exit)", "CASH_OUT", "Synthetic P2P Escrow", True),
        ("demo-task-sender-01@demosbi", "Synthetic Task Payer #01", "SENDER", "Demo SBI", False),
        ("demo-task-sender-02@demohdfc", "Synthetic Task Payer #02", "SENDER", "Demo HDFC", False),
        ("demo-task-sender-03@demoicici", "Synthetic Task Payer #03", "SENDER", "Demo ICICI", False),
        ("demo-task-sender-04@demokotak", "Synthetic Task Payer #04", "SENDER", "Demo Kotak", False),
        ("demo-task-sender-05@demoaxis", "Synthetic Task Payer #05", "SENDER", "Demo Axis", False),
        ("demo-task-sender-06@demoybl", "Synthetic Task Payer #06", "SENDER", "Demo YBL", False),
        ("demo-task-sender-07@demosbi", "Synthetic Task Payer #07", "SENDER", "Demo SBI", False),

        # Cluster 3: KYC / PAN Suspension Cluster
        ("demo-kyc-verify77@demoybl", "demo-kyc-verify77@demoybl", "MULE_HUB", "Demo YBL", False),
        ("demo-kyc-sink02@demohdfc", "demo-kyc-sink02@demohdfc", "FLAGGED_DEMO", "Demo HDFC", True),
        ("demo-kyc-sender-01@demosbi", "Synthetic KYC Payer #01", "SENDER", "Demo SBI", False),
        ("demo-kyc-sender-02@demoaxis", "Synthetic KYC Payer #02", "SENDER", "Demo Axis", False),
        ("demo-kyc-sender-03@demoicici", "Synthetic KYC Payer #03", "SENDER", "Demo ICICI", False),
        ("demo-kyc-sender-04@demohdfc", "Synthetic KYC Payer #04", "SENDER", "Demo HDFC", False),
        ("demo-kyc-sender-05@demokotak", "Synthetic KYC Payer #05", "SENDER", "Demo Kotak", False),

        # Cluster 4: OLX Reverse QR Trap Cluster
        ("demo-clearing-qr99@demoicici", "demo-clearing-qr99@demoicici", "MULE_HUB", "Demo ICICI", False),
        ("demo-qr-aggregator05@demoybl", "demo-qr-aggregator05@demoybl", "FLAGGED_DEMO", "Demo YBL", True),
        ("demo-qr-sender-01@demohdfc", "Synthetic Seller #01", "SENDER", "Demo HDFC", False),
        ("demo-qr-sender-02@demosbi", "Synthetic Seller #02", "SENDER", "Demo SBI", False),
        ("demo-qr-sender-03@demoaxis", "Synthetic Seller #03", "SENDER", "Demo Axis", False),
        ("demo-qr-sender-04@demoybl", "Synthetic Seller #04", "SENDER", "Demo YBL", False),

        # Cluster 5: Ordinary Retail Merchant (Low-Risk Baseline)
        ("demo-freshmart-koramangala@demohdfc", "FreshMart Groceries Koramangala (Demo)", "ORDINARY", "Demo HDFC Merchant", False),
        ("demo-shopper-01@demosbi", "Synthetic Shopper #01", "SENDER", "Demo SBI", False),
        ("demo-shopper-02@demohdfc", "Synthetic Shopper #02", "SENDER", "Demo HDFC", False),
        ("demo-shopper-03@demoicici", "Synthetic Shopper #03", "SENDER", "Demo ICICI", False),
        ("demo-dairy-wholesale@demohdfc", "Metro Dairy Wholesale (Demo)", "ORDINARY", "Demo HDFC", False),
    ]

    for node_id, label, node_type, bank_label, flagged in nodes:
        db.upsert_synthetic_node(
            node_id=node_id,
            label=label,
            node_type=node_type,
            bank_label=bank_label,
            flagged=flagged,
            synthetic_tag="SYNTHETIC DEMO NODE",
        )

    edges: List[Tuple[str, str, str, str, float, str]] = [
        # Cluster 1 inflows (12 distinct senders in last 36h -> total 320,000.00 INR)
        ("DEMO-TX-9001", "demo-victim-01@demohdfc", "demo-power-helpdesk92@demoaxis", "25000.00", 34.0, "UPI_P2P"),
        ("DEMO-TX-9002", "demo-victim-02@demosbi", "demo-power-helpdesk92@demoaxis", "18500.00", 31.0, "UPI_P2P"),
        ("DEMO-TX-9003", "demo-victim-03@demoybl", "demo-power-helpdesk92@demoaxis", "32000.00", 28.0, "UPI_P2P"),
        ("DEMO-TX-9004", "demo-victim-04@demoaxis", "demo-power-helpdesk92@demoaxis", "21000.00", 25.0, "UPI_P2P"),
        ("DEMO-TX-9005", "demo-victim-05@demoicici", "demo-power-helpdesk92@demoaxis", "29500.00", 22.0, "UPI_P2P"),
        ("DEMO-TX-9006", "demo-victim-06@demokotak", "demo-power-helpdesk92@demoaxis", "19000.00", 19.0, "UPI_P2P"),
        ("DEMO-TX-9007", "demo-victim-07@demosbi", "demo-power-helpdesk92@demoaxis", "42000.00", 16.0, "UPI_P2P"),
        ("DEMO-TX-9008", "demo-victim-08@demohdfc", "demo-power-helpdesk92@demoaxis", "24000.00", 13.0, "UPI_P2P"),
        ("DEMO-TX-9009", "demo-victim-09@demoaxis", "demo-power-helpdesk92@demoaxis", "27500.00", 10.0, "UPI_P2P"),
        ("DEMO-TX-9010", "demo-victim-10@demoybl", "demo-power-helpdesk92@demoaxis", "31500.00", 7.0, "UPI_P2P"),
        ("DEMO-TX-9011", "demo-victim-11@demoicici", "demo-power-helpdesk92@demoaxis", "26000.00", 4.0, "UPI_P2P"),
        ("DEMO-TX-9012", "demo-victim-12@demopnb", "demo-power-helpdesk92@demoaxis", "24000.00", 2.0, "UPI_P2P"),
        # Cluster 1 rapid pass-through outflows (304,000.00 / 320,000.00 = 0.95 pass-through ratio)
        ("DEMO-TX-9021", "demo-power-helpdesk92@demoaxis", "demo-relay-mule04@demoicici", "184000.00", 15.0, "IMPS"),
        ("DEMO-TX-9022", "demo-power-helpdesk92@demoaxis", "demo-secondary-sink@demoybl", "120000.00", 1.5, "IMPS"),
        ("DEMO-TX-9023", "demo-relay-mule04@demoicici", "DEMO-CASHOUT-POS-03", "180000.00", 14.2, "MICRO_ATM"),

        # Cluster 2: Telegram Task Deposit (7 distinct senders, high pass-through)
        ("DEMO-TX-9101", "demo-task-sender-01@demosbi", "demo-task-hr-deposit@demoybl", "15000.00", 30.0, "UPI_P2P"),
        ("DEMO-TX-9102", "demo-task-sender-02@demohdfc", "demo-task-hr-deposit@demoybl", "28000.00", 24.0, "UPI_P2P"),
        ("DEMO-TX-9103", "demo-task-sender-03@demoicici", "demo-task-hr-deposit@demoybl", "35000.00", 20.0, "UPI_P2P"),
        ("DEMO-TX-9104", "demo-task-sender-04@demokotak", "demo-task-hr-deposit@demoybl", "42000.00", 14.0, "UPI_P2P"),
        ("DEMO-TX-9105", "demo-task-sender-05@demoaxis", "demo-task-hr-deposit@demoybl", "18000.00", 9.0, "UPI_P2P"),
        ("DEMO-TX-9106", "demo-task-sender-06@demoybl", "demo-task-hr-deposit@demoybl", "30000.00", 5.0, "UPI_P2P"),
        ("DEMO-TX-9107", "demo-task-sender-07@demosbi", "demo-task-hr-deposit@demoybl", "22000.00", 3.0, "UPI_P2P"),
        ("DEMO-TX-9111", "demo-task-hr-deposit@demoybl", "demo-task-collector09@demoaxis", "178000.00", 2.1, "IMPS"),
        ("DEMO-TX-9112", "demo-task-collector09@demoaxis", "DEMO-P2P-EXIT-01", "175000.00", 1.8, "IMPS"),

        # Cluster 3: KYC / PAN Impersonation
        ("DEMO-TX-9201", "demo-kyc-sender-01@demosbi", "demo-kyc-verify77@demoybl", "12000.00", 26.0, "UPI_P2P"),
        ("DEMO-TX-9202", "demo-kyc-sender-02@demoaxis", "demo-kyc-verify77@demoybl", "19500.00", 21.0, "UPI_P2P"),
        ("DEMO-TX-9203", "demo-kyc-sender-03@demoicici", "demo-kyc-verify77@demoybl", "24000.00", 16.0, "UPI_P2P"),
        ("DEMO-TX-9204", "demo-kyc-sender-04@demohdfc", "demo-kyc-verify77@demoybl", "15500.00", 11.0, "UPI_P2P"),
        ("DEMO-TX-9205", "demo-kyc-sender-05@demokotak", "demo-kyc-verify77@demoybl", "21000.00", 5.0, "UPI_P2P"),
        ("DEMO-TX-9211", "demo-kyc-verify77@demoybl", "demo-kyc-sink02@demohdfc", "86000.00", 4.2, "IMPS"),

        # Cluster 4: OLX Reverse QR Trap
        ("DEMO-TX-9301", "demo-qr-sender-01@demohdfc", "demo-clearing-qr99@demoicici", "14000.00", 29.0, "UPI_QR"),
        ("DEMO-TX-9302", "demo-qr-sender-02@demosbi", "demo-clearing-qr99@demoicici", "22000.00", 18.0, "UPI_QR"),
        ("DEMO-TX-9303", "demo-qr-sender-03@demoaxis", "demo-clearing-qr99@demoicici", "18000.00", 8.0, "UPI_QR"),
        ("DEMO-TX-9304", "demo-qr-sender-04@demoybl", "demo-clearing-qr99@demoicici", "16000.00", 3.5, "UPI_QR"),
        ("DEMO-TX-9311", "demo-clearing-qr99@demoicici", "demo-qr-aggregator05@demoybl", "64000.00", 2.9, "IMPS"),

        # Cluster 5: Ordinary Retail Merchant (small retail ticket sizes, low pass-through, no flagged links)
        ("DEMO-TX-9401", "demo-shopper-01@demosbi", "demo-freshmart-koramangala@demohdfc", "420.00", 38.0, "UPI_MERCHANT"),
        ("DEMO-TX-9402", "demo-shopper-02@demohdfc", "demo-freshmart-koramangala@demohdfc", "680.00", 22.0, "UPI_MERCHANT"),
        ("DEMO-TX-9403", "demo-shopper-03@demoicici", "demo-freshmart-koramangala@demohdfc", "540.00", 9.0, "UPI_MERCHANT"),
        ("DEMO-TX-9404", "demo-freshmart-koramangala@demohdfc", "demo-dairy-wholesale@demohdfc", "450.00", 6.0, "NEFT"),
    ]

    for tx_id, src, tgt, amt, hrs_ago, channel in edges:
        db.upsert_synthetic_edge(
            tx_id=tx_id,
            source_id=src,
            target_id=tgt,
            amount_inr=amt,
            timestamp=_iso_hours_ago(hrs_ago),
            channel=channel,
        )


def seed_initial_demo_cases(db: Database) -> None:
    """Seeds initial synthetic demo cases for the Banking Investigation Workbench."""
    if db.count_cases() > 0:
        return

    from app.schemas.paysentry import InvestigationCaseResponse, ScamContext
    from app.services.beneficiary_graph import compute_beneficiary_network_features
    from app.services.risk_engine import calculate_risk_index

    seed_specs = [
        (
            "DEMO-FS-9042",
            "Utility Disconnection Impersonation (Synthetic Demo)",
            "NEEDS_REVIEW",
            "demo-power-helpdesk92@demoaxis",
            "25000.00",
            True,
            "SMS",
            "Urgent electricity bill disconnection warning",
            ScamContext(
                suspected_scam_category="Utility Disconnection Impersonation",
                urgency_language=True,
                threat_or_coercion=True,
                impersonation_claim="Electricity board / BESCOM billing officer",
                secrecy_request=False,
                OTP_or_PIN_request=False,
                remote_access_request=True,
                suspicious_link_or_QR=True,
                payment_instruction="Pay Rs 25,000 immediately to personal UPI demo-power-helpdesk92@demoaxis and install support app.",
                extracted_entities=["demo-power-helpdesk92@demoaxis", "9:30 PM", "BESCOM"],
                evidence_quotes=[
                    "Your electricity power will be disconnected tonight at 9:30 PM",
                    "Transfer Rs 25,000 to demo-power-helpdesk92@demoaxis immediately",
                ],
                confidence="HIGH",
                unknowns=["Sender SMS header authenticity cannot be independently verified from text alone."],
            ),
            "SYNTHETIC DEMO CASE: Escalated for human analyst review due to urgency coercion, remote-access request, and synthetic mule-like fan-in/pass-through topology. No automated bank action was executed.",
            "Pending human analyst verification of synthetic beneficiary cluster links.",
        ),
        (
            "DEMO-FS-8910",
            "Telegram Prepaid Task Deposit Pattern (Synthetic Demo)",
            "NEW",
            "demo-task-hr-deposit@demoybl",
            "35000.00",
            True,
            "Telegram",
            "Part-time review task prepaid deposit to unlock commission",
            ScamContext(
                suspected_scam_category="Prepaid Task / Commission Advance-Fee Pattern",
                urgency_language=True,
                threat_or_coercion=False,
                impersonation_claim="HR Recruitment Coordinator",
                secrecy_request=True,
                OTP_or_PIN_request=False,
                remote_access_request=False,
                suspicious_link_or_QR=True,
                payment_instruction="Deposit Rs 35,000 to demo-task-hr-deposit@demoybl to unlock VIP payout tier.",
                extracted_entities=["demo-task-hr-deposit@demoybl", "Telegram HR Group"],
                evidence_quotes=[
                    "Complete prepaid task deposit within 15 minutes to release frozen balance",
                    "Do not discuss group payout codes outside Telegram",
                ],
                confidence="HIGH",
                unknowns=["Off-platform Telegram group metadata is unavailable."],
            ),
            "SYNTHETIC DEMO CASE: Prepaid task advance-fee indicators combined with rapid synthetic outflow to a flagged synthetic collector node.",
            "",
        ),
        (
            "DEMO-FS-8845",
            "OLX Reverse-Payment QR Request (Synthetic Demo)",
            "REVIEWED",
            "demo-clearing-qr99@demoicici",
            "18000.00",
            True,
            "OLX / Quikr",
            "Buyer claims scanning QR will receive advance payment",
            ScamContext(
                suspected_scam_category="Reverse-Payment QR / PIN Entry Trap",
                urgency_language=True,
                threat_or_coercion=False,
                impersonation_claim="Army / Corporate relocation buyer",
                secrecy_request=False,
                OTP_or_PIN_request=True,
                remote_access_request=False,
                suspicious_link_or_QR=True,
                payment_instruction="Scan QR and enter UPI PIN to receive Rs 18,000 advance.",
                extracted_entities=["demo-clearing-qr99@demoicici"],
                evidence_quotes=[
                    "Scan this QR code and enter your UPI PIN so Rs 18,000 credits to your bank",
                ],
                confidence="HIGH",
                unknowns=[],
            ),
            "SYNTHETIC DEMO CASE: Classic UPI collect/QR reversal pattern—entering a UPI PIN authorizes outgoing debit, never an incoming credit.",
            "Reviewed by demo analyst; marked as classic reverse-QR social engineering training case.",
        ),
    ]

    for idx, spec in enumerate(seed_specs):
        (
            case_id,
            title,
            status,
            recipient_ref,
            amount_inr,
            first_time,
            channel,
            purpose,
            scam_ctx,
            explanation,
            analyst_note,
        ) = spec
        net = compute_beneficiary_network_features(db, recipient_ref, window_hours=48)
        risk = calculate_risk_index(
            scam_context=scam_ctx,
            network_features=net,
            amount_inr=amount_inr,
            first_time_payee=first_time,
            stated_purpose=purpose,
            contact_channel=channel,
            recipient_ref=recipient_ref,
        )
        ts = _iso_hours_ago(3.0 + idx * 5.0)
        case_obj = InvestigationCaseResponse(
            case_id=case_id,
            title=title,
            created_at=ts,
            updated_at=ts,
            status=status,
            analyst_note=analyst_note,
            assigned_analyst="Human Review Queue (Demo)",
            recipient_ref=recipient_ref,
            amount_inr=amount_inr,
            risk_index=risk.risk_index,
            tier=risk.tier,
            scam_category=scam_ctx.suspected_scam_category or "Unclassified Suspicious Pattern",
            scam_context=scam_ctx,
            network_features=net,
            risk_assessment=risk,
            copilot_explanation=explanation,
            evidence_ids=risk.evidence_ids,
            is_synthetic_demo=True,
        )
        db.save_case(case_obj.model_dump())


def seed_synthetic_data(db: Database) -> None:
    if db.count_synthetic_nodes() == 0:
        seed_synthetic_graph(db)
    seed_initial_demo_cases(db)
