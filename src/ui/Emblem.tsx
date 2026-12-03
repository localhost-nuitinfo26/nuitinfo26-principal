import { useT } from '../lib/useT'

/** The museum's typographic mark: M / 2046 */
export function Emblem({ withSub = true }: { withSub?: boolean }) {
  const t = useT()
  return (
    <div className="emblem" role="img" aria-label={`MUSEUM 2046 — ${t.emblemSub}`}>
      <div className="emblem-mark" aria-hidden="true">
        <span className="emblem-m">M</span>
        <span className="emblem-slash" />
        <span className="emblem-year">2046</span>
      </div>
      {withSub && (
        <div className="emblem-sub" aria-hidden="true">
          {t.emblemSub}
        </div>
      )}
    </div>
  )
}
