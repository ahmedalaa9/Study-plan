import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import styles from './ResultTabs.module.css'

type TabKey = 'accepted' | 'rejected'

type Props = {
  acceptedCount: number
  rejectedCount: number
  /** The accepted lines table. */
  accepted: ReactNode
  /** The rejected lines table. */
  rejected: ReactNode
}

const TAB_ORDER: readonly TabKey[] = ['accepted', 'rejected']

export function ResultTabs({ acceptedCount, rejectedCount, accepted, rejected }: Props) {
  const [active, setActive] = useState<TabKey>('accepted')
  const baseId = useId()
  const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({ accepted: null, rejected: null })

  const tabs: { key: TabKey; label: string; panel: ReactNode }[] = [
    { key: 'accepted', label: `Accepted lines (${acceptedCount})`, panel: accepted },
    { key: 'rejected', label: `Rejected lines (${rejectedCount})`, panel: rejected },
  ]

  function focusTab(key: TabKey) {
    setActive(key)
    tabRefs.current[key]?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = TAB_ORDER.indexOf(active)
    const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const forward = isRtl ? 'ArrowLeft' : 'ArrowRight'
    const backward = isRtl ? 'ArrowRight' : 'ArrowLeft'

    let next: TabKey | undefined
    if (event.key === forward) next = TAB_ORDER[(index + 1) % TAB_ORDER.length]
    else if (event.key === backward) next = TAB_ORDER[(index - 1 + TAB_ORDER.length) % TAB_ORDER.length]
    else if (event.key === 'Home') next = TAB_ORDER[0]
    else if (event.key === 'End') next = TAB_ORDER[TAB_ORDER.length - 1]

    if (next) {
      event.preventDefault()
      focusTab(next)
    }
  }

  return (
    <section className={styles.tabs}>
      <div role="tablist" aria-label="Statement lines" className={styles.tablist} onKeyDown={handleKeyDown}>
        {tabs.map((tab) => {
          const selected = tab.key === active
          return (
            <button
              key={tab.key}
              ref={(el) => {
                tabRefs.current[tab.key] = el
              }}
              id={`${baseId}-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.key}`}
              tabIndex={selected ? 0 : -1}
              className={styles.tab}
              onClick={() => setActive(tab.key)}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.key}
          id={`${baseId}-panel-${tab.key}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${tab.key}`}
          hidden={tab.key !== active}
          tabIndex={0}
          className={styles.panel}
        >
          {tab.panel}
        </div>
      ))}
    </section>
  )
}
