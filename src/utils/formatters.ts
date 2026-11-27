/**
 * Indian Rupee (₹) formatting utilities using en-IN numbering conventions.
 * Never performs floating-point arithmetic for financial reconciliation;
 * purely formats validated decimal strings from the Python Decimal backend.
 */
export function formatINR(
  value: string | number | null | undefined,
  options: { showDecimals?: boolean; fallback?: string; showSign?: boolean } = {}
): string {
  const { showDecimals = true, fallback = 'Unknown / Not extracted', showSign = false } = options;

  if (value === null || value === undefined || value === '') {
    return fallback;
  }

  const raw = typeof value === 'number' ? value.toString() : value.trim().replace(/,/g, '').replace(/^₹/, '');
  const numeric = Number(raw);
  if (Number.isNaN(numeric)) {
    return fallback;
  }

  const signPrefix = numeric < 0 ? '-' : showSign && numeric > 0 ? '+' : '';
  const absVal = Math.abs(numeric);
  const formatted = absVal.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });

  return `${signPrefix}₹${formatted}`;
}

export function formatShortDate(dateStr: string | null | undefined, fallback = 'Not stated'): string {
  if (!dateStr) return fallback;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

export function validatePdfFile(file: File): { valid: boolean; error?: string } {
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfMime && !isPdfExt) {
    return {
      valid: false,
      error: `Unsupported file type "${file.type || file.name}". Please upload a native PDF credit card statement (.pdf).`,
    };
  }
  if (file.size === 0) {
    return { valid: false, error: 'The selected PDF file is empty (0 bytes).' };
  }
  if (file.size > MAX_PDF_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${sizeMb} MB) exceeds the 15 MB upload limit. Please export a standard e-statement PDF.`,
    };
  }
  return { valid: true };
}

export function validateScreenshotFile(file: File): { valid: boolean; error?: string } {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported screenshot format "${file.type || file.name}". Use PNG, JPG, or WEBP.`,
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Image size (${sizeMb} MB) exceeds the 8 MB limit.`,
    };
  }
  return { valid: true };
}
