import { secondFileParser } from "./secondFileParser";
import secondFileText from "../fixtures/secondFile.txt?raw";

import { describe, it, expect } from "vitest";

// ---------- helpers ----------
const FILE_NAME = "b.txt";
const HEADER = "secondFile\r\nref|name|course|dateamount|currency";

/** Builds a full file (header + columns line + the given data lines) and parses it. */
const parseLines = (...dataLines: string[]) =>
  secondFileParser.parse([HEADER, ...dataLines].join("\r\n"), FILE_NAME);

/** A line with the given "date glued to amount" field and currency. */
const line = (dateAndAmount: string, currency = "EGP", ref = "SF-001") =>
  `${ref}|omar|typescript|${dateAndAmount}|${currency}`;

const rejectedAt = (reason: string, lineNumber: number) => ({
  ok: false,
  lineNumber,
  fileName: FILE_NAME,
  reason,
});

const reasons = (results: ReturnType<typeof parseLines>) =>
  results.map((r) => (r.ok ? "ok" : r.reason));

describe("secondFileParser", () => {
  describe("canParse (header detection)", () => {
    it.each(["secondFile", "second_file", "second file", "SECONDFILE", "  secondFile  "])(
      "accepts the header %j",
      (header) => {
        expect(secondFileParser.canParse(header)).toBe(true);
      },
    );

    it.each([
      "firstFile",
      "",
      "second",
      "secondFile-evil",
      "ref|name|course|dateamount|currency",
    ])("rejects the header %j", (header) => {
      expect(secondFileParser.canParse(header)).toBe(false);
    });

    it("accepts the first line of the real fixture", () => {
      const firstLine = secondFileText.split(/\r?\n/)[0] ?? "";
      expect(secondFileParser.canParse(firstLine)).toBe(true);
    });
  });

  describe("parse", () => {
    it("has the secondFile type", () => {
      expect(secondFileParser.type).toBe("secondFile");
    });

    describe("valid lines", () => {
      it("accepts a valid line, splits date from amount and maps every field", () => {
        expect(
          parseLines("SF-001|omar hassan|typescript|2026110500042575|EGP"),
        ).toEqual([
          {
            ok: true,
            data: {
              type: "secondFile",
              ref: "SF-001",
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
        const [result] = parseLines(
          " SF-001 | omar | typescript | 2026110500042575 | EGP ",
        );
        expect(result).toMatchObject({
          ok: true,
          data: { ref: "SF-001", name: "omar", amountMinor: 42575, currency: "EGP" },
        });
      });

      it("accepts a leap day in a leap year", () => {
        const [result] = parseLines(line("2024022900010000"));
        expect(result).toMatchObject({ ok: true, data: { date: "2024-02-29" } });
      });
    });

    describe("file structure", () => {
      it("skips the header and the columns line", () => {
        expect(parseLines()).toEqual([]);
      });

      it("returns one result per data line, in file order", () => {
        const results = parseLines(
          line("2026110500000100", "EGP", "SF-001"),
          line("2026110500000200", "EGP", "SF-002"),
          line("2026110500000300", "EGP", "SF-003"),
        );
        expect(results.map((r) => (r.ok ? r.data.ref : null))).toEqual([
          "SF-001",
          "SF-002",
          "SF-003",
        ]);
      });

      it("ignores blank lines but still counts them in line numbers", () => {
        const results = parseLines(
          line("2026110500000100", "EGP", "SF-001"), // line 3
          "", //                                         line 4
          line("2026110500000200", "USD", "SF-002"), // line 5
        );
        expect(results).toHaveLength(2);
        expect(results[1]).toEqual(rejectedAt("UNSUPPORTED_CURRENCY", 5));
      });

      it("works with LF line endings as well as CRLF", () => {
        const text = [
          "secondFile",
          "ref|name|course|dateamount|currency",
          line("2026110500000100"),
        ].join("\n");
        expect(secondFileParser.parse(text, FILE_NAME)).toHaveLength(1);
      });

      it("puts the file name on rejected lines", () => {
        const [result] = parseLines(line("2026110500000100", "USD"));
        expect(result).toMatchObject({ ok: false, fileName: FILE_NAME });
      });
    });

    describe("MISSING_FIELDS", () => {
      it.each([
        ["too few fields", "SF-001|omar|typescript|2026110500000100"],
        ["too many fields", "SF-001|omar|typescript|2026110500000100|EGP|extra"],
        ["empty ref", "|omar|typescript|2026110500000100|EGP"],
        ["empty name", "SF-001||typescript|2026110500000100|EGP"],
        ["empty course", "SF-001|omar||2026110500000100|EGP"],
        ["empty date+amount", "SF-001|omar|typescript||EGP"],
        ["empty currency", "SF-001|omar|typescript|2026110500000100|"],
        ["spaces only in a field", "SF-001|   |typescript|2026110500000100|EGP"],
        ["no separators at all", "just some text"],
      ])("rejects: %s", (_title, text) => {
        expect(parseLines(text)).toEqual([rejectedAt("MISSING_FIELDS", 3)]);
      });

      it("is checked before the date (bad date + missing name)", () => {
        expect(parseLines("SF-001||b|2026133200010000|EGP")).toEqual([
          rejectedAt("MISSING_FIELDS", 3),
        ]);
      });
    });

    describe("INVALID_DATE", () => {
      it.each([
        ["only 8 chars (no amount)", "20260904"],
        ["too short", "202611"],
        ["month 13", "2026133200010000"],
        ["month 00", "2026003200010000"],
        ["day 00", "2026110000010000"],
        ["Feb 30", "2026023000030000"],
        ["Apr 31", "2026043100010000"],
        ["Feb 29 in a non-leap year", "2025022900010000"],
        ["letters in the date", "abcdefgh00010000"],
        ["dash inside the date part", "2026-1105001234"],
      ])("rejects: %s", (_title, dateAndAmount) => {
        expect(parseLines(line(dateAndAmount))).toEqual([
          rejectedAt("INVALID_DATE", 3),
        ]);
      });

      it("is checked before the currency", () => {
        expect(parseLines(line("2026133200010000", "USD"))).toEqual([
          rejectedAt("INVALID_DATE", 3),
        ]);
      });
    });

    describe("UNSUPPORTED_CURRENCY", () => {
      it.each([
        "USD",
        "ss",
        "EG",
        "egp",
        "Egp",
        "EGP2",
        "constructor",
        "toString",
        "hasOwnProperty",
        "__proto__",
      ])("rejects the currency %j", (currency) => {
        expect(parseLines(line("2026110500012345", currency))).toEqual([
          rejectedAt("UNSUPPORTED_CURRENCY", 3),
        ]);
      });

      it("is checked before the refund and the amount", () => {
        expect(parseLines(line("20261105-0012", "USD"))).toEqual([
          rejectedAt("UNSUPPORTED_CURRENCY", 3),
        ]);
        expect(parseLines(line("202611050004x575", "USD"))).toEqual([
          rejectedAt("UNSUPPORTED_CURRENCY", 3),
        ]);
      });
    });

    describe("UNSUPPORTED_REFUND", () => {
      it.each([
        ["a negative amount", "20261105-00145080"],
        ["a negative zero", "20261105-0"],
        ["a minus with garbage after it", "20261105-abc"],
      ])("rejects %s", (_title, dateAndAmount) => {
        expect(parseLines(line(dateAndAmount))).toEqual([
          rejectedAt("UNSUPPORTED_REFUND", 3),
        ]);
      });

      it("is checked before INVALID_AMOUNT", () => {
        expect(parseLines(line("20261105-1.5"))).toEqual([
          rejectedAt("UNSUPPORTED_REFUND", 3),
        ]);
      });
    });

    describe("INVALID_AMOUNT", () => {
      it.each([
        ["a letter inside", "202611050004x575"],
        ["a dot", "20261105001.5"],
        ["a comma", "20261105001,5"],
        ["a plus sign", "20261105+0012"],
        ["hex-looking", "202611050x1234"],
        ["exponent-looking", "202611051e3"],
        ["a space inside", "20261105 0012"],
        ["only letters", "20261105abc"],
      ])("rejects an amount with %s", (_title, dateAndAmount) => {
        expect(parseLines(line(dateAndAmount))).toEqual([
          rejectedAt("INVALID_AMOUNT", 3),
        ]);
      });
    });

    describe("amounts are already minor units", () => {
      it.each([
        ["2026110500042575", "EGP", 42575],
        ["2026110500120000", "EGP", 120000],
        ["2026110500000029", "EGP", 29],
        ["2026110500000000", "EGP", 0],
        ["2026110500001250", "KWD", 1250],
        ["20261105000000001", "EGP", 1], // leading zeros are fine
      ])("%s %s -> %i", (dateAndAmount, currency, expected) => {
        const [result] = parseLines(line(dateAndAmount, currency));
        expect(result).toMatchObject({ ok: true, data: { amountMinor: expected } });
      });
    });

    describe("DUPLICATE", () => {
      it("accepts the first occurrence and rejects later ones", () => {
        const results = parseLines(
          line("2026110500000100", "EGP", "SF-001"), // line 3
          line("2026110500000200", "EGP", "SF-001"), // line 4
          line("2026110500000300", "EGP", "SF-001"), // line 5
        );
        expect(reasons(results)).toEqual(["ok", "DUPLICATE", "DUPLICATE"]);
        expect(results[1]).toEqual(rejectedAt("DUPLICATE", 4));
      });

      it("accepts different refs", () => {
        const results = parseLines(
          line("2026110500000100", "EGP", "SF-001"),
          line("2026110500000100", "EGP", "SF-002"),
        );
        expect(reasons(results)).toEqual(["ok", "ok"]);
      });

      it("decides by ref only, whatever the other fields are", () => {
        const results = parseLines(
          "SF-001|omar|typescript|2026110500042575|EGP",
          "SF-001|sara|react|2025010100000001|KWD",
        );
        expect(results[1]).toEqual(rejectedAt("DUPLICATE", 4));
      });

      it("ignores spaces around the ref, but is case-sensitive", () => {
        const results = parseLines(
          line("2026110500000100", "EGP", "SF-001"),
          line("2026110500000100", "EGP", "  SF-001  "),
          line("2026110500000100", "EGP", "sf-001"),
        );
        expect(reasons(results)).toEqual(["ok", "DUPLICATE", "ok"]);
      });

      it.each([
        ["MISSING_FIELDS", "SF-001||b|2026110500000100|EGP"],
        ["INVALID_DATE", "SF-001|a|b|2026023000000100|EGP"],
        ["UNSUPPORTED_CURRENCY", "SF-001|a|b|2026110500000100|USD"],
        ["UNSUPPORTED_REFUND", "SF-001|a|b|20261105-0100|EGP"],
        ["INVALID_AMOUNT", "SF-001|a|b|20261105abc|EGP"],
      ])("a line rejected with %s does not use up its ref", (reason, badLine) => {
        const results = parseLines(badLine, line("2026110500000100"));
        expect(results[0]).toEqual(rejectedAt(reason, 3));
        expect(results[1]).toMatchObject({ ok: true });
      });

      it("is the last check (a repeated ref with a bad line reports the bad line)", () => {
        const results = parseLines(
          line("2026110500000100"),
          "SF-001|a|b|2026023000000100|EGP",
        );
        expect(results[1]).toEqual(rejectedAt("INVALID_DATE", 4));
      });

      it("does not remember refs between two parse calls", () => {
        parseLines(line("2026110500000100", "EGP", "SF-777"));
        const [result] = parseLines(line("2026110500000100", "EGP", "SF-777"));
        expect(result).toMatchObject({ ok: true });
      });

      describe("shared set of refs (a ref seen in an earlier file)", () => {
        const FILE_A = "a.txt";
        const FILE_B = "b.txt";
        const fileText = (...dataLines: string[]) =>
          [HEADER, ...dataLines].join("\r\n");

        it("rejects, with its own file name and line number, a ref the set already holds", () => {
          const seen = new Set<string>();
          const text = fileText(line("2026110500000100", "EGP", "SF-001"));

          const first = secondFileParser.parse(text, FILE_A, seen);
          const second = secondFileParser.parse(text, FILE_B, seen);

          expect(first[0]).toMatchObject({ ok: true });
          expect(second).toEqual([
            { ok: false, lineNumber: 3, fileName: FILE_B, reason: "DUPLICATE" },
          ]);
        });

        it("fills the set with every accepted ref", () => {
          const seen = new Set<string>();
          secondFileParser.parse(
            fileText(
              line("2026110500000100", "EGP", "SF-001"),
              line("2026110500000100", "EGP", "SF-002"),
            ),
            FILE_A,
            seen,
          );
          expect([...seen].sort()).toEqual(["SF-001", "SF-002"]);
        });

        it("does not put rejected lines' refs into the set", () => {
          const seen = new Set<string>();
          secondFileParser.parse(
            fileText(
              "SF-001||b|2026110500000100|EGP", //          MISSING_FIELDS
              "SF-002|a|b|2026023000000100|EGP", //         INVALID_DATE
              line("2026110500000100", "EGP", "SF-003"), // accepted
            ),
            FILE_A,
            seen,
          );
          expect([...seen]).toEqual(["SF-003"]);
        });

        it("accepts a new ref in the second file and keeps counting duplicates there", () => {
          const seen = new Set<string>();
          secondFileParser.parse(
            fileText(line("2026110500000100", "EGP", "SF-001")),
            FILE_A,
            seen,
          );
          const second = secondFileParser.parse(
            fileText(
              line("2026110500000100", "EGP", "SF-001"), // duplicate of file A
              line("2026110500000100", "EGP", "SF-002"), // new
              line("2026110500000100", "EGP", "SF-002"), // duplicate inside file B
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

        it("the real fixture uploaded twice: second copy accepts nothing new", () => {
          const seen = new Set<string>();
          const first = secondFileParser.parse(secondFileText, "one.txt", seen);
          const copy = secondFileParser.parse(secondFileText, "two.txt", seen);
          expect(first.filter((r) => r.ok)).toHaveLength(11);
          expect(copy.filter((r) => r.ok)).toHaveLength(0);
          expect(copy).toHaveLength(21);
        });

        it("without a set, every call starts from an empty one (old behaviour)", () => {
          const text = fileText(line("2026110500000100", "EGP", "SF-001"));
          expect(secondFileParser.parse(text, FILE_A)[0]).toMatchObject({ ok: true });
          expect(secondFileParser.parse(text, FILE_B)[0]).toMatchObject({ ok: true });
        });

        it("two different sets are independent of each other", () => {
          const text = fileText(line("2026110500000100", "EGP", "SF-001"));
          secondFileParser.parse(text, FILE_A, new Set<string>());
          const result = secondFileParser.parse(text, FILE_B, new Set<string>());
          expect(result[0]).toMatchObject({ ok: true });
        });
      });
    });

    describe("mixed file", () => {
      it("keeps good lines and explains every bad one with its line number", () => {
        const results = parseLines(
          line("2026110500042575", "EGP", "SF-001"), //  line 3  accepted
          line("2026110500042575", "USD", "SF-002"), //  line 4  UNSUPPORTED_CURRENCY
          line("20261105-0100", "EGP", "SF-003"), //     line 5  UNSUPPORTED_REFUND
          line("2026110500001250", "KWD", "SF-004"), //  line 6  accepted
          line("20261105abc", "EGP", "SF-005"), //       line 7  INVALID_AMOUNT
        );
        expect(reasons(results)).toEqual([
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

    describe("full secondFile.txt fixture", () => {
      // Expected values were counted by hand from src/fixtures/secondFile.txt
      // (21 data lines, file lines 3..23), NOT copied from the parser output.
      const results = secondFileParser.parse(secondFileText, "secondFile.txt");
      const accepted = results.flatMap((r) => (r.ok ? [r.data] : []));
      const rejected = results.flatMap((r) => (r.ok ? [] : [r]));

      it("returns one result per data line", () => {
        expect(results).toHaveLength(21);
        expect(accepted).toHaveLength(11);
        expect(rejected).toHaveLength(10);
      });

      it("counts rejected lines per reason", () => {
        const countsByReason: Record<string, number> = {};
        for (const r of rejected) {
          countsByReason[r.reason] = (countsByReason[r.reason] ?? 0) + 1;
        }
        expect(countsByReason).toEqual({
          MISSING_FIELDS: 3, //          lines 14, 20, 21
          INVALID_DATE: 4, //            lines 13, 17, 18, 19
          UNSUPPORTED_CURRENCY: 1, //    line 10
          UNSUPPORTED_REFUND: 1, //      line 15
          DUPLICATE: 1, //               line 4
        });
      });

      it("reports the right reason on the right file line", () => {
        expect(rejected.map((r) => [r.lineNumber, r.reason])).toEqual([
          [4, "DUPLICATE"],
          [10, "UNSUPPORTED_CURRENCY"],
          [13, "INVALID_DATE"],
          [14, "MISSING_FIELDS"],
          [15, "UNSUPPORTED_REFUND"],
          [17, "INVALID_DATE"],
          [18, "INVALID_DATE"],
          [19, "INVALID_DATE"],
          [20, "MISSING_FIELDS"],
          [21, "MISSING_FIELDS"],
        ]);
        expect(rejected.every((r) => r.fileName === "secondFile.txt")).toBe(true);
      });

      it("accepts the right refs, dates and amounts", () => {
        expect(
          accepted.map((d) => [d.ref, d.date, d.amountMinor, d.currency]),
        ).toEqual([
          ["SF-001", "2026-11-03", 15650, "EGP"], // the first SF-001 wins
          ["SF-002", "2026-10-18", 120000, "EGP"],
          ["SF-003", "2026-09-12", 68050, "EGP"],
          ["SF-004", "2026-08-23", 29999, "EGP"],
          ["SF-005", "2026-11-14", 95025, "EGP"],
          ["SF-006", "2026-07-09", 17500, "EGP"],
          ["SF-008", "2026-06-17", 56040, "EGP"],
          ["SF-009", "2026-11-21", 145080, "EGP"],
          ["SF-011", "2026-11-20", 1250, "KWD"],
          ["SF-017", "2026-11-27", 9990, "EGP"], // spaces are trimmed
          ["SF-020", "2026-11-30", 0, "EGP"],
        ]);
      });

      it("sums to the expected total per currency", () => {
        const totals: Record<string, number> = {};
        for (const d of accepted) {
          totals[d.currency] = (totals[d.currency] ?? 0) + d.amountMinor;
        }
        expect(totals).toEqual({ EGP: 557334, KWD: 1250 });
      });

      // The fixture has no line that fails ONLY on the amount (line 10 fails on
      // its currency first), so INVALID_AMOUNT is covered by the tests above.
    });
  });
});
