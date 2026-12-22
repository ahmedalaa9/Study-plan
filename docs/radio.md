# RADIO Sketch

## R : Requirements

Upload one or more files for settlement statements from two payment providers (firstProvider and secondProvider). Instructors see a summary (number of uploaded files, provider of each file, totals per currency), a list of all accepted lines and a list of rejected lines with reasons. Details: FR-1..FR-7 in `requirements.md`.

## A : Architecture

```
┌──────────────────── React (container) ───────────────────┐
│ App                                                      │
│  <StatementUploader> → readFiles(files) → {name, text}[] │
│            ↓                                             │
│   processReports(files)  →  IReportSummary               │
│            ↓                                             │
│   toViewModel(summary)   →  IViewModel (ready strings)   │
└───────────│──────────────────────────────────────────────┘
            │ (App only talks to core + format)
            ▼
┌──────────────────── Core (pure TS, integers) ────────────────┐
│ one shared Set<string> of accepted refs                      │
│ for each file:                                               │
│   getParser(text)   (first non-empty line = header)          │
│      │__ firstFileParser   (implements IReportParser)        │
│      │__ secondFileParser  (implements IReportParser)        │
│      │__ null → file listed as "Unsupported format"          │
│   parser.parse(text, fileName, uniqueRefs) → IParsedResult[] │
│ totals per currency (minor units, never mixed)               │
└──────────────────────────────────────────────────────────────┘
            │
            ▼
┌──────────────────── Format (view-model) ─────────────────────┐
│ formatMoney (Intl, minor → major)  rejectMessage             │
│ providerLabel  toAcceptedRow  toRejectedRow  toTotals        │
│ toViewModel                                                  │
└──────────────────────────────────────────────────────────────┘
            │
            ▼
┌──────────────────── React (presentational) ─────────────────┐
│ <PayoutSummary>  <AcceptedLinesTable>  <RejectedLinesTable>  │
│ They receive ready strings. They never format or parse.      │
└──────────────────────────────────────────────────────────────┘
```

Dependency rule (checked by `src/architecture.test.ts`): components never import a parser or the registry; the core imports no React, no UI and no format code; only `parsersFiles.ts` knows the concrete parsers.

## D: Data model

```ts
type IFileType = "firstFile" | "secondFile";

type IFileData = {
  type: IFileType;
  ref: string;
  name: string;
  course: string;
  date: string;
  amountMinor: number; // integer minor units
  currency: string;
};

type IParsedResult =
  | { ok: true; data: IFileData }
  | { ok: false; lineNumber: number; fileName: string; reason: IRejectReason };

type IRejectReason =
  | "MISSING_FIELDS"
  | "INVALID_AMOUNT"
  | "INVALID_DATE"
  | "UNSUPPORTED_CURRENCY"
  | "UNSUPPORTED_REFUND"
  | "DUPLICATE";

interface IReportSummary {
  acceptedLines: IFileData[];
  totals: Record<string, number>; // currency -> minor units
  files: { name: string; provider: IFileType | null }[];
  rejectedLines: Extract<IParsedResult, { ok: false }>[];
}
```

View model (text only, built by `toViewModel`): `IViewModel { files, acceptedCount, rejectedCount, totals: { currency, text }[], acceptedRows, rejectedRows }`.

## I: Interface

#### UI → core

```ts
interface IFilesPayload { name: string; text: string }
processReports(files: IFilesPayload[]): IReportSummary
toViewModel(summary: IReportSummary): IViewModel
```

#### Inside core

```ts
interface IReportParser {
  readonly type: IFileType;
  canParse(firstLine: string): boolean; // header check
  parse(text: string, fileName: string, uniqueRefs?: Set<string>): IParsedResult[];
}

getParser(text: string): IReportParser | null
```

## O: Optimizations

Measured on 2026-12-22 (Node, no CPU throttling, generated firstFile reports):

| Lines  | processReports | toViewModel |
| ------ | -------------- | ----------- |
| 1,000  | about 5 ms     | about 46 ms |
| 50,000 | about 200 ms   | about 1.4 s |

`toViewModel` is slow because `formatMoney` builds a new `Intl.NumberFormat` for every line. A formatter cached per currency formats 50,000 values in about 25 ms instead of about 1.5 s.

| Concern                   | Decision                                                                                            | Driven by | Status                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------- | --------- | --------------------------------------- |
| Slow money formatting     | Cache one `Intl.NumberFormat` per currency inside `formatMoney`                                     | NFR-3     | Planned (measured: 1.5 s → 25 ms)       |
| Large files block the UI  | Run `processReports` in a Web Worker for files > 5,000 lines                                        | NFR-3     | Only if the measurement after the cache still needs it (core alone is about 200 ms for 50,000) |
| Long tables (1,000+ rows) | Show first 100 rows + "Show more"; virtualize only if measurement shows a need                      | NFR-3     | Not done                                |
| Bidi numbers in RTL       | Wrap IDs/amounts/dates in `<bdi>`                                                                   | NFR-6     | Done (test in `App.test.tsx`)           |
