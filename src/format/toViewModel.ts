import type { IReportSummary } from "../core/model";
import type { IViewModel } from "./modelFormat";

import { providerLabel } from "./providerLabel";
import { toAcceptedRow } from "./toAcceptedRow";
import { toRejectedRow } from "./toRejectedRow";
import { toTotals } from "./toTotals";

export const toViewModel = (summary: IReportSummary): IViewModel => {
  const files = summary.files.map(({ name, provider }) => ({
    name,
    providerLabel: providerLabel(provider),
  }));

  const acceptedRows = summary.acceptedLines.map(toAcceptedRow);
  const rejectedRows = summary.rejectedLines.map(toRejectedRow);
  const totals = toTotals(summary.totals);
  const acceptedCount = acceptedRows.length;
  const rejectedCount = rejectedRows.length;

  return {
    files,
    acceptedRows,
    rejectedRows,
    totals,
    acceptedCount,
    rejectedCount,
  };
};
