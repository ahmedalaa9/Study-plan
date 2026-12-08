import { useId, type ChangeEvent } from 'react'
import styles from './StatementUploader.module.css'

type Props = {
  /** Called with the files the user picked. The parent decides what to do with them. */
  onFilesSelected: (files: File[]) => void
  disabled?: boolean
  /** Shown under the picker when present. */
  errorMessage?: string
}

export function StatementUploader({ onFilesSelected, disabled = false, errorMessage }: Props) {
  const inputId = useId()
  const hintId = useId()
  const errorId = useId()

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    if (files.length > 0) onFilesSelected(files)
    // Reset so picking the same file again still triggers onChange.
    event.target.value = ''
  }

  const describedBy = errorMessage ? `${hintId} ${errorId}` : hintId

  return (
    <section className={styles.uploader} aria-label="Upload statements">
      <label htmlFor={inputId} className={styles.label}>
        Upload files
      </label>

      <div className={styles.pickerRow}>
        <input
          id={inputId}
          className={styles.input}
          type="file"
          accept=".txt"
          multiple
          disabled={disabled}
          aria-describedby={describedBy}
          aria-invalid={errorMessage ? true : undefined}
          onChange={handleChange}
        />
        <span id={hintId} className={styles.hint}>
          Settlement statements, .txt only
        </span>
      </div>

      {errorMessage ? (
        <p id={errorId} role="alert" className={styles.error}>
          {errorMessage}
        </p>
      ) : null}
    </section>
  )
}
