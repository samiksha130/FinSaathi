# FinSaathi Synthetic Sample Data (Hackathon Demo Only)

All files in this directory are **100% synthetic fictional demo artifacts** designed for rehearsing the 3-minute judging demo without uploading real personal banking statements or real personal messages.

## Files
1. `synthetic_hdfc_regalia_oct2024_demo.pdf` — Valid synthetic Indian credit-card statement PDF with exact Python `Decimal` arithmetic parity (`Previous Balance ₹18,500.00 + Purchases ₹1,43,707.00 + Fees ₹3,850.00 + IGST ₹693.00 - Payment ₹18,500.00 = Total Due ₹1,48,250.00`), including a USD AWS forex markup line item and a flagged duplicate ₹1,200.00 Mumbai Metro POS debit.
2. `synthetic_scam_messages.json` — Four clearly synthetic PaySentry test payloads matching the seeded SQLite/NetworkX synthetic beneficiary graph handles (electricity disconnection SMS, bank KYC OTP coercion, OLX reverse-payment QR trap, and ordinary retail merchant baseline).
