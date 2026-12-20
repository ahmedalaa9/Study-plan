import type { IParsedResult, IRejectReason } from "./model";

export const rejectedLine = (
  lineNumber: number,
  fileName: string,
  reason: IRejectReason,
): IParsedResult => ({
  ok: false,
  lineNumber,
  fileName,
  reason,
});
