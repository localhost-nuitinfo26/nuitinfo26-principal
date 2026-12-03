import { forwardRef } from 'react'
import { TEXT_STEPS, skipIntro } from '../intro/IntroSequence'
import { useT } from '../lib/useT'
import { useStore } from '../state/store'
import { AccessibilityControls } from './AccessibilityControls'
import { Emblem } from './Emblem'
import { EntranceButton } from './EntranceButton'
import { SkipIcon } from './Icons'

const on = (step: number, at: number) => (step >= at ? 'is-on' : '')

/** Minimal cinematic overlay: corners + one centred composition + one action. */
export const HeroOverlay = forwardRef<HTMLButtonElement, { onEnter: () => void }>(function HeroOverlay({ onEnter }, ctaRef) {
  const t = useT()
  const phase = useStore((s) => s.phase)
  const step = useStore((s) => s.textStep)
  const leaving = phase === 'entering' || phase === 'entered'
  const S = TEXT_STEPS

  return (
    <div className={`overlay ${leaving ? 'is-leaving' : ''}`} data-phase={phase}>
      <header className="corner corner-top">
        <Emblem />
        <AccessibilityControls />
      </header>

      <main className="hero" aria-labelledby="hero-title">
        <p className={`kicker reveal ${on(step, S.kicker)}`}>{t.kicker}</p>
        <h1 id="hero-title" className="title">
          <span className={`title-word reveal ${on(step, S.title)}`}>{t.title}</span>
          <span className="sr-only"> </span>
          <span className={`title-year reveal ${on(step, S.year)}`}>2046</span>
        </h1>
        <p className={`subtitle reveal ${on(step, S.subtitle)}`}>{t.subtitle}</p>
        <p className={`tagline reveal ${on(step, S.tagline)}`}>{t.tagline}</p>
        <EntranceButton ref={ctaRef} visible={step >= S.cta && phase === 'ready'} onEnter={onEnter} />
      </main>

      <footer className={`corner corner-bottom reveal-soft ${on(step, S.chrome)}`}>
        <div className="era">
          <span className="era-text">{t.era}</span>
          <span className="era-line" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} className={i === 0 || i === 8 ? 'major' : ''} />
            ))}
          </span>
        </div>
        <p className="status">
          <span className="status-dot" aria-hidden="true" />
          {t.status}
        </p>
      </footer>

      {phase === 'intro' && (
        <button type="button" className="skip" onClick={skipIntro}>
          {t.skip}
          <SkipIcon />
        </button>
      )}
    </div>
  )
})
