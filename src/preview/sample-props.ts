// PREVIEW ONLY: hard-coded, already-formatted values so the layout can be seen.
// Replace with real data once parsing, totals and formatting are implemented.
import type { AcceptedRow } from "../components/payouts/AcceptedLinesTable";
import type { RejectedRow } from "../components/payouts/RejectedLinesTable";

export const sampleFiles = [
  { name: "alphapay-november.txt", providerLabel: "AlphaPay" },
  { name: "betapay-november.txt", providerLabel: "BetaPay" },
  { name: "notes.txt", providerLabel: "Unsupported format" },
];

export const sampleAccepted: AcceptedRow[] = [
  {
    id: "AP-1001",
    name: "Mona Adel",
    courseName: "React Basics",
    date: "2026-11-03",
    amount: "156.50",
  },
  {
    id: "AP-1002",
    name: "Omar Khaled",
    courseName: "Next.js Pro",
    date: "2026-11-04",
    amount: "1,200.00",
  },
  {
    id: "AP-1005",
    name: "Sara Hassan",
    courseName: "TypeScript Deep Dive",
    date: "2026-11-06",
    amount: "450.00",
  },
  {
    id: "TX-77",
    name: "Youssef Ali",
    courseName: "React Basics",
    date: "2026-11-03",
    amount: "156.50",
  },
  {
    id: "TX-78",
    name: "Nour Samir",
    courseName: "Next.js Pro",
    date: "2026-11-04",
    amount: "1,200.00",
  },
  {
    id: "TX-81",
    name: "Fahad Al-Sabah",
    courseName: "TypeScript Deep Dive",
    date: "2026-11-07",
    amount: "1.250",
  },
];

export const sampleRejected: RejectedRow[] = [
  {
    fileName: "alphapay-november.txt",
    lineNumber: "5",
    reason: "Invalid amount",
  },
  {
    fileName: "alphapay-november.txt",
    lineNumber: "6",
    reason: "Duplicate line (same ref and provider)",
  },
  {
    fileName: "betapay-november.txt",
    lineNumber: "4",
    reason: "Missing fields",
  },
];

export const sampleTotals = ["EGP 3,163.00", "KWD 1.250"];
