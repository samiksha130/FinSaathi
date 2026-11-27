from __future__ import annotations

import re
from typing import Optional

# 16-digit card numbers (with optional spaces or hyphens) -> preserve last 4 digits only
_CARD_NUMBER_RE = re.compile(r"\b(?:\d[ -]?){12}(\d{4})\b")
# Indian PAN format (e.g., ABCDE1234F)
_PAN_RE = re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")
# 12-digit Aadhaar-like sequences (with optional spaces/hyphens)
_AADHAAR_RE = re.compile(r"\b\d{4}[ -]?\d{4}[ -]?(\d{4})\b")


def mask_sensitive_identifiers(text: Optional[str]) -> Optional[str]:
    """Mask card numbers, Indian PANs, and 12-digit ID numbers before persistence or logging.

    Preserves only the final 4 digits for card/account reconciliation traceability.
    """
    if text is None:
        return None
    masked = _CARD_NUMBER_RE.sub(r"XXXX-XXXX-XXXX-\1", text)
    masked = _PAN_RE.sub("XXXXX****X", masked)
    masked = _AADHAAR_RE.sub(r"XXXX-XXXX-\1", masked)
    return masked
