# Study Plan: Senior Frontend Engineer

Weekly tasks from the mentor study plan. One branch per week (`week-01` … `week-12`), one PR per week.

## Stack

React, TypeScript (strict, `noUncheckedIndexedAccess`), Vite, Vitest + Testing Library, oxlint.

## Scripts

```bash
npm install
npm run dev        # start the app
npm run typecheck  # TypeScript only
npm run lint       # oxlint (no `any` allowed)
npm test           # Vitest
npm run build      # production build
```

## Docs

- `docs/requirements.md`: requirements for the current week's task
- `docs/radio.md`: RADIO design sketch
- `docs/traceability.md`: requirement → test mapping
- `docs/adr/`: architecture decision records (MADR format): 0001 parsers, 0002 duplicates, 0003 money

## Week 01: Instructor Payout Statement Viewer

Status: parsing, validation, duplicates, totals per currency, money formatting and the upload UI are done and tested (`npm test`). Open items: a maximum amount rule, a blank first line, speed for 50,000 lines (NFR-3), browser/360 px check (NFR-4) and accessibility (NFR-7). See `docs/traceability.md`.

### How it is built (Strategy + Factory)

- Each provider has its own parser (`firstFileParser`, `secondFileParser`) that implements the same `IReportParser` interface (the Strategy).
- `getParser(text)` reads the first non-empty line and returns the parser whose `canParse` accepts it, or `null` (the Factory).
- `processReports` only talks to the interface, so React components never import a concrete parser.
- Adding a provider = one new parser file + one line in `src/core/parsersFiles.ts` (NFR-5).
- Money is kept as integer minor units in the core and turned into text only in `src/format` (ADR 0003).
- Why: see `docs/adr/0001-strategy-and-factory-for-parsers.md`.
