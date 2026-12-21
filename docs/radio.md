# RADIO Sketch

## R : Requirements

Upload one or more files for settlement statements from two payment providers (firstProvider and secondProvider), Instructors see in summary (numbers for uploads files , name for providers , total amount) , list for all data accepted and list for rejected data details in FR-5 and FR-6

## A : Architecture

```
┌──────────────────── React UI ────────────────────────────┐
│ <uploadFiles>   →    files.text()                        │
│       ↓                                                  │
│  <proccessReports>    ←   only call into the core        │
└───────────│──────────────────────────────────────────────┘
            │
            ▼
┌──────────────────── Core (pure ts)────────────────────────────┐
│                                                               │
│ for each file:                                                │
│   validation(filesType)                                       │
│           ↓                                                   │
│   ParserFactory.forText(text)                                 │
│         │__ firstFile (implement IReportParser)                │
│         │__ secondFile (implement IReportParser)               │
│   parser.parse(text)   →   parseResult                        │
│                                                               │
│  dedupe(results)                                              │
│  summarize(results)    →   total per currency                 │
│                                                               │         └───────────│───────────────────────────────────────────────────┘
            │
            ▼
┌──────────────────── React UI ────────────────────────────┐
│   <summary>     <AcceptedTable>     <RejectedTable>      │
│       ↓                                                  │
│  formatMoney()  →   only in UI     using INTL            │
└───────────│──────────────────────────────────────────────┘

```

## D: Data model

type IFileType = "firstFile" | "secondFile";

type IFileData = {
type: IFileType;
ref: string;
name: string;
course: string;
date: string;
amountMinor: number; // amount in minor units (integer)
currency: string;
};

type IParsedResult =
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

type IRejectReason =
| "MISSING_FIELDS"
| "INVALID_AMOUNT"
| "INVALID_DATE"
| "UNSUPPORTED_CURRENCY"
| "UNSUPPORTED_REFUND"
| "DUPLICATE";

interface IReportSummary {
acceptedLines: IFileData[];
totals: Record<string, number>;
files: { name: string; provider: IFileType | null }[];
rejectedLines: Extract<IParsedResult, { ok: false }>[];
}

## I: Interface

#### UI

processReports(files: {name:string ; text:string}[] ) : IReportSummary

#### Inside Core:

```
interface IReportParser {
  readonly type : IFileType;
  canParse(firstLine: string): boolean; // validation
  parse(text: string, fileName: string, uniqueRefs?): IParsedResult[];
}
```

ParserFactory.forText(text: string): IReportParser | null

## O: Optimizations

| Concern                   | Decision                                                                       | Driven by |
| ------------------------- | ------------------------------------------------------------------------------ | --------- |
| Large files block the UI  | Run `processReports` in a Web Worker for files > 5,000 lines                   | NFR-3     |
| Long tables (1,000+ rows) | Show first 100 rows + "Show more"; virtualize only if measurement shows a need | NFR-3     |
| Bidi numbers in RTL       | Wrap IDs/amounts in `<bdi>` or `dir="ltr"` spans                               | NFR-6     |
