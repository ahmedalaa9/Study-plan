import { useId } from 'react'
import styles from './PayoutSummary.module.css'

type SummaryFile = {
  name: string
  /** Display label, e.g. "AlphaPay" or "Unsupported format". */
  providerLabel: string
}

type Props = {
  files: SummaryFile[]
  acceptedCount: number
  rejectedCount: number
  /** Ready-to-display totals, one per currency, e.g. ["EGP 1,356.50", "KWD 1.250"]. */
  totals: string[]
}

export function PayoutSummary({ files, acceptedCount, rejectedCount, totals }: Props) {
  const titleId = useId()

  return (
    <section className={styles.summary} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        Summary
      </h2>

      <div className={styles.boxes}>
        <div className={styles.box}>
          <h3 className={styles.boxTitle}>Files ({files.length})</h3>
          {files.length === 0 ? (
            <p className={styles.muted}>No files</p>
          ) : (
            <ul className={styles.list}>
              {files.map((file) => (
                <li key={file.name} className={styles.fileItem}>
                  <bdi className={styles.fileName}>{file.name}</bdi>
                  <span className={styles.provider}>{file.providerLabel}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.box}>
          <h3 className={styles.boxTitle}>Lines</h3>
          <dl className={styles.counts}>
            <div className={styles.countRow}>
              <dt>Accepted</dt>
              <dd className={styles.accepted}>{acceptedCount}</dd>
            </div>
            <div className={styles.countRow}>
              <dt>Rejected</dt>
              <dd className={styles.rejected}>{rejectedCount}</dd>
            </div>
          </dl>
        </div>

        <div className={styles.box}>
          <h3 className={styles.boxTitle}>Total</h3>
          {totals.length === 0 ? (
            <p className={styles.muted}>—</p>
          ) : (
            <ul className={styles.list}>
              {totals.map((total) => (
                <li key={total} className={styles.total}>
                  <bdi>{total}</bdi>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
