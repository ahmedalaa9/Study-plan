# Requirements for ( Instructor Payout Statement Viewer (EdTech) )

## 1- Context

Instructors receive settlement statements from two payment providers (firstProvider and secondProvider), each in its own text format . Instructors upload the files and the screen shall display an exact balance with every rejected line explained.

## 2- Scope

### In scope

- uploading one or more files
- Detecting the provider from file content
- Showing accepted lines, rejected lines with reasons, and totals .

### Out of scope

- No backend, no login, no saving data between sessions.
- No editing or exporting of reports
- Currency conversion (see OQ-1).

## 3- Functional Requirements

- FR-1 The user shall able to upload one or more files .txt at once using file picker.
- FR-2 The system shall reject any file that is not .txt with the warning message ("MISSING_FIELDS"
  | "INVALID_AMOUNT"
  | "INVALID_DATE"
  | "UNSUPPORTED_CURRENCY"
  | "UNSUPPORTED_REFUND"
  | "DUPLICATE")
- FR-3 The system shall detect the provider from the file's first line.
- FR-4 The system shall display the total per currency
- FR-5 The system shall list every accepted lines with its ID ,Name , CourseName , Date ,amount and currency
- FR-6 The system shall display list every rejected lines with its file name, line
  number, and a human-readable reason.
- FR-7 The system shall show the count of accepted and rejected lines.

## 4- Non-Functional Requirements

- NFR-1 (precision) : Net amounts and totals shall be exact to the smallest unit of
  each currency
- NFR-2 (duplicates) : A line with the same ID from the same file shall be counted once, The first occurrence is accepted; each later one is rejected with reason "Duplicate line", In across files shall follow the (OQ-2)
- NFR-3 (performance ) : A 1,000-line report shall be processed and its totals visible in <
  1 s; a 50,000-line report shall not block the main thread for
  more than 200 ms in total. Measured in Chrome DevTools with
  4x CPU slowdown and Fast 4G, median of 5 runs. (using AI)
- NFR-4 (supported devices) : Latest 2 versions of Chrome, Edge, Firefox, and Safari; usable
  down to 360 px width with no horizontal page scroll.
- NFR-5 (Scalabilty) : Adding a third provider shall require only a new parser
  module and one line in the factory registry, with zero changes
  to UI components.
- NFR-6 (RTL) : The UI is Arabic and right-to-left. line IDs, amounts, and
  dates stay readable left-to-right inside RTL text (e.g. FF-1001,-25.50 never flip).
- NFR-7 (accessibility ) :

## 5- Open Questions

- OQ-1 When reports contain different currencies, should totals be
  shown per currency, or converted to one currency? If converted, which rate and from which date?
- OQ-2 When the system receive the same ID from acorss files what shal the system counted , one or both ?
- OQ-3 Can the system receive negative values representing returns? If so, what is the expected behavior? Should the negative amount be deducted from the total, or should the system reject the entire line?
- OQ-4 If the system receives two files containing identical data by mistake, what should the expected behavior be?
  Display an error message indicating that duplicate data has been detected.
  Silently ignore the duplicate file and process only one.
  Reject both files.

## Decision: duplicates are detected per line (by ref), across all uploaded files. File name and type are not used, because the same name can be a different statement, and a renamed copy would slip through. A file-level "already uploaded" message may be added later as a UX improvement; line-level detection stays as the safety net.

## Decision: totals are shown per currency. No conversion (out of scope), because a rate source and date are not defined and minor units of different currencies must never be added.
