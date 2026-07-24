import { describe, it, expect } from "vitest";
import { parseAmount } from "./amount-parser";

describe("parseAmount", () => {
  it("returns null for empty/nullish", () => {
    expect(parseAmount("").value).toBeNull();
    expect(parseAmount(null).value).toBeNull();
    expect(parseAmount(undefined).value).toBeNull();
    expect(parseAmount("   ").value).toBeNull();
  });

  it("accepts plain numbers unchanged", () => {
    const r = parseAmount("1234.56");
    expect(r.value).toBe(1234.56);
    expect(r.changed).toBe(false);
  });

  it("passes numeric input through", () => {
    expect(parseAmount(42).value).toBe(42);
    expect(parseAmount(Number.NaN).value).toBeNull();
  });

  it("normalizes Arabic-Indic digits", () => {
    const r = parseAmount("١٢٣٤٫٥٦");
    expect(r.value).toBeCloseTo(1234.56);
    expect(r.corrected).toBe("1234.56");
    expect(r.changed).toBe(true);
  });

  it("normalizes Persian digits", () => {
    expect(parseAmount("۱۰۰").value).toBe(100);
  });

  it("strips currency symbols (Arabic and Latin)", () => {
    expect(parseAmount("1,234.56 ج.م").value).toBeCloseTo(1234.56);
    expect(parseAmount("EGP 500").value).toBe(500);
    expect(parseAmount("$1,000").value).toBe(1000);
    expect(parseAmount("€ 9.99").value).toBeCloseTo(9.99);
    expect(parseAmount("500 ريال").value).toBe(500);
  });

  it("treats thousands separators correctly (comma)", () => {
    expect(parseAmount("1,234,567").value).toBe(1234567);
    expect(parseAmount("1,234,567.89").value).toBeCloseTo(1234567.89);
  });

  it("treats European format (dot thousands, comma decimal)", () => {
    expect(parseAmount("1.234,56").value).toBeCloseTo(1234.56);
    expect(parseAmount("1.234.567,89").value).toBeCloseTo(1234567.89);
  });

  it("handles Arabic decimal (٫) and thousands (٬) separators", () => {
    expect(parseAmount("١٬٢٣٤٫٥٦").value).toBeCloseTo(1234.56);
  });

  it("handles space as thousands separator", () => {
    expect(parseAmount("1 234 567").value).toBe(1234567);
  });

  it("handles negatives", () => {
    expect(parseAmount("-1,234.5").value).toBeCloseTo(-1234.5);
    expect(parseAmount("-٥٠٠").value).toBe(-500);
  });

  it("returns null when no digits are present", () => {
    const r = parseAmount("ج.م");
    expect(r.value).toBeNull();
    expect(r.warning).toBeTruthy();
  });

  it("flags changed=true when cleaning happened", () => {
    const r = parseAmount("1,234.56 ج.م");
    expect(r.changed).toBe(true);
    expect(r.warning).toBeTruthy();
    expect(r.corrected).toBe("1234.56");
  });

  it("treats single dot with >2 trailing digits as thousands, not decimal", () => {
    expect(parseAmount("1.234").value).toBe(1234);
    expect(parseAmount("1.23").value).toBeCloseTo(1.23);
  });

  it("treats single comma with 1-2 trailing digits as decimal", () => {
    expect(parseAmount("1,5").value).toBeCloseTo(1.5);
    expect(parseAmount("1,50").value).toBeCloseTo(1.5);
  });

  // ---------- Edge cases ----------
  it("handles very large numbers with mixed thousands separators", () => {
    expect(parseAmount("1,234,567,890.12").value).toBeCloseTo(1234567890.12);
    expect(parseAmount("1.234.567.890,12").value).toBeCloseTo(1234567890.12);
    expect(parseAmount("١٬٢٣٤٬٥٦٧٬٨٩٠٫١٢").value).toBeCloseTo(1234567890.12);
  });

  it("handles small decimals with explicit 1-2 digit fractions", () => {
    expect(parseAmount("0.5").value).toBeCloseTo(0.5);
    expect(parseAmount("0,5").value).toBeCloseTo(0.5);
    expect(parseAmount("٠٫٥").value).toBeCloseTo(0.5);
  });

  it("mixed Arabic-Indic and Latin digits", () => {
    expect(parseAmount("١2٣4.5٦").value).toBeCloseTo(1234.56);
  });

  it("mixed Arabic decimal separator with Latin digits", () => {
    expect(parseAmount("1234٫56").value).toBeCloseTo(1234.56);
  });

  it("mixed Arabic thousands separator with Latin digits", () => {
    expect(parseAmount("1٬234٬567").value).toBe(1234567);
  });

  it("handles Arabic separators alongside currency symbol", () => {
    expect(parseAmount("١٬٢٣٤٫٥٦ ج.م").value).toBeCloseTo(1234.56);
    expect(parseAmount("EGP ١٬٢٣٤٫٥٦").value).toBeCloseTo(1234.56);
  });

  it("handles leading/trailing whitespace and combined symbols", () => {
    expect(parseAmount("   $ 1,000.50   ").value).toBeCloseTo(1000.5);
    expect(parseAmount("\t€\u00a01.234,56\n").value).toBeCloseTo(1234.56);
  });

  it("handles parentheses-style negatives if only digits and parens", () => {
    // Not required to support (n) as negative, but must not crash and
    // should extract the numeric portion.
    const r = parseAmount("(1,234.56)");
    expect(r.value).toBeCloseTo(1234.56);
  });

  it("handles multiple dot separators as thousands (US-style large number)", () => {
    // "1.234.567" — all groups of 3 → thousands separators
    expect(parseAmount("1.234.567").value).toBe(1234567);
  });

  it("handles zero", () => {
    expect(parseAmount("0").value).toBe(0);
    expect(Object.is(parseAmount("-0").value, 0) || parseAmount("-0").value === 0).toBe(true);
    expect(parseAmount("٠").value).toBe(0);
  });

  it("preserves precision for currency-like 2-decimal values", () => {
    expect(parseAmount("999,999.99").value).toBeCloseTo(999999.99);
    expect(parseAmount("999.999,99").value).toBeCloseTo(999999.99);
  });
});
