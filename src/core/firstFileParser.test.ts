import { firstFileParser } from "./firstFileParser";
import firstFileText from "../fixtures/firstFile.txt?raw";
import secondFileText from "../fixtures/secondFile.txt?raw";

import { describe, it, expect } from "vitest";

// ---------- helpers ----------
const FILE_NAME = "a.txt";
const HEADER = "firstFile\r\nref;name;course;date;amount;currency";

/** Builds a full file (header + columns line + the given data lines) and parses it. */
const parseLines = (...dataLines: string[]) =>
  firstFileParser.parse([HEADER, ...dataLines].join("\r\n"), FILE_NAME);

/** The first data line is always line 3 (line 1 = header, line 2 = columns). */
const missingFieldsAt = (lineNumber: number) => ({
  ok: false,
  lineNumber,
  fileName: FILE_NAME,
  reason: "MISSING_FIELDS",
});

const invalidDateAt = (lineNumber: number) => ({
  ok: false,
  lineNumber,
  fileName: FILE_NAME,
  reason: "INVALID_DATE",
});

const lineWithDate = (date: string) =>
  `FF-001;omar;typescript;${date};425,75;EGP`;

const lineWithAmount = (amount: string, currency = "EGP", ref = "FF-001") =>
  `${ref};omar;typescript;2026-11-05;${amount};${currency}`;

const rejectedAt = (reason: string, lineNumber: number) => ({
  ok: false,
  lineNumber,
  fileName: FILE_NAME,
  reason,
});

/** A valid line for the given ref; other fields can be overridden to vary it. */
const lineWithRef = (ref: string, name = "omar", amount = "425,75") =>
  `${ref};${name};typescript;2026-11-05;${amount};EGP`;

