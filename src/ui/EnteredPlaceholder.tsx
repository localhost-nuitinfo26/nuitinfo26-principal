import { useEffect, useRef } from 'react'
import { useT } from '../lib/useT'
import { Emblem } from './Emblem'

/**
 * Temporary destination after the entrance. Says plainly that the galleries
 * are not built yet, and lets the visitor return.
 */
export function EnteredPlaceholder({ onReturn }: { onReturn: () => void }) {
  const t = useT()
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    btn.current?.focus()
  }, [])
  return (
    <section className="entered" aria-labelledby="entered-title">
      <Emblem withSub={false} />
      <h2 id="entered-title" className="entered-title">
        {t.enteredTitle}
      </h2>
      <p className="entered-body">{t.enteredBody}</p>
      <button ref={btn} type="button" className="text-btn entered-return" onClick={onReturn}>
        {t.enteredReturn}
      </button>
    </section>
  )
}
