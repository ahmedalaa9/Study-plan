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
│         │__ firstFile (implement ReportParser)                │
│         │__ secondFile (implement ReportParser)               │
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

type FileId {firstFile | secondFile }

type parsedLines = {

fileId : string;
lineId : number;
name : string;
courseName : string;
date : string;
amount : number; //integer
currency : string; // 'EGP'

}

type rejectedReason = "MISSING_FIELDS" | "INVALID_AMOUNT" | "INVALID_DATE"
| "UNSUPPORTED_CURRENCY" | "UNSUPPORTED_REFUND" | "DUPLICATE"

type parseResult = { ok : true ; value : parsedLines[] } | { ok : false ; line : lineId ; reason :rejectedReason }

type summaryReport = {

numberOfFiles : number;
filesName : string[];
numsAcceptedLines : number;
numsRejectedLines : number;
total : number // integer

accepted : parsedLines[]
rejected : Extract<ParseResult, { ok: false }>[] ;

}

## I: Interface

#### UI

ProcessReports(files: {name:string ; text:string}[] ) : ReportSummary

#### Inside Core:

```
interface ReportParser {
  readonly appId: AppId;
  canParse(firstLine: string): boolean; // validation
  parse(text: string, fileName: string): ParseResult[];
}
```

ParserFactory.forText(text: string): ReportParser | null

## O: Optimizations

| Concern                   | Decision                                                                       | Driven by |
| ------------------------- | ------------------------------------------------------------------------------ | --------- |
| Large files block the UI  | Run `processReports` in a Web Worker for files > 5,000 lines                   | NFR-3     |
| Long tables (1,000+ rows) | Show first 100 rows + "Show more"; virtualize only if measurement shows a need | NFR-3     |
| Bidi numbers in RTL       | Wrap IDs/amounts in `<bdi>` or `dir="ltr"` spans                               | NFR-6     |
