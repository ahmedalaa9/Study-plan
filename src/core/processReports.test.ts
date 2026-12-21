import { processReports } from "./processReports";
import firstFileText from "../fixtures/firstFile.txt?raw";
import secondFileText from "../fixtures/secondFile.txt?raw";

import { describe, it, expect } from "vitest";

// ---------- helpers ----------
const FF_HEADER = "firstFile\r\nref;name;course;date;amount;currency";
const SF_HEADER = "secondFile\r\nref|name|course|dateamount|currency";

/** A small firstFile text from the given data lines. */
const ff = (...dataLines: string[]) => [FF_HEADER, ...dataLines].join("\r\n");
/** A small secondFile text from the given data lines. */
const sf = (...dataLines: string[]) => [SF_HEADER, ...dataLines].join("\r\n");

/** One valid firstFile data line. */
const ffLine = (ref: string, amount: string, currency = "EGP") =>
  `${ref};omar;typescript;2026-11-05;${amount};${currency}`;
/** One valid secondFile data line (amount already in minor units, 8 digits). */
const sfLine = (ref: string, minor: string, currency = "EGP") =>
  `${ref}|omar|typescript|20261105${minor}|${currency}`;

describe("processReports", () => {
  describe("empty input", () => {
    it("returns an empty summary for an empty list", () => {
      expect(processReports([])).toEqual({
        acceptedLines: [],
        totals: {},
        files: [],
        rejectedLines: [],
      });
    });
  });

  describe("one file", () => {
    it("records the provider and the accepted line of a firstFile", () => {
      const summary = processReports([
        { name: "a.txt", text: ff(ffLine("FF-001", "425,75")) },
      ]);

      expect(summary.files).toEqual([{ name: "a.txt", provider: "firstFile" }]);
      expect(summary.rejectedLines).toEqual([]);
      expect(summary.acceptedLines).toEqual([
        {
          type: "firstFile",
          ref: "FF-001",
          name: "omar",
          course: "typescript",
          date: "2026-11-05",
          amountMinor: 42575,
          currency: "EGP",
        },
      ]);
      expect(summary.totals).toEqual({ EGP: 42575 });
    });

    it("records the provider of a secondFile", () => {
      const summary = processReports([
        { name: "b.txt", text: sf(sfLine("SF-001", "00042575")) },
      ]);
      expect(summary.files).toEqual([{ name: "b.txt", provider: "secondFile" }]);
      expect(summary.totals).toEqual({ EGP: 42575 });
    });

    it("sends rejected lines to rejectedLines with the file name and line number", () => {
      const summary = processReports([
        {
          name: "a.txt",
          text: ff(
            ffLine("FF-001", "425,75"), // line 3 accepted
            ffLine("FF-002", "10,00", "USD"), // line 4 rejected
          ),
        },
      ]);
      expect(summary.acceptedLines).toHaveLength(1);
      expect(summary.rejectedLines).toEqual([
        {
          ok: false,
          lineNumber: 4,
          fileName: "a.txt",
          reason: "UNSUPPORTED_CURRENCY",
        },
      ]);
    });
  });

  describe("totals", () => {
    it("sums the amounts of the same currency", () => {
      const summary = processReports([
        {
          name: "a.txt",
          text: ff(
            ffLine("FF-001", "100,00"),
            ffLine("FF-002", "25,50"),
            ffLine("FF-003", "0,25"),
          ),
        },
      ]);
      expect(summary.totals).toEqual({ EGP: 12575 });
    });

    it("keeps each currency in its own total (never mixes minor units)", () => {
      const summary = processReports([
        {
          name: "a.txt",
          text: ff(
            ffLine("FF-001", "100,00", "EGP"),
            ffLine("FF-002", "1,250", "KWD"),
            ffLine("FF-003", "25,00", "EGP"),
          ),
        },
      ]);
      expect(summary.totals).toEqual({ EGP: 12500, KWD: 1250 });
    });

    it("does not count rejected lines in the totals", () => {
      const summary = processReports([
        {
          name: "a.txt",
          text: ff(
            ffLine("FF-001", "100,00"),
            ffLine("FF-002", "999,00", "USD"), // unsupported currency
            ffLine("FF-003", "-50,00"), // refund
            ffLine("FF-004", "abc"), // invalid amount
          ),
        },
      ]);
      expect(summary.totals).toEqual({ EGP: 10000 });
    });

    it("has no entry for a currency that has no accepted line", () => {
      const summary = processReports([
        { name: "a.txt", text: ff(ffLine("FF-001", "10,00", "USD")) },
      ]);
      expect(summary.totals).toEqual({});
    });

    it("never produces NaN or a non-finite value", () => {
      const summary = processReports([
        { name: "a.txt", text: firstFileText },
        { name: "b.txt", text: secondFileText },
      ]);
      const values = Object.values(summary.totals);
      expect(values.length).toBeGreaterThan(0);
      expect(values.every((v) => Number.isInteger(v))).toBe(true);
    });

    it("keeps a currency whose accepted lines are all zero, with total 0", () => {
      const summary = processReports([
        { name: "a.txt", text: ff(ffLine("FF-001", "0,00")) },
      ]);
      expect(summary.totals).toEqual({ EGP: 0 });
    });
  });

  describe("several files", () => {
    it("combines accepted lines and totals of a firstFile and a secondFile", () => {
      const summary = processReports([
        { name: "a.txt", text: ff(ffLine("FF-001", "100,00")) },
        { name: "b.txt", text: sf(sfLine("SF-001", "00002500")) },
      ]);
      expect(summary.acceptedLines.map((l) => l.ref)).toEqual([
        "FF-001",
        "SF-001",
      ]);
      expect(summary.totals).toEqual({ EGP: 12500 });
    });

    it("lists the files in the same order as the input", () => {
      const summary = processReports([
        { name: "z.txt", text: sf(sfLine("SF-001", "00000100")) },
        { name: "a.txt", text: ff(ffLine("FF-001", "1,00")) },
        { name: "m.txt", text: sf(sfLine("SF-002", "00000100")) },
      ]);
      expect(summary.files).toEqual([
        { name: "z.txt", provider: "secondFile" },
        { name: "a.txt", provider: "firstFile" },
        { name: "m.txt", provider: "secondFile" },
      ]);
    });

    it("puts each rejected line under the name of its own file", () => {
      const summary = processReports([
        { name: "a.txt", text: ff(ffLine("FF-001", "1,00", "USD")) },
        { name: "b.txt", text: sf(sfLine("SF-001", "00000100", "USD")) },
      ]);
      expect(summary.rejectedLines.map((r) => r.fileName)).toEqual([
        "a.txt",
        "b.txt",
      ]);
    });
  });

  describe("unknown files", () => {
    it("lists an unknown file with provider null and reads nothing from it", () => {
      const summary = processReports([
        { name: "x.txt", text: "thirdFile\r\nsome;data;here" },
      ]);
      expect(summary).toEqual({
        acceptedLines: [],
        totals: {},
        files: [{ name: "x.txt", provider: null }],
        rejectedLines: [],
      });
    });

    it.each([
      ["an empty text", ""],
      ["only blank lines", "\r\n  \r\n"],
      ["a data line with no header", ffLine("FF-001", "10,00")],
    ])("treats %s as an unknown file", (_title, text) => {
      const summary = processReports([{ name: "x.txt", text }]);
      expect(summary.files).toEqual([{ name: "x.txt", provider: null }]);
      expect(summary.acceptedLines).toEqual([]);
      expect(summary.rejectedLines).toEqual([]);
    });

    it("still processes the valid files around an unknown one", () => {
      const summary = processReports([
        { name: "a.txt", text: ff(ffLine("FF-001", "100,00")) },
        { name: "x.txt", text: "thirdFile\r\nnope" },
        { name: "b.txt", text: sf(sfLine("SF-001", "00002500")) },
      ]);
      expect(summary.files).toEqual([
        { name: "a.txt", provider: "firstFile" },
        { name: "x.txt", provider: null },
        { name: "b.txt", provider: "secondFile" },
      ]);
      expect(summary.totals).toEqual({ EGP: 12500 });
    });
  });

  describe("duplicates across files (decision: per line, by ref, first file wins)", () => {
    it("rejects a ref already accepted in an earlier file, under the later file's name", () => {
      const summary = processReports([
        { name: "first.txt", text: ff(ffLine("FF-001", "100,00")) },
        { name: "second.txt", text: ff(ffLine("FF-001", "999,00")) },
      ]);
      expect(summary.acceptedLines).toHaveLength(1);
      expect(summary.acceptedLines[0]?.amountMinor).toBe(10000); // first wins
      expect(summary.rejectedLines).toEqual([
        {
          ok: false,
          lineNumber: 3,
          fileName: "second.txt",
          reason: "DUPLICATE",
        },
      ]);
      expect(summary.totals).toEqual({ EGP: 10000 });
    });

    it("the same file uploaded twice is not counted twice", () => {
      const once = processReports([{ name: "a.txt", text: firstFileText }]);
      const twice = processReports([
        { name: "a.txt", text: firstFileText },
        { name: "a-copy.txt", text: firstFileText },
      ]);

      expect(twice.totals).toEqual(once.totals);
      expect(twice.acceptedLines).toEqual(once.acceptedLines);
      // The copy has 21 data lines and none of them is accepted:
      //  - the 9 lines accepted in the first file are now DUPLICATE;
      //  - the 12 lines that were already rejected keep their own reason
      //    (one of them is the in-file DUPLICATE of FF-004), because
      //    DUPLICATE is the last check.
      const copyRejects = twice.rejectedLines.filter(
        (r) => r.fileName === "a-copy.txt",
      );
      expect(copyRejects).toHaveLength(21);
      expect(copyRejects.filter((r) => r.reason === "DUPLICATE")).toHaveLength(10);
    });

    it("a ref that was rejected in the first file can still be accepted in the second", () => {
      const summary = processReports([
        { name: "a.txt", text: ff(ffLine("FF-001", "abc")) }, // rejected
        { name: "b.txt", text: ff(ffLine("FF-001", "50,00")) }, // accepted
      ]);
      expect(summary.acceptedLines).toHaveLength(1);
      expect(summary.totals).toEqual({ EGP: 5000 });
    });
  });

  describe("no state is kept between calls", () => {
    it("gives the same summary when called twice with the same input", () => {
      const input = [{ name: "a.txt", text: ff(ffLine("FF-001", "10,00")) }];
      expect(processReports(input)).toEqual(processReports(input));
    });

    it("does not remember refs from a previous call", () => {
      processReports([{ name: "a.txt", text: ff(ffLine("FF-777", "10,00")) }]);
      const summary = processReports([
        { name: "a.txt", text: ff(ffLine("FF-777", "10,00")) },
      ]);
      expect(summary.acceptedLines).toHaveLength(1);
      expect(summary.rejectedLines).toEqual([]);
    });

    it("returns a fresh summary object every time", () => {
      const a = processReports([]);
      const b = processReports([]);
      expect(a).not.toBe(b);
      expect(a.totals).not.toBe(b.totals);
    });
  });

  describe("the real fixtures", () => {
    // Expected numbers come from the hand-counted per-file tests:
    // firstFile.txt: 9 accepted / 12 rejected, EGP 344154, KWD 1250
    // secondFile.txt: 11 accepted / 10 rejected, EGP 557334, KWD 1250
    const summary = processReports([
      { name: "firstFile.txt", text: firstFileText },
      { name: "secondFile.txt", text: secondFileText },
    ]);

    it("detects both providers", () => {
      expect(summary.files).toEqual([
        { name: "firstFile.txt", provider: "firstFile" },
        { name: "secondFile.txt", provider: "secondFile" },
      ]);
    });

    it("counts accepted and rejected lines of both files", () => {
      expect(summary.acceptedLines).toHaveLength(20);
      expect(summary.rejectedLines).toHaveLength(22);
    });

    it("sums the totals per currency across both files", () => {
      expect(summary.totals).toEqual({ EGP: 901488, KWD: 2500 });
    });

    it("keeps the rejected lines of each file under its own name", () => {
      const byFile = (name: string) =>
        summary.rejectedLines.filter((r) => r.fileName === name).length;
      expect(byFile("firstFile.txt")).toBe(12);
      expect(byFile("secondFile.txt")).toBe(10);
    });

    it("rejects with the same reasons as when each file is parsed alone", () => {
      const countsByReason: Record<string, number> = {};
      for (const r of summary.rejectedLines) {
        countsByReason[r.reason] = (countsByReason[r.reason] ?? 0) + 1;
      }
      // firstFile: MISSING 3, DATE 2, CURRENCY 1, REFUND 1, AMOUNT 4, DUPLICATE 1
      // secondFile: MISSING 3, DATE 4, CURRENCY 1, REFUND 1, DUPLICATE 1
      expect(countsByReason).toEqual({
        MISSING_FIELDS: 6,
        INVALID_DATE: 6,
        UNSUPPORTED_CURRENCY: 2,
        UNSUPPORTED_REFUND: 2,
        INVALID_AMOUNT: 4,
        DUPLICATE: 2,
      });
    });
  });
});
