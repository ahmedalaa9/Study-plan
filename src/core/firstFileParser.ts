import type { IParsedResult } from "./model";
import type { IReportParser } from "./reportParser";
import { isValidDate } from "./isValidDate.ts";
import { parseAmountToMinor } from "./convertMoney.ts";

const VALID_HEADERS = ["first_file", "first file", "firstfile"];
const EXPECTED_COLUMNS = "ref;name;course;date;amount;currency";

const CURRENCY_DIGITS = new Map<string, number>([
  ["EGP", 2],
  ["KWD", 3],
]);

const text = [
  "firstFile",
  "ref;name;course;date;amount;currency",
  "FF-001;omar hassan;typescript;2026-11-05;425,75;EGP",

  "FF-001;omar hassan;typescript;2026-11-05;425,75;",
  "FF-001;omar hassan;typescript;2026-11-05;425,75",
  "  FF-001 ; omar ; typescript ; 2026-1105 ; 425,75 ; EGP  ",
  "  FF-001 ; omar ; typescript ; 2026-11-04 ; 425,750 ; EGP  ",
  "  FF-001 ; omar ; typescript ; 2026-11-12 ; 4,75 ; KWD  ",
  "  FF-001 ; omar ; typescript ; 2026-11-22 ; 425,75 ; toString      ",
  "  FF-001 ; omar ; typescript ; 2026-11-05 ; -425,75 ; EGP  ",
].join("\r\n");

export const firstFileParser: IReportParser = {
  type: "firstFile",
  canParse: (firstLine) => {
    const header = firstLine.trim().toLowerCase();

    return VALID_HEADERS.includes(header);
  },

  parse: (text, fileName) => {
    const results: IParsedResult[] = [];
    const lines = text.split(/\r?\n/);

    const uniqueRefs = new Set<string>();

    for (const [i, line] of lines.entries()) {
      if (i === 0 && firstFileParser.canParse(line)) {
        continue; // Skip the header line
      }
      if (i === 1 && line.trim().toLowerCase() === EXPECTED_COLUMNS) {
        continue; // Skip the expected columns line
      }

      if (line.trim() === "") {
        continue; // Skip empty lines
      }

      const fields = line.split(";").map((field) => field.trim());
      const lineNumber = i + 1; // Line numbers are 1-based

      const [
        ref = "",
        name = "",
        course = "",
        date = "",
        amount = "",
        currency = "",
      ] = fields;

      if (fields.length !== 6 || fields.some((field) => field === "")) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "MISSING_FIELDS",
        });
        continue;
      }
      // check Date format and validity
      const correctDateFormat = /^\d{4}-\d{2}-\d{2}$/;
      const [year = 0, month = 0, day = 0] = date.split("-").map(Number);

      if (!correctDateFormat.test(date) || !isValidDate(year, month, day)) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "INVALID_DATE",
        });
        continue;
      }

      // check amount format and validity

      const fractionDigits = CURRENCY_DIGITS.get(currency);

      if (fractionDigits === undefined) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "UNSUPPORTED_CURRENCY",
        });
        continue;
      }

      if (amount.startsWith("-")) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "UNSUPPORTED_REFUND",
        });
        continue;
      }

      const amountMinor = parseAmountToMinor(amount, fractionDigits);

      if (amountMinor === null) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "INVALID_AMOUNT",
        });
        continue;
      }
      // check for duplicate ref with just correct line
      if (uniqueRefs.has(ref)) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "DUPLICATE",
        });
        continue;
      }
      uniqueRefs.add(ref);

      results.push({
        ok: true,
        data: {
          type: "firstFile",
          ref,
          name,
          course,
          date,
          amountMinor,
          currency,
        },
      });
    }

    console.log(`parsed ${results.length} lines from ${fileName}`, results);
    return results;
  },
};

firstFileParser.parse(text, "firstFile.txt");
