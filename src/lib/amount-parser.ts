/**
 * Parse a free-form amount string entered by the user and suggest a cleaned
 * numeric value. Handles:
 *  - Arabic-Indic digits (٠-٩) and Persian digits (۰-۹)
 *  - Arabic decimal separator (٫) and thousands separator (٬)
 *  - Latin thousands separators (, or space) and decimal (.)
 *  - Currency symbols/words (ج.م, EGP, USD, $, €, £, ﷼, د.إ, ريال, جنيه)
 *  - Multiple dots as thousand separators (e.g. "1.234,56" → 1234.56)
 *  - Leading/trailing whitespace and stray non-numeric characters
 */

const ARABIC_DIGITS: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
};

export type AmountParseResult = {
  /** Parsed numeric value, or null if it could not be parsed. */
  value: number | null;
  /** Suggested normalized string (e.g. "1234.56"). */
  corrected: string;
  /** True if the corrected form differs from the input. */
  changed: boolean;
  /** Optional human-readable Arabic warning explaining the correction. */
  warning: string | null;
};

export function parseAmount(input: string | number | null | undefined): AmountParseResult {
  if (input == null) return { value: null, corrected: "", changed: false, warning: null };
  if (typeof input === "number") {
    return {
      value: isFinite(input) ? input : null,
      corrected: isFinite(input) ? String(input) : "",
      changed: false,
      warning: null,
    };
  }
  const raw = input;
  let s = raw.trim();
  if (!s) return { value: null, corrected: "", changed: false, warning: null };

  // Normalize digits
  s = s.replace(/[٠-٩۰-۹]/g, (d) => ARABIC_DIGITS[d] ?? d);

  // Normalize Arabic separators
  s = s.replace(/٫/g, ".").replace(/٬/g, ",");

  // Strip currency symbols/words (Arabic + Latin)
  s = s.replace(
    /(ج\.?\s*م|جنيه|ريال|درهم|دينار|EGP|USD|SAR|AED|EUR|GBP|\$|€|£|¥|₹|﷼|د\.?\s*إ)/gi,
    " ",
  );

  // Remove anything that's not a digit, dot, comma, minus, or space
  s = s.replace(/[^\d.,\-\s]/g, " ").replace(/\s+/g, " ").trim();

  if (!s) return { value: null, corrected: "", changed: true, warning: "لم أستطع قراءة رقم صالح." };

  // Handle negatives
  const negative = /^-/.test(s);
  s = s.replace(/-/g, "");

  // Decide decimal separator:
  //   If both . and , exist, the LAST one is the decimal separator.
  //   If only one exists and it appears once with 1-2 trailing digits, it's decimal.
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  let decIdx = -1;
  if (lastDot !== -1 && lastComma !== -1) {
    decIdx = Math.max(lastDot, lastComma);
  } else if (lastDot !== -1) {
    const parts = s.split(".");
    if (parts.length === 2 && parts[1].length > 0 && parts[1].length <= 2) decIdx = lastDot;
  } else if (lastComma !== -1) {
    const parts = s.split(",");
    if (parts.length === 2 && parts[1].length > 0 && parts[1].length <= 2) decIdx = lastComma;
  }

  let intPart: string;
  let fracPart = "";
  if (decIdx === -1) {
    intPart = s.replace(/[.,\s]/g, "");
  } else {
    intPart = s.slice(0, decIdx).replace(/[.,\s]/g, "");
    fracPart = s.slice(decIdx + 1).replace(/[.,\s]/g, "");
  }

  if (!intPart && !fracPart) {
    return { value: null, corrected: "", changed: true, warning: "لم أستطع قراءة رقم صالح." };
  }

  const normalized = `${negative ? "-" : ""}${intPart || "0"}${fracPart ? "." + fracPart : ""}`;
  const num = Number(normalized);
  if (!isFinite(num)) {
    return { value: null, corrected: normalized, changed: true, warning: "الرقم غير صالح." };
  }

  const corrected = normalized;
  const changed = corrected !== raw.trim();
  let warning: string | null = null;
  if (changed) {
    const issues: string[] = [];
    if (/[٠-٩۰-۹]/.test(raw)) issues.push("أرقام عربية");
    if (/[,٬\s]/.test(raw) && intPart.length > 3) issues.push("فواصل آلاف");
    if (/[a-zA-Zج$€£﷼ريالجنيهدرهم]/i.test(raw)) issues.push("رمز عملة");
    if (/٫/.test(raw)) issues.push("فاصلة عشرية عربية");
    warning =
      issues.length > 0
        ? `تم تنظيف: ${issues.join("، ")}.`
        : "تم تنظيف الرقم.";
  }
  return { value: num, corrected, changed, warning };
}
