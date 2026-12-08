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
- `docs/adr/`: architecture decision records (MADR format)

## Week 01: Instructor Payout Statement Viewer

Status: presentational UI in place, with sample data on a preview page (`src/App.tsx`).
Parsing, validation, totals and money formatting are not implemented yet.
