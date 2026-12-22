import { describe, it, expect } from "vitest";
import { toAcceptedRow } from "./toAcceptedRow";
import type { IFileData } from "../core/model";

const line = (over: Partial<IFileData> = {}): IFileData => ({
  type: "firstFile",
  ref: "SF-001",
  name: "waleed mahmoud",
  course: "marketing",
  date: "2026-11-03",
  amountMinor: 15650,
  currency: "EGP",
  ...over,
});

// Intl uses a NO-BREAK space between code and number; normalise for readability.
const clean = (s: string) => s.replace(/\u00A0/g, " ");

describe("toAcceptedRow", () => {
  it("maps every field of the line to the row (exact shape)", () => {
    const row = toAcceptedRow(line());
    expect({ ...row, amount: clean(row.amount) }).toStrictEqual({
      id: "SF-001",
      name: "waleed mahmoud",
      courseName: "marketing",
      date: "2026-11-03",
      amount: "EGP 156.50",
    });
  });

  it("has no `currency` key (the currency lives inside `amount`)", () => {
    expect(Object.keys(toAcceptedRow(line())).sort()).toEqual([
      "amount",
      "courseName",
      "date",
      "id",
      "name",
    ]);
  });

  it("uses the ref as the id", () => {
    expect(toAcceptedRow(line({ ref: "TX-99" })).id).toBe("TX-99");
  });

  it("formats KWD with 3 decimals", () => {
    expect(
      clean(toAcceptedRow(line({ amountMinor: 1250, currency: "KWD" })).amount),
    ).toBe("KWD 1.250");
  });

  it("formats a zero amount", () => {
    expect(clean(toAcceptedRow(line({ amountMinor: 0 })).amount)).toBe(
      "EGP 0.00",
    );
  });

  it("does not throw on an unknown currency", () => {
    const row = toAcceptedRow(line({ currency: "XYZ" }));
    expect(row.amount).toContain("XYZ");
  });

  it("does not change the date or the texts", () => {
    const row = toAcceptedRow(
      line({ date: "2026-12-31", name: "A B", course: "c d" }),
    );
    expect([row.date, row.name, row.courseName]).toEqual([
      "2026-12-31",
      "A B",
      "c d",
    ]);
  });

  it("does not mutate its input", () => {
    const input = line();
    const copy = { ...input };
    toAcceptedRow(input);
    expect(input).toEqual(copy);
  });
});
