# Requirements for ( Instructor Payout Statement Viewer (EdTech) )

## 1- Context

Instructors receive settlement statements from two payment providers (firstProvider and secondProvider), each in its own text format. Instructors upload the files and the screen shall display an exact balance with every rejected line explained.

## 2- Scope

### In scope

- Uploading one or more files
- Detecting the provider from file content
- Showing accepted lines, rejected lines with reasons, and totals

### Out of scope

- No backend, no login, no saving data between sessions.
- No editing or exporting of reports
- Currency conversion (see OQ-1).

## 3- Functional Requirements

- FR-1 The user shall be able to upload one or more `.txt` files at once using a file picker. Each new upload replaces the previous report.
- FR-2 The system shall skip any file that is not `.txt` and show the warning `Only .txt files are supported. Skipped: <names>`. The other files in the same selection are still processed. If the selection has no `.txt` file, the previous report stays on screen.
- FR-3 The system shall detect the provider from the first non-empty line of the file (the header). A file with an unknown header is listed as "Unsupported format" and none of its lines are read.
- FR-4 The system shall display the total per currency, in a fixed order (known currencies first, in the order EGP, KWD; unknown ones after, alphabetical).
- FR-5 The system shall list every accepted line with its ID, Name, Course name, Date and Amount. The amount is shown together with its currency in one cell (e.g. `EGP 425.75`, `KWD 2.500`).
- FR-6 The system shall list every rejected line with its file name, line number, and a human-readable reason (never the internal code).
- FR-7 The system shall show the count of accepted and rejected lines.

## 4- Non-Functional Requirements

- NFR-1 (precision): Net amounts and totals shall be exact to the smallest unit of each currency. Money is stored as integer minor units (EGP: 2 digits, KWD: 3 digits); `parseFloat` is never used; minor units of different currencies are never added.
- NFR-2 (duplicates): A line whose ID (`ref`) was already accepted, in the same file or in an earlier uploaded file, is rejected with the reason "Duplicate ID". The first occurrence is accepted. See OQ-2 and OQ-4.
- NFR-3 (performance): A 1,000-line report shall be processed and its totals visible in < 1 s; a 50,000-line report shall not block the main thread for more than 200 ms in total. Measured in Chrome DevTools with 4x CPU slowdown and Fast 4G, median of 5 runs.
- NFR-4 (supported devices): Latest 2 versions of Chrome, Edge, Firefox, and Safari; usable down to 360 px width with no horizontal page scroll.
- NFR-5 (scalability): Adding a third provider shall require only a new parser module and one line in the parser registry, with zero changes to UI components.
- NFR-6 (RTL / bidi): The layout works in both left-to-right and right-to-left (the app has a preview toggle). Line IDs, amounts, and dates stay readable left-to-right inside RTL text (e.g. FF-1001, -25.50 never flip). The UI text itself is English for now.
- NFR-7 (accessibility): Not defined yet. TODO: keyboard use of the uploader and tabs, a visible focus, labels for tables, color-independent status.

## 5- Open Questions (all answered, see Decisions)

- OQ-1 Different currencies: totals per currency or converted to one currency? **Answer: per currency, no conversion.**
- OQ-2 The same ID across files: count one or both? **Answer: once. The first file wins.**
- OQ-3 Negative amounts (refunds): deduct or reject? **Answer: reject the line (UNSUPPORTED_REFUND).**
- OQ-4 Two identical files uploaded by mistake? **Answer: handled by line-level duplicates; the second copy is rejected line by line and the totals are not doubled.**

## 6- Decisions

### Money and totals

- Totals are shown per currency. No conversion (out of scope): a rate source and date are not defined, and minor units of different currencies must never be added. (OQ-1)
- Amount validation is `/^\d+$/` on the digits. A leading `-` is always `UNSUPPORTED_REFUND` (OQ-3), whatever the rest of the text is.
- A zero amount is accepted. Leading zeros are accepted (`00042575`).
- Currency codes are case-sensitive (`egp` is `UNSUPPORTED_CURRENCY`).
- A rejected line never counts in the totals.
- firstFile: `;`-separated, decimal comma (`425,75`), converted to minor units by the parser. secondFile: `|`-separated, the date is glued to the amount (`2026110500042575` = `20261105` + `00042575`), the amount is already in minor units.
- secondFile header rule: if the glued field has 8 characters or fewer there is no amount, so it is `INVALID_DATE`.

### Duplicates (OQ-2, OQ-4)

- Duplicates are detected per line, by `ref` only, across all uploaded files. File name and type are not used, because the same name can be a different statement and a renamed copy would slip through.
- `ref` is trimmed and case-sensitive.
- The first occurrence wins (first file in the list wins across files). A ref is registered only after the line is fully accepted, so a rejected line never "uses" a ref.
- The same file uploaded twice: the second copy gives 21 rejected lines, 10 of them DUPLICATE, and the totals are not doubled. A file-level "already uploaded" message may be added later as a UX improvement; line-level detection stays as the safety net.

### Validation order (the first failing check is the only reason shown)

fields → date → currency → refund → amount → duplicate

### Display

- Locale `en-US` through `Intl.NumberFormat`; a non-breaking space (U+00A0) separates the currency code from the number.
- An unknown currency does not throw. It is displayed as `<amountMinor> => UNSUPPORTED CURRENCY : <code>`.
- Provider labels: "First Provider", "Second Provider", "Unsupported format".
- Reject messages: "Missing Fields", "Invalid Amount", "Invalid Date", "Unsupported Currency", "Unsupported Refund", "Duplicate ID".

### Upload behaviour

- Each upload replaces the previous report. Before the first upload only the uploader is shown.
- Non-`.txt` files are skipped with a warning while the others are processed (FR-2).
- The picker is disabled while files are being read. A read failure shows "Could not read the selected files. Please try again."

## 7- Known gaps / open items

- Maximum amount: an amount above `Number.MAX_SAFE_INTEGER` is not rejected, and `formatMoney` loses precision from about 9e13 minor units. A maximum has to be decided.
- A file that starts with a blank line: the factory finds the header after skipping blank lines, but `parse` skips the header only at line index 0 (`it.todo` in `parserFactory.test.ts`).
- NFR-3 for 50,000 lines is not met yet (see `traceability.md` and ADR 0003).
- NFR-4 and NFR-7 have no test and no manual evidence yet.
