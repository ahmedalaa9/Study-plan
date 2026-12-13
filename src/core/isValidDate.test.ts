import { isValidDate } from "./isValidDate";

import { describe, it, expect } from "vitest";

describe("isValid Date", () => {
  describe("valid inputs", () => {
    it.each([
      [2026, 1, 31],
      [2026, 12, 31],
      [2026, 4, 30],
      [2000, 2, 29],
    ])("%i-%i-%i is valid", (year, month, day) => {
      expect(isValidDate(year, month, day)).toBe(true);
    });
  });

  describe("invalid inputs", () => {
    it.each([
      [2026, 2, 30],
      [2026, 4, 31],
      [2026, 13, 1],
      [2026, 0, 1],
      [2026, 11, 32],
      [2026, 2, 29],
      [2026, 1, 0],
      [2100, 2, 29],
    ])("%i-%i-%i is invalid", (year, month, day) => {
      expect(isValidDate(year, month, day)).toBe(false);
    });
  });
});
