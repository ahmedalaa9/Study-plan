export interface IViewModel {
  files: { name: string; providerLabel: string }[];
  acceptedCount: number;
  rejectedCount: number;
  totals: TotalRow[];
  acceptedRows: AcceptedRow[];
  rejectedRows: RejectedRow[];
}

export type AcceptedRow = {
  id: string;
  name: string;
  courseName: string;
  date: string;
  amount: string;
};

export type TotalRow = { currency: string; text: string };

export type SummaryFile = {
  name: string;
  providerLabel: string;
};

export type RejectedRow = {
  fileName: string;
  lineNumber: number;
  reason: string;
};
