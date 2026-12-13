import { parseAmountToMinor } from "./convertMoney";

import { describe, it, expect } from "vitest";

describe("parseAmountToMinor", () => {
  describe("valid inputs", () => {
    it.each([
      ["100,5", 2, 10050],
      ["0,29", 2, 29],
      ["425,75", 2, 42575],
      ["1,250", 3, 1250],
      ["0,00", 2, 0],
    ])(
      "should convert %s (digits=%i) → %i",
      (amount, fractionDigits, expected) => {
        expect(parseAmountToMinor(amount, fractionDigits)).toBe(expected);
      },
    );
  });

  describe("invalid inputs", () => {
    it.each([
      ["425,", 2],
      ["1,250", 2],
      ["abc", 2],
      ["12,345", 2],
      ["250.50", 2],
      ["2500", 2],
      [",50", 2],
      ["1,2,3", 2],
      ["abc,12", 2],
      ["-150,00", 2],
      ["1e3,00", 2],
      ["", 2],
    ])("rejects %s (digits=%i) → null", (amount, fractionDigits) => {
      expect(parseAmountToMinor(amount, fractionDigits)).toBeNull();
    });
  });
});
