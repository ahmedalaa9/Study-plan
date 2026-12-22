import { describe, it, expect } from "vitest";
import { toRejectedRow } from "./toRejectedRow";
import { rejectMessage } from "./rejectMessage";
import type { IParsedResult, IRejectReason } from "../core/model";

type RejectedLine = Extract<IParsedResult, { ok: false }>;

const line = (over: Partial<RejectedLine> = {}): RejectedLine => ({
  ok: false,
  lineNumber: 5,
  fileName: "second.txt",
  reason: "INVALID_AMOUNT",
  ...over,
});

const REASONS: IRejectReason[] = [
  "MISSING_FIELDS",
  "INVALID_AMOUNT",
  "INVALID_DATE",
  "UNSUPPORTED_CURRENCY",
  "UNSUPPORTED_REFUND",
  "DUPLICATE",
];

describe("toRejectedRow", () => {
  it("maps the file name, the line number and the reason (exact shape)", () => {
    expect(toRejectedRow(line())).toStrictEqual({
      fileName: "second.txt",
      lineNumber: 5,
      reason: "Invalid Amount",
    });
  });

  it.each(REASONS)(
    "turns %s into the user message from rejectMessage",
    (reason) => {
      expect(toRejectedRow(line({ reason })).reason).toBe(
        rejectMessage(reason),
      );
    },
  );

  it("never shows the internal reason code to the user", () => {
    for (const reason of REASONS) {
      expect(toRejectedRow(line({ reason })).reason).not.toBe(reason);
    }
  });

  it("keeps the line number as the same number (no conversion, no shift)", () => {
    for (const lineNumber of [1, 3, 23, 1000]) {
      expect(toRejectedRow(line({ lineNumber })).lineNumber).toBe(lineNumber);
    }
  });

  it("keeps the file name as it is", () => {
    expect(toRejectedRow(line({ fileName: "Report (1).TXT" })).fileName).toBe(
      "Report (1).TXT",
    );
  });

  it("does not leak the `ok` flag into the row", () => {
    expect(Object.keys(toRejectedRow(line())).sort()).toEqual([
      "fileName",
      "lineNumber",
      "reason",
    ]);
  });

  it("does not mutate its input", () => {
    const input = line();
    const copy = { ...input };
    toRejectedRow(input);
    expect(input).toEqual(copy);
  });
});
