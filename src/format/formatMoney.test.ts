import { describe, it, expect } from "vitest";
import { formatMoney } from "./formatMoney";

// Intl puts a NO-BREAK space (U+00A0) between the currency code and the number.
// Normalise it so the expected strings below can be written with a normal space.
const fmt = (amountMinor: number, currency: string) =>
  formatMoney(amountMinor, currency).replace(/\u00A0/g, " ");

describe("formatMoney", () => {
  describe("EGP (2 decimal digits)", () => {
    it.each([
      [901488, "EGP 9,014.88"],
      [1550, "EGP 15.50"],
      [1250, "EGP 12.50"],
      [100, "EGP 1.00"],
      [29, "EGP 0.29"],
      [5, "EGP 0.05"],
      [0, "EGP 0.00"],
    ])("formats %i minor units as %s", (amountMinor, expected) => {
      expect(fmt(amountMinor, "EGP")).toBe(expected);
    });
  });

  describe("KWD (3 decimal digits)", () => {
    it.each([
      [1250, "KWD 1.250"],
      [1550, "KWD 1.550"],
      [2500, "KWD 2.500"],
      [425750, "KWD 425.750"],
      [2, "KWD 0.002"],
      [0, "KWD 0.000"],
    ])("formats %i minor units as %s", (amountMinor, expected) => {
      expect(fmt(amountMinor, "KWD")).toBe(expected);
    });
  });

  it("same minor units give different results per currency", () => {
    expect(fmt(1250, "EGP")).not.toBe(fmt(1250, "KWD"));
  });

  it("always shows the full number of decimals (no 15.5)", () => {
    expect(fmt(1550, "EGP")).toMatch(/\.\d{2}$/);
    expect(fmt(1500, "KWD")).toMatch(/\.\d{3}$/);
  });

  it("groups thousands", () => {
    expect(fmt(123456789, "EGP")).toBe("EGP 1,234,567.89");
  });

  describe("unknown currency", () => {
    it.each(["XYZ", "USD", "egp", "", "constructor", "__proto__"])(
      "does not throw for %j and does not format as money",
      (currency) => {
        const result = formatMoney(1550, currency);
        expect(typeof result).toBe("string");
        expect(result).toContain("1550");
        expect(result).not.toContain("15.50");
      },
    );
  });
});
