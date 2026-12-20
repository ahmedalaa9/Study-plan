import { useState } from "react";
import { AcceptedLinesTable } from "./components/payouts/AcceptedLinesTable";
import { PayoutSummary } from "./components/payouts/PayoutSummary";
import { RejectedLinesTable } from "./components/payouts/RejectedLinesTable";
import { ResultTabs } from "./components/payouts/ResultTabs";
import { StatementUploader } from "./components/payouts/StatementUploader";
import {
  sampleAccepted,
  sampleFiles,
  sampleRejected,
  sampleTotals,
} from "./preview/sample-props";
import styles from "./App.module.css";

// PREVIEW PAGE: wires the presentational components to hard-coded sample props.
// The real flow (read files → parse → totals → format) is not implemented yet.
export default function App() {
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");

  return (
    <div dir={dir} className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Instructor Payout Statement Viewer</h1>
        <button
          type="button"
          className={styles.dirToggle}
          onClick={() => setDir(dir === "ltr" ? "rtl" : "ltr")}
        >
          Preview: {dir.toUpperCase()}
        </button>
      </header>

      <main className={styles.main}>
        <StatementUploader onFilesSelected={() => {}} />

        <PayoutSummary
          files={sampleFiles}
          acceptedCount={sampleAccepted.length}
          rejectedCount={sampleRejected.length}
          totals={sampleTotals}
        />

        <ResultTabs
          acceptedCount={sampleAccepted.length}
          rejectedCount={sampleRejected.length}
          accepted={<AcceptedLinesTable rows={sampleAccepted} />}
          rejected={<RejectedLinesTable rows={sampleRejected} />}
        />
      </main>
    </div>
  );
}
