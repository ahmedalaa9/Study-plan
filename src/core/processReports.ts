import type {
  IFilesPayload,
  IFileData,
  IReportSummary,
  IFileType,
  IParsedResult,
} from "./model";
import { getParser } from "./parserFactory";

export const processReports = (
  filesUpload: IFilesPayload[],
): IReportSummary => {
  const acceptedLines: IFileData[] = [];
  const totals: Record<string, number> = {};
  const filesResult: { name: string; provider: IFileType | null }[] = [];
  const rejectedLines: Extract<IParsedResult, { ok: false }>[] = [];

  const reportSummary: IReportSummary = {
    acceptedLines,
    totals,
    files: filesResult,
    rejectedLines,
  };

  const uniqueRefs = new Set<string>();

  for (const file of filesUpload) {
    const parser = getParser(file.text);
    if (parser === null) {
      filesResult.push({ name: file.name, provider: null });
      continue;
    }

    filesResult.push({ name: file.name, provider: parser.type });

    const results = parser.parse(file.text, file.name, uniqueRefs);

    results.forEach((r) => {
      if (r.ok) {
        acceptedLines.push(r.data);
      } else {
        rejectedLines.push(r);
      }
    });
  }
  for (const line of acceptedLines) {
    totals[line.currency] = (totals[line.currency] ?? 0) + line.amountMinor;
  }

  return reportSummary;
};
