import styles from './Table.module.css'

/** One accepted line, already formatted for display. */
export type AcceptedRow = {
  id: string
  name: string
  courseName: string
  date: string
  amount: string
  currency: string
}

type Props = {
  rows: AcceptedRow[]
}

export function AcceptedLinesTable({ rows }: Props) {
  if (rows.length === 0) {
    return <p className={styles.empty}>No accepted lines</p>
  }

  return (
    <div className={styles.scroller}>
      <table className={styles.table}>
        <caption className={styles.caption}>Accepted lines</caption>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Name</th>
            <th scope="col">Course name</th>
            <th scope="col">Date</th>
            <th scope="col" className={styles.numeric}>
              Amount
            </th>
            <th scope="col">Currency</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <bdi>{row.id}</bdi>
              </td>
              <td>{row.name}</td>
              <td>{row.courseName}</td>
              <td>
                <bdi>{row.date}</bdi>
              </td>
              <td className={styles.numeric}>
                <bdi>{row.amount}</bdi>
              </td>
              <td>{row.currency}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
