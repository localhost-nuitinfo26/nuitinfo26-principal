import { useEffect, useId, useRef, type ReactNode } from 'react'
import { CloseIcon } from '../../ui/Icons'

/**
 * Accessible modal panel: labelled dialog, focus moves in on open and returns on
 * close, Tab is kept inside, Esc is handled by the atrium input layer.
 */
export function Dialog({
  title,
  kicker,
  onClose,
  closeLabel,
  className = '',
  children,
  initialFocus,
}: {
  title: string
  kicker?: string
  onClose?: () => void
  closeLabel?: string
  className?: string
  children: ReactNode
  initialFocus?: string
}) {
  const id = useId()
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const root = ref.current
    const first = (initialFocus && root?.querySelector<HTMLElement>(initialFocus)) || root?.querySelector<HTMLElement>('[data-autofocus], button, input, [href]')
    first?.focus({ preventScroll: true })
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !root) return
      const items = Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')).filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const a = items[0]
      const z = items[items.length - 1]
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault()
        z.focus()
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault()
        a.focus()
      }
    }
    root?.addEventListener('keydown', trap)
    return () => {
      root?.removeEventListener('keydown', trap)
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true })
    }
  }, [initialFocus])

  return (
    <section ref={ref} className={`at-dialog ${className}`} role="dialog" aria-modal="true" aria-labelledby={`${id}-t`}>
      <header className="at-dialog-head">
        <div>
          {kicker && <p className="at-kicker">{kicker}</p>}
          <h2 id={`${id}-t`} className="at-dialog-title">
            {title}
          </h2>
        </div>
        {onClose && (
          <button type="button" className="ctl icon-btn at-close" onClick={onClose} aria-label={closeLabel} title={closeLabel}>
            <CloseIcon />
          </button>
        )}
      </header>
      <div className="at-dialog-body">{children}</div>
    </section>
  )
}
