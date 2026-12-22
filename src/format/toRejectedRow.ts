import type { IParsedResult } from "../core/model";
import type { RejectedRow } from "./modelFormat";
import { rejectMessage } from "./rejectMessage";

export const toRejectedRow = (
  rejectedLines: Extract<IParsedResult, { ok: false }>,
): RejectedRow => ({
  fileName: rejectedLines.fileName,
  lineNumber: rejectedLines.lineNumber,
  reason: rejectMessage(rejectedLines.reason),
});
