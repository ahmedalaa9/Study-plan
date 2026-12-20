import type { IParsedResult } from "./model";
import type { IReportParser } from "./reportParser";
import { isValidDate } from "./isValidDate.ts";
import { parseAmountToMinor } from "./convertMoney.ts";

const VALID_HEADERS = ["second_file", "second file", "secondfile"];
const EXPECTED_COLUMNS = "ref|name|course|dateamount|currency";

const CURRENCY_DIGITS = new Map<string, number>([
  ["EGP", 2],
  ["KWD", 3],
]);

const text = [
  "secondFile",
  "ref|name|course|dateamount|currency",
  "SF-001|waleed mahmoud|marketing|2026110300015650|EGP",
  "SF-001|omar hassan|typescript|2026110500042575|EGP",
  "SF-002|sara ahmed|nextjs|2026101800120000|EGP",
  "SF-003|youssef ali|react|2026091200068050|EGP",
  "SF-004|mariam khaled|javascript|2026082300029999|EGP",
  "SF-005|mahmoud samir|nodejs|2026111400095025|EGP",
].join("\r\n");

export const secondFileParser: IReportParser = {
  type: "secondFile",
  canParse: (firstLine) => {
    const header = firstLine.trim().toLowerCase();

    return VALID_HEADERS.includes(header);
  },

  parse: (text, fileName) => {
    const results: IParsedResult[] = [];
    const lines = text.split(/\r?\n/);

    const uniqueRefs = new Set<string>();

    for (const [i, line] of lines.entries()) {
      if (i === 0 && secondFileParser.canParse(line)) {
        continue; // Skip the header line
      }
      if (i === 1 && line.trim().toLowerCase() === EXPECTED_COLUMNS) {
        continue; // Skip the expected columns line
      }

      if (line.trim() === "") {
        continue; // Skip empty lines
      }

      const fields = line.split("|").map((field) => field.trim());

      const lineNumber = i + 1; // Line numbers are 1-based

      const [
        ref = "",
        name = "",
        course = "",
        dateAndAmount = "",
        currency = "",
      ] = fields;

      if (fields.length !== 5 || fields.some((field) => field === "")) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "MISSING_FIELDS",
        });
        continue;
      }

      if (dateAndAmount.length <= 8) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "INVALID_DATE",
        });
        continue;
      }

      const date = `${dateAndAmount.slice(0, 4)}-${dateAndAmount.slice(4, 6)}-${dateAndAmount.slice(6, 8)}`;
      const amountMinor = dateAndAmount.slice(8);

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
      const onlyDigits = /^\d+$/;

      if (fractionDigits === undefined) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "UNSUPPORTED_CURRENCY",
        });
        continue;
      }

      if (amountMinor.startsWith("-")) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "UNSUPPORTED_REFUND",
        });
        continue;
      }

      if (!onlyDigits.test(amountMinor)) {
        results.push({
          ok: false,
          lineNumber,
          fileName,
          reason: "INVALID_AMOUNT",
        });
        continue;
      }

      // if (amountMinor === null) {
      //   results.push({
      //     ok: false,
      //     lineNumber,
      //     fileName,
      //     reason: "INVALID_AMOUNT",
      //   });
      //   continue;
      // }

      // console.log("fields", fields);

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
          type: "secondFile",
          ref,
          name,
          course,
          date,
          amountMinor: Number(amountMinor),
          currency,
        },
      });
    }
    console.log(`parsed ${results.length} lines from ${fileName}`, results);

    return results;
  },
};
secondFileParser.parse(text, "secondFile.txt");