describe("firstFileParser", () => {
  describe("accepted headers", () => {
    it("recognizes its own fixture", () => {
      const firstLine = firstFileText.split(/\r?\n/)[0] ?? "";
      expect(firstFileParser.canParse(firstLine)).toBe(true);
    });
    it.each([
      ["first_file"],
      ["first file"],
      ["firstfile"],
      ["FIRST_FILE"],
      ["   firstfile   "],
      ["First File"],
      ["FirstFile"],
      ["firstFile"],
      ["firstFile\r"],
    ])("accepts %j", (input) => {
      expect(firstFileParser.canParse(input)).toBe(true);
    });
  });

  describe("rejected headers", () => {
    it("rejects other files", () => {
      const firstLine = secondFileText.split(/\r?\n/)[0] ?? "";
      expect(firstFileParser.canParse(firstLine)).toBe(false);
    });
    it.each([["second_file"], ["first_filetest"], ["testfirstfile"], [""]])(
      "rejects %j",
      (input) => {
        expect(firstFileParser.canParse(input)).toBe(false);
      },
    );
  });

  describe("parsing", () => {
    describe("valid lines", () => {
      it("accepts a valid line and maps every field", () => {
        expect(
          parseLines("FF-001;omar hassan;typescript;2026-11-05;425,75;EGP"),
        ).toEqual([
          {
            ok: true,
            data: {
              type: "firstFile",
              ref: "FF-001",
              name: "omar hassan",
              course: "typescript",
              date: "2026-11-05",
              amountMinor: 42575,
              currency: "EGP",
            },
          },
        ]);
      });

      it("trims spaces around every field", () => {
        expect(
          parseLines(
            "  FF-001 ; omar ; typescript ; 2026-11-05 ; 425,75 ; EGP  ",
          ),
        ).toEqual([
          {
            ok: true,
            data: {
              type: "firstFile",
              ref: "FF-001",
              name: "omar",
              course: "typescript",
              date: "2026-11-05",
              amountMinor: 42575,
              currency: "EGP",
            },
          },
        ]);
      });

      it("returns one result per data line, in file order", () => {
        const results = parseLines(
          "FF-001;omar;typescript;2026-11-05;425,75;EGP",
          "FF-002;sara;nextjs;2026-10-18;1200,00;EGP",
        );
        expect(results).toHaveLength(2);
        expect(results.map((r) => r.ok && r.data.ref)).toEqual([
          "FF-001",
          "FF-002",
        ]);
      });

      it("accepts a leap-day date in a leap year", () => {
        expect(parseLines(lineWithDate("2028-02-29"))).toEqual([
          expect.objectContaining({ ok: true }),
        ]);
      });
    });

    describe("file structure", () => {
      it("returns an empty array for a file with only the header", () => {
        expect(parseLines()).toEqual([]);
      });

      it("ignores blank lines and keeps real line numbers", () => {
        const results = parseLines(
          "FF-001;omar;typescript;2026-11-05;425,75;EGP", // line 3
          "", //                                             line 4 (blank)
          "FF-002;sara;typescript;2026-11-05;425,75", //      line 5 (5 fields)
        );
        expect(results).toHaveLength(2);
        expect(results[0]).toMatchObject({ ok: true });
        expect(results[1]).toEqual(missingFieldsAt(5));
      });

      it("ignores a trailing blank line at the end of the file", () => {
        const text = `${HEADER}\r\nFF-001;omar;typescript;2026-11-05;425,75;EGP\r\n\r\n`;
        expect(firstFileParser.parse(text, FILE_NAME)).toHaveLength(1);
      });

      it("works with LF line endings as well as CRLF", () => {
        const text = [
          "firstFile",
          "ref;name;course;date;amount;currency",
          "FF-001;omar;typescript;2026-11-05;425,75;EGP",
        ].join("\n");
        expect(firstFileParser.parse(text, FILE_NAME)).toHaveLength(1);
      });

      it("reports the file name it was given on rejected lines", () => {
        const text = `${HEADER}\r\nbroken line`;
        expect(firstFileParser.parse(text, "november.txt")).toEqual([
          { ...missingFieldsAt(3), fileName: "november.txt" },
        ]);
      });
    });

    describe("MISSING_FIELDS", () => {
      it.each([
        ["empty name", "FF-001;;typescript;2026-11-05;425,75;EGP"],
        ["whitespace-only name", "FF-001;   ;typescript;2026-11-05;425,75;EGP"],
        ["empty ref", ";omar;typescript;2026-11-05;425,75;EGP"],
        ["empty course", "FF-001;omar;;2026-11-05;425,75;EGP"],
        ["empty date", "FF-001;omar;typescript;;425,75;EGP"],
        ["empty amount", "FF-001;omar;typescript;2026-11-05;;EGP"],
        ["empty currency", "FF-001;omar;typescript;2026-11-05;425,75;"],
        ["5 fields", "FF-001;omar;typescript;2026-11-05;425,75"],
        ["7 fields", "FF-001;omar;typescript;2026-11-05;425,75;EGP;extra"],
        ["a single word", "garbage"],
      ])("rejects a line with %s", (_label, line) => {
        expect(parseLines(line)).toEqual([missingFieldsAt(3)]);
      });

      it("rejects only the broken line and keeps the good ones", () => {
        const results = parseLines(
          "FF-001;omar;typescript;2026-11-05;425,75;EGP",
          "FF-002;;typescript;2026-11-05;425,75;EGP",
          "FF-003;sara;typescript;2026-11-05;425,75;EGP",
        );
        expect(results).toHaveLength(3);
        expect(results.map((r) => r.ok)).toEqual([true, false, true]);
        expect(results[1]).toEqual(missingFieldsAt(4));
      });
    });

    describe("INVALID_DATE", () => {
      it.each([
        ["a day that does not exist in February", "2026-02-30"],
        ["29 Feb in a non-leap year", "2026-02-29"],
        ["month 13", "2026-13-01"],
        ["month 00", "2026-00-10"],
        ["day 32", "2026-11-32"],
        ["day 33", "2026-11-33"],
        ["day 00", "2026-11-00"],
        ["31st of a 30-day month", "2026-04-31"],
        ["slashes instead of dashes", "05/11/2026"],
        ["month and day without leading zeros", "2026-1-5"],
        ["a missing dash", "2026-1105"],
        ["letters", "abcd-ef-gh"],
        ["a date with a time part", "2026-11-05T10:00"],
      ])("rejects %s (%s)", (_label, date) => {
        expect(parseLines(lineWithDate(date))).toEqual([invalidDateAt(3)]);
      });

      it("keeps the line number of the bad date correct", () => {
        const results = parseLines(
          lineWithDate("2026-11-05"),
          lineWithDate("2026-02-30"),
        );
        expect(results[1]).toEqual(invalidDateAt(4));
      });
    });

    describe("check order", () => {
      it("reports MISSING_FIELDS before INVALID_DATE", () => {
        // empty name AND an impossible date
        expect(parseLines("FF-001;;typescript;2026-02-30;425,75;EGP")).toEqual([
          missingFieldsAt(3),
        ]);
      });
    });

    describe("UNSUPPORTED_CURRENCY", () => {
      it.each([
        ["USD"],
        ["ss"],
        ["EG"], // looks like EGP but is not a currency
        ["KW"], // looks like KWD but is not a currency
        ["egp"], // decision: currency codes are case-sensitive
        ["Egp"],
        ["EGP2"],
        // names every plain object inherits: must NOT count as currencies
        ["constructor"],
        ["toString"],
        ["hasOwnProperty"],
        ["__proto__"],
      ])("rejects the currency %j", (currency) => {
        expect(parseLines(lineWithAmount("425,75", currency))).toEqual([
          rejectedAt("UNSUPPORTED_CURRENCY", 3),
        ]);
      });
    });

    describe("UNSUPPORTED_REFUND", () => {
      it.each([
        ["-425,75"],
        ["-0,00"],
        ["-150"], // no comma, still a refund
        ["-1,250"],
        ["-abc"], // decision: a leading "-" is reported as a refund first
      ])("rejects the negative amount %j", (amount) => {
        expect(parseLines(lineWithAmount(amount))).toEqual([
          rejectedAt("UNSUPPORTED_REFUND", 3),
        ]);
      });
    });

    describe("INVALID_AMOUNT", () => {
      it.each([
        ["abc", "EGP"],
        ["12a,50", "EGP"],
        ["425,750", "EGP"], // 3 fraction digits for a 2-digit currency
        ["1,250", "EGP"],
        ["12,345", "EGP"],
        ["1,2500", "KWD"], // 4 fraction digits for a 3-digit currency
        ["250.50", "EGP"], // dot instead of comma
        ["80", "EGP"], // no decimal comma at all
        ["2500", "EGP"],
        ["425,", "EGP"],
        [",50", "EGP"],
        ["1,2,3", "EGP"],
        ["1e3,00", "EGP"],
        ["0x1,00", "EGP"],
        ["+5,00", "EGP"],
      ] as [string, string][])(
        "rejects the amount %j with %s",
        (amount, currency) => {
          expect(parseLines(lineWithAmount(amount, currency))).toEqual([
            rejectedAt("INVALID_AMOUNT", 3),
          ]);
        },
      );
    });

    describe("accepted amounts (converted to minor units)", () => {
      it.each([
        ["425,75", "EGP", 42575],
        ["1200,00", "EGP", 120000],
        ["0,29", "EGP", 29],
        ["100,5", "EGP", 10050], // one fraction digit is padded with a zero
        ["425,7", "EGP", 42570],
        ["0,00", "EGP", 0], // decision: a zero amount is accepted
        ["1,250", "KWD", 1250], // KWD has 3 fraction digits
        ["425,75", "KWD", 425750],
        ["425,7", "KWD", 425700],
        ["0,000", "KWD", 0],
      ])("converts %j %s to %i", (amount, currency, expectedMinor) => {
        expect(parseLines(lineWithAmount(amount, currency))).toEqual([
          expect.objectContaining({
            ok: true,
            data: expect.objectContaining({
              amountMinor: expectedMinor,
              currency,
            }),
          }),
        ]);
      });

      it("never produces a fractional or NaN amount", () => {
        const [result] = parseLines(lineWithAmount("425,75", "EGP"));
        expect(result?.ok && Number.isInteger(result.data.amountMinor)).toBe(
          true,
        );
      });
    });

    describe("check order (currency, refund, amount)", () => {
      it("reports INVALID_DATE before a bad currency or amount", () => {
        expect(parseLines("FF-001;omar;typescript;2026-02-30;abc;USD")).toEqual(
          [invalidDateAt(3)],
        );
      });

      it("reports UNSUPPORTED_CURRENCY before an invalid amount", () => {
        expect(parseLines(lineWithAmount("abc", "USD"))).toEqual([
          rejectedAt("UNSUPPORTED_CURRENCY", 3),
        ]);
      });

      it("reports UNSUPPORTED_CURRENCY before UNSUPPORTED_REFUND", () => {
        expect(parseLines(lineWithAmount("-425,75", "USD"))).toEqual([
          rejectedAt("UNSUPPORTED_CURRENCY", 3),
        ]);
      });

      it("reports UNSUPPORTED_REFUND before INVALID_AMOUNT", () => {
        expect(parseLines(lineWithAmount("-425,750"))).toEqual([
          rejectedAt("UNSUPPORTED_REFUND", 3),
        ]);
      });
    });

    describe("mixed files", () => {
      it("keeps good lines and explains every bad one with its line number", () => {
        const results = parseLines(
          lineWithAmount("425,75", "EGP", "FF-001"), //  line 3  accepted
          lineWithAmount("425,75", "USD", "FF-002"), //  line 4  UNSUPPORTED_CURRENCY
          lineWithAmount("-10,00", "EGP", "FF-003"), //  line 5  UNSUPPORTED_REFUND
          lineWithAmount("1,250", "KWD", "FF-004"), //   line 6  accepted
          lineWithAmount("abc", "EGP", "FF-005"), //     line 7  INVALID_AMOUNT
        );

        expect(results.map((r) => (r.ok ? "ok" : r.reason))).toEqual([
          "ok",
          "UNSUPPORTED_CURRENCY",
          "UNSUPPORTED_REFUND",
          "ok",
          "INVALID_AMOUNT",
        ]);
        expect(results.map((r) => (r.ok ? null : r.lineNumber))).toEqual([
          null,
          4,
          5,
          null,
          7,
        ]);
      });
    });

    describe("DUPLICATE", () => {
      it("accepts the first occurrence and rejects the second", () => {
        const results = parseLines(
          lineWithRef("FF-001"), // line 3
          lineWithRef("FF-001"), // line 4
        );
        expect(results).toHaveLength(2);
        expect(results[0]).toMatchObject({ ok: true });
        expect(results[1]).toEqual(rejectedAt("DUPLICATE", 4));
      });

      it("rejects every later occurrence, not only the second", () => {
        const results = parseLines(
          lineWithRef("FF-001"), // line 3  accepted
          lineWithRef("FF-001"), // line 4  duplicate
          lineWithRef("FF-001"), // line 5  duplicate
        );
        expect(results.map((r) => (r.ok ? "ok" : r.reason))).toEqual([
          "ok",
          "DUPLICATE",
          "DUPLICATE",
        ]);
        expect(results.map((r) => (r.ok ? null : r.lineNumber))).toEqual([
          null,
          4,
          5,
        ]);
      });

      it("accepts different refs", () => {
        const results = parseLines(
          lineWithRef("FF-001"),
          lineWithRef("FF-002"),
        );
        expect(results.map((r) => r.ok)).toEqual([true, true]);
      });

      it("keeps accepted lines that come between duplicates", () => {
        const results = parseLines(
          lineWithRef("FF-001"),
          lineWithRef("FF-002"),
          lineWithRef("FF-001"),
          lineWithRef("FF-003"),
        );
        expect(results.map((r) => (r.ok ? r.data.ref : r.reason))).toEqual([
          "FF-001",
          "FF-002",
          "DUPLICATE",
          "FF-003",
        ]);
      });

      it("decides by ref only, even when the other fields are different", () => {
        const results = parseLines(
          lineWithRef("FF-001", "omar", "425,75"),
          lineWithRef("FF-001", "sara", "10,00"),
        );
        expect(results[1]).toEqual(rejectedAt("DUPLICATE", 4));
      });

      it("ignores spaces around the ref", () => {
        const results = parseLines(
          lineWithRef("FF-001"),
          lineWithRef("  FF-001  "),
        );
        expect(results[1]).toEqual(rejectedAt("DUPLICATE", 4));
      });

      it("treats refs that differ only by letter case as different ids", () => {
        // decision: refs are case-sensitive
        const results = parseLines(
          lineWithRef("FF-001"),
          lineWithRef("ff-001"),
        );
        expect(results.map((r) => r.ok)).toEqual([true, true]);
      });

      it("does not count blank lines when numbering a duplicate", () => {
        const results = parseLines(
          lineWithRef("FF-001"), // line 3
          "", //                   line 4 (blank)
          lineWithRef("FF-001"), // line 5
        );
        expect(results[1]).toEqual(rejectedAt("DUPLICATE", 5));
      });

      describe("a rejected line does not 'use up' its ref", () => {
        it.each([
          ["MISSING_FIELDS", "FF-001;;typescript;2026-11-05;425,75;EGP"],
          ["INVALID_DATE", "FF-001;omar;typescript;2026-02-30;425,75;EGP"],
          ["UNSUPPORTED_CURRENCY", "FF-001;omar;typescript;2026-11-05;425,75;USD"],
          ["UNSUPPORTED_REFUND", "FF-001;omar;typescript;2026-11-05;-425,75;EGP"],
          ["INVALID_AMOUNT", "FF-001;omar;typescript;2026-11-05;abc;EGP"],
        ])("first line rejected with %s, later valid line is accepted", (reason, badLine) => {
          const results = parseLines(badLine, lineWithRef("FF-001"));
          expect(results[0]).toEqual(rejectedAt(reason, 3));
          expect(results[1]).toMatchObject({ ok: true });
        });
      });

      describe("check order: DUPLICATE is the last check", () => {
        it.each([
          ["INVALID_DATE", "FF-001;omar;typescript;2026-02-30;425,75;EGP"],
          ["UNSUPPORTED_CURRENCY", "FF-001;omar;typescript;2026-11-05;425,75;USD"],
          ["UNSUPPORTED_REFUND", "FF-001;omar;typescript;2026-11-05;-1,00;EGP"],
          ["INVALID_AMOUNT", "FF-001;omar;typescript;2026-11-05;abc;EGP"],
        ])("a repeated ref with a bad line reports %s, not DUPLICATE", (reason, badLine) => {
          const results = parseLines(lineWithRef("FF-001"), badLine);
          expect(results[1]).toEqual(rejectedAt(reason, 4));
        });
      });

      describe("scope: one file at a time", () => {
        it("gives the same result when the same text is parsed twice", () => {
          const text = [HEADER, lineWithRef("FF-001")].join("\r\n");
          const first = firstFileParser.parse(text, FILE_NAME);
          const second = firstFileParser.parse(text, FILE_NAME);
          expect(second).toEqual(first);
          expect(second[0]).toMatchObject({ ok: true });
        });

        it("does not remember refs from a previous file", () => {
          parseLines(lineWithRef("FF-777")); // an earlier, unrelated file
          const results = parseLines(lineWithRef("FF-777"));
          expect(results[0]).toMatchObject({ ok: true });
        });
      });

      describe("shared set of refs (a ref seen in an earlier file)", () => {
        const FILE_A = "a.txt";
        const FILE_B = "b.txt";
        const fileText = (...dataLines: string[]) =>
          [HEADER, ...dataLines].join("\r\n");

        it("rejects, with its own file name and line number, a ref the set already holds", () => {
          const seen = new Set<string>();
          const text = fileText(lineWithRef("FF-001"));

          const first = firstFileParser.parse(text, FILE_A, seen);
          const second = firstFileParser.parse(text, FILE_B, seen);

          expect(first[0]).toMatchObject({ ok: true });
          expect(second).toEqual([
            { ok: false, lineNumber: 3, fileName: FILE_B, reason: "DUPLICATE" },
          ]);
        });

        it("fills the set with every accepted ref", () => {
          const seen = new Set<string>();
          firstFileParser.parse(
            fileText(lineWithRef("FF-001"), lineWithRef("FF-002")),
            FILE_A,
            seen,
          );
          expect([...seen].sort()).toEqual(["FF-001", "FF-002"]);
        });

        it("does not put rejected lines' refs into the set", () => {
          const seen = new Set<string>();
          firstFileParser.parse(
            fileText(
              "FF-001;;typescript;2026-11-05;425,75;EGP", // MISSING_FIELDS
              "FF-002;omar;typescript;2026-02-30;425,75;EGP", // INVALID_DATE
              lineWithRef("FF-003"), // accepted
            ),
            FILE_A,
            seen,
          );
          expect([...seen]).toEqual(["FF-003"]);
        });

        it("accepts a new ref in the second file and keeps counting duplicates there", () => {
          const seen = new Set<string>();
          firstFileParser.parse(fileText(lineWithRef("FF-001")), FILE_A, seen);
          const second = firstFileParser.parse(
            fileText(
              lineWithRef("FF-001"), // duplicate of file A
              lineWithRef("FF-002"), // new
              lineWithRef("FF-002"), // duplicate inside file B
            ),
            FILE_B,
            seen,
          );
          expect(second.map((r) => (r.ok ? "ok" : r.reason))).toEqual([
            "DUPLICATE",
            "ok",
            "DUPLICATE",
          ]);
        });

        it("the whole second copy of the same file is rejected, so totals are not doubled", () => {
          const seen = new Set<string>();
          const text = fileText(
            lineWithRef("FF-001"),
            lineWithRef("FF-002"),
            lineWithRef("FF-003"),
          );
          firstFileParser.parse(text, FILE_A, seen);
          const copy = firstFileParser.parse(text, FILE_B, seen);
          expect(copy.every((r) => !r.ok && r.reason === "DUPLICATE")).toBe(true);
        });

        it("the real fixture uploaded twice: second copy accepts nothing new", () => {
          const seen = new Set<string>();
          const first = firstFileParser.parse(firstFileText, "one.txt", seen);
          const copy = firstFileParser.parse(firstFileText, "two.txt", seen);
          expect(first.filter((r) => r.ok)).toHaveLength(9);
          expect(copy.filter((r) => r.ok)).toHaveLength(0);
          expect(copy).toHaveLength(21);
        });

        it("without a set, every call starts from an empty one (old behaviour)", () => {
          const text = fileText(lineWithRef("FF-001"));
          expect(firstFileParser.parse(text, FILE_A)[0]).toMatchObject({ ok: true });
          expect(firstFileParser.parse(text, FILE_B)[0]).toMatchObject({ ok: true });
        });

        it("two different sets are independent of each other", () => {
          const text = fileText(lineWithRef("FF-001"));
          firstFileParser.parse(text, FILE_A, new Set<string>());
          const result = firstFileParser.parse(text, FILE_B, new Set<string>());
          expect(result[0]).toMatchObject({ ok: true });
        });
      });
    });

    describe("full firstFile.txt fixture", () => {
      // Expected values were counted by hand from src/fixtures/firstFile.txt
      // (21 data lines, file lines 3..23), NOT copied from the parser output.
      const results = firstFileParser.parse(firstFileText, "firstFile.txt");
      const accepted = results.flatMap((r) => (r.ok ? [r.data] : []));
      const rejected = results.flatMap((r) => (r.ok ? [] : [r]));

      it("returns one result per data line", () => {
        expect(results).toHaveLength(21);
        expect(accepted).toHaveLength(9);
        expect(rejected).toHaveLength(12);
      });

      it("counts rejected lines per reason", () => {
        const countsByReason: Record<string, number> = {};
        for (const r of rejected) {
          countsByReason[r.reason] = (countsByReason[r.reason] ?? 0) + 1;
        }
        expect(countsByReason).toEqual({
          MISSING_FIELDS: 3, //          lines 14, 21, 22
          INVALID_DATE: 2, //            lines 11, 17
          UNSUPPORTED_CURRENCY: 1, //    line 9
          UNSUPPORTED_REFUND: 1, //      line 13
          INVALID_AMOUNT: 4, //          lines 12, 16, 18, 19
          DUPLICATE: 1, //               line 7
        });
      });

      it("reports the right reason on the right file line", () => {
        expect(rejected.map((r) => [r.lineNumber, r.reason])).toEqual([
          [7, "DUPLICATE"],
          [9, "UNSUPPORTED_CURRENCY"],
          [11, "INVALID_DATE"],
          [12, "INVALID_AMOUNT"],
          [13, "UNSUPPORTED_REFUND"],
          [14, "MISSING_FIELDS"],
          [16, "INVALID_AMOUNT"],
          [17, "INVALID_DATE"],
          [18, "INVALID_AMOUNT"],
          [19, "INVALID_AMOUNT"],
          [21, "MISSING_FIELDS"],
          [22, "MISSING_FIELDS"],
        ]);
        expect(rejected.every((r) => r.fileName === "firstFile.txt")).toBe(true);
      });

      it("accepts the right refs, with amounts in minor units", () => {
        expect(accepted.map((d) => [d.ref, d.amountMinor, d.currency])).toEqual([
          ["FF-001", 42575, "EGP"],
          ["FF-002", 120000, "EGP"],
          ["FF-003", 68050, "EGP"],
          ["FF-004", 29999, "EGP"], //  the first FF-004 wins
          ["FF-006", 17500, "EGP"],
          ["FF-008", 56040, "EGP"],
          ["FF-013", 1250, "KWD"],
          ["FF-018", 9990, "EGP"], //   spaces around fields are trimmed
          ["FF-021", 0, "EGP"],
        ]);
      });

      it("sums to the expected total per currency", () => {
        const totals: Record<string, number> = {};
        for (const d of accepted) {
          totals[d.currency] = (totals[d.currency] ?? 0) + d.amountMinor;
        }
        expect(totals).toEqual({ EGP: 344154, KWD: 1250 });
      });
    });
  });
});
