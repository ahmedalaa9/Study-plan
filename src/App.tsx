import { useState } from "react";
import { AcceptedLinesTable } from "./components/payouts/AcceptedLinesTable";
import { PayoutSummary } from "./components/payouts/PayoutSummary";
import { RejectedLinesTable } from "./components/payouts/RejectedLinesTable";
import { ResultTabs } from "./components/payouts/ResultTabs";
import { StatementUploader } from "./components/payouts/StatementUploader";
import { processReports } from "./core/processReports";
import type { IViewModel } from "./format/modelFormat";
import { toViewModel } from "./format/toViewModel";
import { readFiles, skippedMessage } from "./upload/readFiles";
import styles from "./App.module.css";

const READ_ERROR_MESSAGE = "Could not read the selected files. Please try again.";

export default function App() {
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  // `null` until the first valid upload. Each upload replaces the previous report.
  const [viewModel, setViewModel] = useState<IViewModel | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [isReading, setIsReading] = useState(false);

  async function handleFilesSelected(files: File[]) {
    setIsReading(true);
    try {
      const { payloads, skippedNames } = await readFiles(files);
      setErrorMessage(skippedMessage(skippedNames));
      // Only .txt files were skipped: keep showing the previous report, if any.
      if (payloads.length > 0) {
        setViewModel(toViewModel(processReports(payloads)));
      }
    } catch {
      setErrorMessage(READ_ERROR_MESSAGE);
    } finally {
      setIsReading(false);
    }
  }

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
        <StatementUploader
          onFilesSelected={handleFilesSelected}
          disabled={isReading}
          errorMessage={errorMessage}
        />

        {viewModel === null ? null : (
          <>
            <PayoutSummary
              files={viewModel.files}
              acceptedCount={viewModel.acceptedCount}
              rejectedCount={viewModel.rejectedCount}
              totals={viewModel.totals}
            />

            <ResultTabs
              acceptedCount={viewModel.acceptedCount}
              rejectedCount={viewModel.rejectedCount}
              accepted={<AcceptedLinesTable rows={viewModel.acceptedRows} />}
              rejected={<RejectedLinesTable rows={viewModel.rejectedRows} />}
            />
          </>
        )}
      </main>
    </div>
  );
}
