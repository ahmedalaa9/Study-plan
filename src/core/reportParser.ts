import type { IFileType, IParsedResult } from "./model";

/**
 *  Interface for a report parser that can parse a specific type of file and return parsed results.
 *  Each parser should implement this interface to ensure consistent behavior across different file types.
 */
export interface IReportParser {
  readonly type: IFileType;
  canParse: (firstLine: string) => boolean;
  parse: (
    text: string,
    fileName: string,
    uniqueRefs?: Set<string>,
  ) => IParsedResult[];
}
