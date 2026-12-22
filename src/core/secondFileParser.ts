import type { IParsedResult } from "./model";
import type { IReportParser } from "./reportParser";
import { isInvalidDate } from "./isValidDate";
import { rejectedLine } from "./parserHelpers";
import { CURRENCY_DIGITS } from "./currencies";

const VALID_HEADERS = ["second_file", "second file", "secondfile"];
const EXPECTED_COLUMNS = "ref|name|course|dateamount|currency";

export const secondFileParser: IReportParser = {
  type: "secondFile",
  canParse: (firstLine) => {
    const header = firstLine.trim().toLowerCase();

    return VALID_HEADERS.includes(header);
  },

  parse: (text, fileName, uniqueRefs) => {
    const results: IParsedResult[] = [];
    const lines = text.split(/\r?\n/);
    uniqueRefs = uniqueRefs ?? new Set<string>();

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

      // check for duplicate ref with just correct line
      if (uniqueRefs.has(ref)) {
        results.push(rejectedLine(lineNumber, fileName, "DUPLICATE"));

        continue;
      }

      if (fields.length !== 5 || fields.some((field) => field === "")) {
        results.push(rejectedLine(lineNumber, fileName, "MISSING_FIELDS"));

        continue;
      }

      if (dateAndAmount.length <= 8) {
        results.push(rejectedLine(lineNumber, fileName, "INVALID_DATE"));

        continue;
      }

      const date = `${dateAndAmount.slice(0, 4)}-${dateAndAmount.slice(4, 6)}-${dateAndAmount.slice(6, 8)}`;
      const amountMinor = dateAndAmount.slice(8);

      // check Date format and validity

      if (isInvalidDate(date)) {
        results.push(rejectedLine(lineNumber, fileName, "INVALID_DATE"));

        continue;
      }

      // check amount format and validity

      const fractionDigits = CURRENCY_DIGITS.get(currency);
      const onlyDigits = /^\d+$/;

      if (fractionDigits === undefined) {
        results.push(
          rejectedLine(lineNumber, fileName, "UNSUPPORTED_CURRENCY"),
        );
        continue;
      }

      if (amountMinor.startsWith("-")) {
        results.push(rejectedLine(lineNumber, fileName, "UNSUPPORTED_REFUND"));

        continue;
      }

      if (!onlyDigits.test(amountMinor)) {
        results.push(rejectedLine(lineNumber, fileName, "INVALID_AMOUNT"));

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

    return results;
  },
};
