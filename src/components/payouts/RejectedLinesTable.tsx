import styles from './Table.module.css'

/** One rejected line, already formatted for display. */
export type RejectedRow = {
  fileName: string
  lineNumber: string
  reason: string
}

type Props = {
  rows: RejectedRow[]
}

export function RejectedLinesTable({ rows }: Props) {
  if (rows.length === 0) {
    return <p className={styles.empty}>No rejected lines</p>
  }

  return (
    <div className={styles.scroller}>
      <table className={styles.table}>
        <caption className={styles.caption}>Rejected lines</caption>
        <thead>
          <tr>
            <th scope="col">File name</th>
            <th scope="col" className={styles.numeric}>
              Line number
            </th>
            <th scope="col">Reason</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.fileName}:${row.lineNumber}`}>
              <td>
                <bdi>{row.fileName}</bdi>
              </td>
              <td className={styles.numeric}>
                <bdi>{row.lineNumber}</bdi>
              </td>
              <td>{row.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
