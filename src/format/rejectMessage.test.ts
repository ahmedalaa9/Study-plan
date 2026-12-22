import { describe, it, expect } from "vitest";
import { rejectMessage } from "./rejectMessage";
import type { IRejectReason } from "../core/model";

// Typed as Record<IRejectReason, string>: if a new reason is added to the model,
// TypeScript forces us to add its expected message here too.
const EXPECTED: Record<IRejectReason, string> = {
  MISSING_FIELDS: "Missing Fields",
  INVALID_AMOUNT: "Invalid Amount",
  INVALID_DATE: "Invalid Date",
  UNSUPPORTED_CURRENCY: "Unsupported Currency",
  UNSUPPORTED_REFUND: "Unsupported Refund",
  DUPLICATE: "Duplicate ID",
};

const REASONS = Object.keys(EXPECTED) as IRejectReason[];

describe("rejectMessage", () => {
  it.each(REASONS)("returns the expected message for %s", (reason) => {
    expect(rejectMessage(reason)).toBe(EXPECTED[reason]);
  });

  it("returns a non-empty message for every reason", () => {
    for (const reason of REASONS) {
      expect(rejectMessage(reason).trim()).not.toBe("");
    }
  });

  it("gives every reason a different message", () => {
    const messages = REASONS.map((reason) => rejectMessage(reason));
    expect(new Set(messages).size).toBe(REASONS.length);
  });

  it("does not leak the internal code to the user", () => {
    for (const reason of REASONS) {
      expect(rejectMessage(reason)).not.toContain("_");
    }
  });

  it("covers every reason the core can produce (6)", () => {
    expect(REASONS).toHaveLength(6);
  });
});
