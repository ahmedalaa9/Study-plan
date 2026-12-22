import { PARSERS } from "./parsersFiles";
import type { IReportParser } from "./reportParser";

export const getParser = (text: string): IReportParser | null => {
  const lines = text.split(/\r?\n/);
  const firstNonEmptyLine = lines.find((line) => line.trim() !== "")?.trim();

  if (firstNonEmptyLine === undefined) return null;

  const found = PARSERS.find((parser) => parser.canParse(firstNonEmptyLine));
  return found ?? null;
};
