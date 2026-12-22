import type { IFileData } from "../core/model";
import { formatMoney } from "./formatMoney";
import type { AcceptedRow } from "./modelFormat";

export const toAcceptedRow = (line: IFileData): AcceptedRow => ({
  id: line.ref,
  name: line.name,
  courseName: line.course,
  date: line.date,
  amount: formatMoney(line.amountMinor, line.currency),
});
