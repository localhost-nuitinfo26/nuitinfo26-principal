import { useT } from '../lib/useT'
import { LOAD_STEPS, useStore } from '../state/store'

/**
 * Phase 1 — Initialization. The bar reflects real milestones only:
 * typefaces loaded, scene code downloaded, materials generated, shaders compiled
 * and the first frames rendered.
 */
export function LoadingScreen({ leaving }: { leaving: boolean }) {
  const t = useT()
  const loaded = useStore((s) => s.loaded)
  const done = LOAD_STEPS.filter((s) => loaded[s]).length
  const pct = Math.round((done / LOAD_STEPS.length) * 100)
  const current = LOAD_STEPS.find((s) => !loaded[s])
  return (
    <div className={`loading ${leaving ? 'is-leaving' : ''}`} aria-hidden={leaving}>
      <div className="loading-inner">
        <svg className="loading-ring" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="54" className="lr-track" />
          <circle cx="60" cy="60" r="54" className="lr-fill" style={{ strokeDashoffset: 339.3 * (1 - done / LOAD_STEPS.length) }} />
          <circle cx="60" cy="60" r="44" className="lr-inner" />
          <text x="60" y="57" textAnchor="middle" className="lr-m">
            M
          </text>
          <text x="60" y="76" textAnchor="middle" className="lr-y">
            2046
          </text>
        </svg>
        <div
          className="loading-bar"
          role="progressbar"
          aria-label={t.loading}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-valuetext={`${pct}%${current ? ` — ${t.loadingSteps[current]}` : ''}`}
        >
          <span style={{ transform: `scaleX(${done / LOAD_STEPS.length})` }} />
        </div>
        <p className="loading-text">
          <span>{t.loading}</span>
          <span className="loading-pct">{String(pct).padStart(3, ' ')}%</span>
        </p>
        <p className="loading-step" aria-hidden="true">
          {current ? t.loadingSteps[current] : ' '}
        </p>
      </div>
    </div>
  )
}
