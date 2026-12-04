import { useState } from 'react'
import { Dialog } from '../../atrium/ui/Dialog'
import { addOnce, useJourney } from '../../state/journey'
import { useStore } from '../../state/store'
import { artifactById, COMPARISONS, ERAS } from '../content'
import { ERA_IDS } from '../content/types'
import { journeyFlow } from '../flow'
import { ExperienceBody } from './experiences'
import { TOTAL_ARTIFACTS, useJT } from './panels'

/**
 * The whole Chronos journey as text: every era, artifact, source, comparison
 * and interactive experience (the same interactions, as plain HTML controls).
 * The accessible alternative to the 3D journey, and the journey itself when
 * WebGL is unavailable.
 */
export function TextJourney({ standalone = false, onAtrium }: { standalone?: boolean; onAtrium: () => void }) {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const simple = useStore((s) => s.prefs.mode === 'simple')
  const discovered = useJourney((s) => s.progress.discovered)
  const update = useJourney((s) => s.update)
  const [thematic, setThematic] = useState(false)
  const seen = (id: string) => update((p) => ({ discovered: addOnce(p.discovered, id) }))

  if (thematic) return <ThematicPlaceholderText onBack={() => setThematic(false)} />

  const body = (
    <>
      <p className="at-lead">{t.text.intro}</p>
      <p className="at-small">{t.progress(discovered.length, TOTAL_ARTIFACTS)}</p>
      <nav aria-label={t.text.jump} className="jr-jump">
        <ul>
          {ERA_IDS.map((y) => (
            <li key={y}>
              <a href={`#tj-${y}`}>
                {y} — {ERAS[y].text[lang].title}
              </a>
            </li>
          ))}
          <li>
            <a href="#tj-compare">{t.text.comparisons}</a>
          </li>
        </ul>
      </nav>
      <section aria-labelledby="tj-corridor">
        <h2 id="tj-corridor" className="at-h3">
          {t.corridor}
        </h2>
        <p>{t.descriptions.corridor}</p>
        <div className="at-transcript">
          {t.guidedIntro.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      </section>
      {ERA_IDS.map((y) => {
        const era = ERAS[y]
        const e = era.text[lang]
        const spec = era.kind === 'speculative'
        return (
          <section key={y} id={`tj-${y}`} aria-labelledby={`tj-h-${y}`} className={`jr-text-era ${spec ? 'is-spec' : ''}`}>
            {y === '2036' && (
              <div className="jr-threshold-text">
                <p className="jr-badge spec">{t.speculative}</p>
                {t.threshold.map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
              </div>
            )}
            <h2 id={`tj-h-${y}`} className="jr-text-h2">
              <span className="jr-text-year">{y}</span> {e.title}
            </h2>
            <p className={`jr-badge ${spec ? 'spec' : 'hist'}`}>{spec ? t.speculative : t.historical}</p>
            <p className="at-subtitle">{e.subtitle}</p>
            <h3 className="at-h3">{t.text.room}</h3>
            <p>{e.arrival}</p>
            <h3 className="at-h3">{t.text.narration}</h3>
            <div className="at-transcript">
              {e.narration.map((l, i) => (
                <p key={i}>{l}</p>
              ))}
            </div>
            <h3 className="at-h3">
              {t.text.installation}: {e.installation.title}
            </h3>
            <p>{e.installation.body}</p>
            {!simple && <p className="at-small">{e.summary}</p>}
            <h3 className="at-h3">{t.text.artifacts}</h3>
            {era.artifacts.map((id) => {
              const a = artifactById(id)
              if (!a) return null
              const x = a.text[lang]
              const h = a.kind === 'speculative' ? t.artifact.speculative : t.artifact.historical
              return (
                <details key={id} className="jr-details jr-text-artifact" onToggle={(ev) => (ev.currentTarget as HTMLDetailsElement).open && seen(id)}>
                  <summary>
                    {x.title} <span className="at-small">({x.period})</span>
                    {discovered.includes(id) && <span className="jr-seen"> ◆ {t.nav.seen}</span>}
                  </summary>
                  {a.kind === 'speculative' && <p className="jr-badge spec">{t.speculativeShort}</p>}
                  <p className="at-small at-muted">{x.access}</p>
                  <h4>{h.context}</h4>
                  <p>{x.context}</p>
                  <h4>{h.why}</h4>
                  <p>{x.why}</p>
                  <h4>{h.impact}</h4>
                  <p>{x.impact}</p>
                  <h4>{h.sources}</h4>
                  <ul className="jr-sources">
                    {a.sources.map((s) => (
                      <li key={s.url}>
                        <a href={s.url} target="_blank" rel="noopener noreferrer">
                          {s.label}
                          <span className="sr-only"> {t.artifact.opensNewTab}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              )
            })}
            <h3 className="at-h3">
              {t.text.experience}: {e.experience.title}
            </h3>
            <p>{e.experience.intro}</p>
            <details className="jr-details">
              <summary>{t.prompts.experience(e.experience.title)}</summary>
              <ExperienceBody id={era.experience} inScene={false} />
            </details>
          </section>
        )
      })}
      <section id="tj-compare" aria-labelledby="tj-compare-h">
        <h2 id="tj-compare-h" className="jr-text-h2">
          {t.text.comparisons}
        </h2>
        {COMPARISONS.map((c) => {
          const x = c.text[lang]
          return (
            <article key={c.id} className="jr-text-cmp">
              <h3 className="at-h3">{x.title}</h3>
              {c.speculative && <p className="jr-badge spec">{t.compare.speculativeNote}</p>}
              <p>
                <b>{c.left.era}:</b> {c.left.label[lang]} — <b>{c.right.era}:</b> {c.right.label[lang]}
              </p>
              <h4>{t.compare.changed}</h4>
              <p>{x.changed}</p>
              <h4>{t.compare.benefits}</h4>
              <p>{x.benefits}</p>
              <h4>{t.compare.limitations}</h4>
              <p>{x.limitations}</p>
            </article>
          )
        })}
      </section>
      <section aria-labelledby="tj-final">
        <h2 id="tj-final" className="jr-text-h2">
          {t.final.title}
        </h2>
        <div className="at-transcript">
          {t.finale.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
        <div className="at-actions">
          <button type="button" className="at-btn primary" onClick={onAtrium}>
            {t.final.atrium}
          </button>
          <button
            type="button"
            className="at-btn ghost"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('museum2046:thematic-worlds', { detail: { priorities: useJourney.getState().progress.priorities } }))
              setThematic(true)
            }}
          >
            {t.final.thematic}
          </button>
        </div>
      </section>
    </>
  )
  if (standalone)
    return (
      <main className="at-text-page jr-text-page" aria-labelledby="tj-title">
        <p className="at-kicker">MUSEUM 2046 · {t.brand}</p>
        <h1 id="tj-title" className="at-dialog-title">
          {t.text.title}
        </h1>
        {body}
      </main>
    )
  return (
    <Dialog className="at-center at-text jr-text" kicker={t.brand} title={t.text.title} onClose={journeyFlow.closePanel} closeLabel={t.text.back}>
      {body}
      <div className="at-actions">
        <button type="button" className="at-btn ghost" onClick={journeyFlow.closePanel}>
          {t.text.back}
        </button>
      </div>
    </Dialog>
  )
}

function ThematicPlaceholderText({ onBack }: { onBack: () => void }) {
  const t = useJT()
  return (
    <main className="at-text-page jr-text-page">
      <p className="at-dev-label">{t.final.placeholderTitle}</p>
      <p>{t.final.placeholderBody}</p>
      <button type="button" className="at-btn primary" onClick={onBack}>
        {t.final.back}
      </button>
    </main>
  )
}

