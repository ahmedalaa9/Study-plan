export type IFileType = "firstFile" | "secondFile";

export type IFileData = {
  type: IFileType;
  ref: string;
  name: string;
  course: string;
  date: string;
  amountMinor: number; // amount in minor units (integer)
  currency: string;
};

export type IParsedResult =
  | {
      ok: true;
      data: IFileData;
    }
  | {
      ok: false;
      lineNumber: number;
      fileName: string;
      reason: IRejectReason;
    };

export type IRejectReason =
  | "MISSING_FIELDS"
  | "INVALID_AMOUNT"
  | "INVALID_DATE"
  | "UNSUPPORTED_CURRENCY"
  | "UNSUPPORTED_REFUND"
  | "DUPLICATE";

export interface IReportSummary {
  acceptedLines: IFileData[];
  totals: Record<string, number>;
  files: { name: string; provider: IFileType | null }[];
  rejectedLines: Extract<IParsedResult, { ok: false }>[];
}
export interface IFilesPayload {
  name: string;
  text: string;
}
