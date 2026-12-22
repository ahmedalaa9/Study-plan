import type { IFilesPayload } from "../core/model";

export type ReadFilesResult = {
  /** The .txt files, read as text, in the order the user picked them. */
  payloads: IFilesPayload[];
  /** Names of the files we did not read because they are not .txt. */
  skippedNames: string[];
};

/** The extension check is case-insensitive: `REPORT.TXT` is fine. */
export const isTxtFile = (name: string): boolean =>
  name.toLowerCase().endsWith(".txt");

/**
 * Reads the .txt files in parallel and keeps the user's order.
 * Non-.txt files are never read; their names are reported back instead.
 */
export const readFiles = async (files: File[]): Promise<ReadFilesResult> => {
  const txtFiles = files.filter((file) => isTxtFile(file.name));
  const skippedNames = files
    .filter((file) => !isTxtFile(file.name))
    .map((file) => file.name);

  const payloads = await Promise.all(
    txtFiles.map(async (file) => ({ name: file.name, text: await file.text() })),
  );

  return { payloads, skippedNames };
};

/** User message for the skipped files, or `undefined` when nothing was skipped. */
export const skippedMessage = (skippedNames: string[]): string | undefined =>
  skippedNames.length === 0
    ? undefined
    : `Only .txt files are supported. Skipped: ${skippedNames.join(", ")}`;
