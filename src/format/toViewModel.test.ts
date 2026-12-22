import { describe, it, expect } from "vitest";
import { toViewModel } from "./toViewModel";
import { processReports } from "../core/processReports";
import type { IReportSummary } from "../core/model";
import firstFileText from "../fixtures/firstFile.txt?raw";
import secondFileText from "../fixtures/secondFile.txt?raw";

// Intl puts a NO-BREAK space between code and number; normalise for readability.
const clean = (s: string) => s.replace(/\u00A0/g, " ");

const emptySummary = (): IReportSummary => ({
  acceptedLines: [],
  totals: {},
  files: [],
  rejectedLines: [],
});

describe("toViewModel", () => {
  describe("with a small hand-made summary", () => {
    const summary: IReportSummary = {
      files: [
        { name: "a.txt", provider: "firstFile" },
        { name: "b.txt", provider: "secondFile" },
        { name: "notes.txt", provider: null },
      ],
      acceptedLines: [
        { type: "firstFile", ref: "AP-1", name: "mona", course: "react", date: "2026-11-03", amountMinor: 15650, currency: "EGP" },
        { type: "secondFile", ref: "SF-1", name: "fahad", course: "ts", date: "2026-11-07", amountMinor: 1250, currency: "KWD" },
      ],
      rejectedLines: [
        { ok: false, lineNumber: 5, fileName: "a.txt", reason: "INVALID_AMOUNT" },
        { ok: false, lineNumber: 9, fileName: "b.txt", reason: "DUPLICATE" },
        { ok: false, lineNumber: 3, fileName: "b.txt", reason: "MISSING_FIELDS" },
      ],
      totals: { KWD: 1250, EGP: 15650 },
    };
    const vm = toViewModel(summary);

    it("labels every file, including the unsupported one", () => {
      expect(vm.files).toStrictEqual([
        { name: "a.txt", providerLabel: "First Provider" },
        { name: "b.txt", providerLabel: "Second Provider" },
        { name: "notes.txt", providerLabel: "Unsupported format" },
      ]);
    });

    it("turns accepted lines into display rows (amount with its currency)", () => {
      expect(vm.acceptedRows.map((r) => ({ ...r, amount: clean(r.amount) }))).toStrictEqual([
        { id: "AP-1", name: "mona", courseName: "react", date: "2026-11-03", amount: "EGP 156.50" },
        { id: "SF-1", name: "fahad", courseName: "ts", date: "2026-11-07", amount: "KWD 1.250" },
      ]);
    });

    it("turns rejected lines into rows with user messages, in the same order", () => {
      expect(vm.rejectedRows).toStrictEqual([
        { fileName: "a.txt", lineNumber: 5, reason: "Invalid Amount" },
        { fileName: "b.txt", lineNumber: 9, reason: "Duplicate ID" },
        { fileName: "b.txt", lineNumber: 3, reason: "Missing Fields" },
      ]);
    });

    it("formats totals in a fixed order (EGP first) whatever the key order", () => {
      expect(vm.totals.map((t) => t.currency)).toEqual(["EGP", "KWD"]);
      expect(vm.totals.map((t) => clean(t.text))).toEqual(["EGP 156.50", "KWD 1.250"]);
    });

    it("counts match the rows", () => {
      expect(vm.acceptedCount).toBe(2);
      expect(vm.rejectedCount).toBe(3);
    });

    it("returns exactly the props the screen needs", () => {
      expect(Object.keys(vm).sort()).toEqual(
        ["acceptedCount", "acceptedRows", "files", "rejectedCount", "rejectedRows", "totals"],
      );
    });

    it("does not mutate the summary", () => {
      const before = JSON.stringify(summary);
      toViewModel(summary);
      expect(JSON.stringify(summary)).toBe(before);
    });
  });

  describe("edge cases", () => {
    it("handles an empty summary", () => {
      expect(toViewModel(emptySummary())).toStrictEqual({
        files: [],
        acceptedCount: 0,
        rejectedCount: 0,
        totals: [],
        acceptedRows: [],
        rejectedRows: [],
      });
    });

    it("handles only rejected lines (no totals)", () => {
      const vm = toViewModel({
        ...emptySummary(),
        files: [{ name: "x.txt", provider: "firstFile" }],
        rejectedLines: [{ ok: false, lineNumber: 1, fileName: "x.txt", reason: "INVALID_DATE" }],
      });
      expect(vm.acceptedCount).toBe(0);
      expect(vm.rejectedCount).toBe(1);
      expect(vm.totals).toEqual([]);
    });

    it("a file nobody can parse shows up as unsupported", () => {
      const vm = toViewModel(processReports([{ name: "notes.txt", text: "hello world" }]));
      expect(vm.files).toStrictEqual([{ name: "notes.txt", providerLabel: "Unsupported format" }]);
      expect(vm.acceptedCount + vm.rejectedCount).toBe(0);
    });
  });

  describe("end to end on the two real fixtures", () => {
    const vm = toViewModel(
      processReports([
        { name: "firstFile.txt", text: firstFileText },
        { name: "secondFile.txt", text: secondFileText },
      ]),
    );

    it("lists both files with their provider labels", () => {
      expect(vm.files).toStrictEqual([
        { name: "firstFile.txt", providerLabel: "First Provider" },
        { name: "secondFile.txt", providerLabel: "Second Provider" },
      ]);
    });

    it("has 20 accepted and 22 rejected lines", () => {
      expect(vm.acceptedCount).toBe(20);
      expect(vm.rejectedCount).toBe(22);
      expect(vm.acceptedRows).toHaveLength(20);
      expect(vm.rejectedRows).toHaveLength(22);
    });

    it("has the right totals per currency, EGP first", () => {
      expect(vm.totals.map((t) => [t.currency, clean(t.text)])).toEqual([
        ["EGP", "EGP 9,014.88"],
        ["KWD", "KWD 2.500"],
      ]);
    });

    it("every accepted id is unique (safe as a React key)", () => {
      expect(new Set(vm.acceptedRows.map((r) => r.id)).size).toBe(20);
    });

    it("no rejected row shows an internal code", () => {
      for (const row of vm.rejectedRows) {
        expect(row.reason).not.toMatch(/_/);
        expect(row.reason.trim()).not.toBe("");
      }
    });

    it("every amount shown carries its currency code", () => {
      for (const row of vm.acceptedRows) {
        expect(row.amount).toMatch(/^(EGP|KWD)\s/);
      }
    });
  });
});
