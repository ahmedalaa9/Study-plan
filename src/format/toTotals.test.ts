import { describe, it, expect } from "vitest";
import { toTotals } from "./toTotals";

// Intl puts a NO-BREAK space between code and number; normalise it for readability.
const clean = (rows: { currency: string; text: string }[]) =>
  rows.map((r) => ({ ...r, text: r.text.replace(/\u00A0/g, " ") }));

const currencies = (totals: Record<string, number>) =>
  toTotals(totals).map((r) => r.currency);

describe("toTotals", () => {
  describe("shape and formatting", () => {
    it("returns { currency, text } rows with the amount formatted from minor units", () => {
      expect(clean(toTotals({ EGP: 12500, KWD: 1250 }))).toStrictEqual([
        { currency: "EGP", text: "EGP 125.00" },
        { currency: "KWD", text: "KWD 1.250" },
      ]);
    });

    it("formats the real totals of the two fixtures", () => {
      expect(clean(toTotals({ EGP: 901488, KWD: 2500 }))).toStrictEqual([
        { currency: "EGP", text: "EGP 9,014.88" },
        { currency: "KWD", text: "KWD 2.500" },
      ]);
    });

    it("uses the currency code (not the text) as the row identity", () => {
      for (const row of toTotals({ EGP: 1, KWD: 2 })) {
        expect(row.text).toContain(row.currency);
      }
    });

    it("returns one row per currency, with unique currencies", () => {
      const rows = toTotals({ EGP: 1, KWD: 2, XYZ: 3 });
      expect(rows).toHaveLength(3);
      expect(new Set(rows.map((r) => r.currency)).size).toBe(3);
    });

    it("returns an empty array for no totals", () => {
      expect(toTotals({})).toEqual([]);
    });

    it("handles a single currency", () => {
      expect(clean(toTotals({ KWD: 1250 }))).toStrictEqual([
        { currency: "KWD", text: "KWD 1.250" },
      ]);
    });
  });

  describe("fixed order", () => {
    it.each([
      [{ EGP: 1, KWD: 2 }],
      [{ KWD: 2, EGP: 1 }],
    ])("puts EGP before KWD whatever the insertion order (%j)", (totals) => {
      expect(currencies(totals)).toEqual(["EGP", "KWD"]);
    });

    it("gives the same result for the same data in any insertion order", () => {
      const a = toTotals({ ZZZ: 1, KWD: 2, AAA: 3, EGP: 4 });
      const b = toTotals({ EGP: 4, AAA: 3, KWD: 2, ZZZ: 1 });
      expect(b).toEqual(a);
    });

    it("puts unknown currencies after the known ones, in alphabetical order", () => {
      expect(currencies({ ZZZ: 1, KWD: 2, AAA: 3, EGP: 4 })).toEqual([
        "EGP",
        "KWD",
        "AAA",
        "ZZZ",
      ]);
    });

    it("an unknown currency that sorts before EGP alphabetically still comes last", () => {
      expect(currencies({ AAA: 1, EGP: 2 })).toEqual(["EGP", "AAA"]);
    });

    it("sorts only unknown currencies alphabetically", () => {
      expect(currencies({ ZZZ: 1, BBB: 2, AAA: 3 })).toEqual(["AAA", "BBB", "ZZZ"]);
    });
  });

  describe("unknown currency", () => {
    it("does not throw and keeps the amount and the code in the text", () => {
      const [row] = toTotals({ XYZ: 1550 });
      expect(row?.currency).toBe("XYZ");
      expect(row?.text).toContain("1550");
      expect(row?.text).toContain("XYZ");
    });
  });

  it("does not mutate its input", () => {
    const input = { KWD: 2, EGP: 1 };
    toTotals(input);
    expect(input).toEqual({ KWD: 2, EGP: 1 });
    expect(Object.keys(input)).toEqual(["KWD", "EGP"]);
  });
});
