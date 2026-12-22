import type { IParsedResult } from "./model";
import type { IReportParser } from "./reportParser";
import { isInvalidDate } from "./isValidDate";
import { rejectedLine } from "./parserHelpers";
import { parseAmountToMinor } from "./convertMoney";
import { CURRENCY_DIGITS } from "./currencies";

const VALID_HEADERS = ["first_file", "first file", "firstfile"];
const EXPECTED_COLUMNS = "ref;name;course;date;amount;currency";

export const firstFileParser: IReportParser = {
  type: "firstFile",
  canParse: (firstLine) => {
    const header = firstLine.trim().toLowerCase();

    return VALID_HEADERS.includes(header);
  },

  parse: (text, fileName, uniqueRefs) => {
    const results: IParsedResult[] = [];
    const lines = text.split(/\r?\n/);

    uniqueRefs = uniqueRefs ?? new Set<string>();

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

      // check for duplicate ref with just correct line
      if (uniqueRefs.has(ref)) {
        results.push(rejectedLine(lineNumber, fileName, "DUPLICATE"));

        continue;
      }

      if (fields.length !== 6 || fields.some((field) => field === "")) {
        results.push(rejectedLine(lineNumber, fileName, "MISSING_FIELDS"));

        continue;
      }
      // check Date format and validity

      if (isInvalidDate(date)) {
        results.push(rejectedLine(lineNumber, fileName, "INVALID_DATE"));

        continue;
      }

      // check amount format and validity

      const fractionDigits = CURRENCY_DIGITS.get(currency);

      if (fractionDigits === undefined) {
        results.push(
          rejectedLine(lineNumber, fileName, "UNSUPPORTED_CURRENCY"),
        );

        continue;
      }

      if (amount.startsWith("-")) {
        results.push(rejectedLine(lineNumber, fileName, "UNSUPPORTED_REFUND"));

        continue;
      }

      const amountMinor = parseAmountToMinor(amount, fractionDigits);

      if (amountMinor === null) {
        results.push(rejectedLine(lineNumber, fileName, "INVALID_AMOUNT"));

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

    return results;
  },
};
