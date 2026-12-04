import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../../atrium/ui/Dialog'
import { useAT } from '../../atrium/ui/useAT'
import { sayAside } from '../../atrium/dialogue'
import { useAtrium } from '../../state/atrium'
import { journeyRuntime, useJourney } from '../../state/journey'
import { useStore } from '../../state/store'
import { Switch } from '../../ui/AccessibilityControls'
import { ARTIFACTS, artifactById, comparisonById, ERAS, isEra } from '../content'
import { JOURNEY_UI } from '../content/strings'
import { ERA_IDS, type EraId } from '../content/types'
import { journeyFlow, nextEra } from '../flow'
import { THEME_UI } from '../../themes/strings'
import { isWorld } from '../../themes/types'

export function useJT() {
  const lang = useStore((s) => s.lang)
  return JOURNEY_UI[lang]
}

export const TOTAL_ARTIFACTS = ARTIFACTS.length

/** Prompt text for an interactable id. */
const DEMO_GALLERY: Record<string, keyof ReturnType<typeof useJT>['scene']['galleries']> = {
  servers: 'cloud',
  core: 'core',
  robot: 'robotics',
  energy: 'energy',
  transit: 'transit',
  water: 'water',
  farm: 'farm',
  assist: 'assist',
  tree: 'tree',
  clinic: 'health',
  knowledge: 'knowledge',
  power: 'power',
  voyage: 'voyage',
}

export function promptLabel(t: ReturnType<typeof useJT>, lang: 'en' | 'fr' | 'ar', id: string, place: string) {
  if (id.startsWith('artifact:')) {
    const a = artifactById(id.slice(9))
    return a ? t.prompts.artifact(a.text[lang].title) : id
  }
  if (id.startsWith('marker:')) {
    const y = id.slice(7) as EraId
    return t.prompts.marker(y, ERAS[y].text[lang].title)
  }
  if (id === 'installation' && isEra(place)) return t.prompts.installation(ERAS[place].text[lang].installation.title)
  if (id === 'experience' && isEra(place)) return t.prompts.experience(ERAS[place].text[lang].experience.title)
  if (id === 'next' && isEra(place)) {
    const n = nextEra(place)
    return n ? `${t.hud.next(n)} — ${ERAS[n].text[lang].title}` : t.hud.finish
  }
  if (id.startsWith('demo:')) {
    const g = DEMO_GALLERY[id.slice(5)]
    return g ? t.scene.start(t.scene.galleries[g]) : id
  }
  if (id === 'door') return t.prompts.door
  if (id === 'atrium') return t.prompts.exit
  if (id === 'nour') return t.prompts.nour
  return id
}

/* ------------------------------------------------------------------ */
/** The compact chronological HUD: corridor, the five years, discovered artifacts. */
export function Timeline() {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const place = useJourney((s) => s.place)
  const exp = useJourney((s) => s.experience)
  const visited = useJourney((s) => s.progress.visited)
  const found = useJourney((s) => s.progress.discovered.length)
  const busy = exp === 'ERA_TRANSITION' || exp === 'ERA_LOADING' || exp === 'ERA_ARRIVAL' || exp === 'NOUR_DIALOGUE'
  return (
    <nav className="jr-timeline" aria-label={t.timeline}>
      <ol>
        <li>
          <button type="button" className={`jr-tl-corridor ${place === 'corridor' ? 'is-current' : ''}`} aria-current={place === 'corridor' ? 'location' : undefined} disabled={busy || place === 'corridor'} onClick={() => void journeyFlow.travelTo('corridor')} title={t.corridor}>
            <span aria-hidden="true">◎</span>
            <span className="sr-only">{t.corridor}</span>
          </button>
        </li>
        {ERA_IDS.map((y) => {
          const e = ERAS[y]
          const cur = place === y
          return (
            <li key={y} className={`${e.kind === 'speculative' ? 'is-spec' : ''} ${y === '2036' ? 'after-threshold' : ''}`} style={{ '--era': e.color } as React.CSSProperties}>
              <button type="button" className={`${cur ? 'is-current' : ''} ${visited.includes(y) ? 'is-visited' : ''}`} aria-current={cur ? 'location' : undefined} disabled={busy || cur} onClick={() => void journeyFlow.travelTo(y)}>
                <span className="jr-tl-dot" aria-hidden="true" />
                <span className="jr-tl-year">{y}</span>
                <span className="sr-only">
                  {' '}
                  {e.text[lang].title}
                  {cur ? ` — ${t.current}` : visited.includes(y) ? ` — ${t.visited}` : ''}
                  {e.kind === 'speculative' ? ` — ${t.speculativeShort}` : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <p className="jr-progress" aria-label={t.progress(found, TOTAL_ARTIFACTS)}>
        <span aria-hidden="true">◆ {t.progressShort(found, TOTAL_ARTIFACTS)}</span>
      </p>
    </nav>
  )
}

/* ------------------------------------------------------------------ */
function Sources({ id }: { id: string }) {
  const t = useJT()
  const a = artifactById(id)!
  return (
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
  )
}

/** The museum-style information overlay of an artifact. */
export function ArtifactPanel() {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const id = useJourney((s) => s.artifact)
  const listening = useAtrium((s) => !!id && s.dialogue?.id === `artifact-${id}`)
  if (!id) return null
  const a = artifactById(id)
  if (!a) return null
  const x = a.text[lang]
  const spec = a.kind === 'speculative'
  const h = spec ? t.artifact.speculative : t.artifact.historical
  return (
    <Dialog className={`at-side jr-artifact ${spec ? 'is-spec' : ''}`} kicker={`${isWorld(a.era) ? THEME_UI[lang].worlds[a.era].title : a.era} · ${t.categories[a.category]}`} title={x.title} onClose={journeyFlow.closePanel} closeLabel={t.artifact.close}>
      <p className={`jr-badge ${spec ? 'spec' : 'hist'}`}>{spec ? t.speculativeShort : t.historical}</p>
      <p className="jr-period">{x.period}</p>
      <div className="jr-tools" role="group" aria-label={x.title}>
        <button type="button" className="at-btn primary small" onClick={() => journeyFlow.inspect(id)} data-autofocus>
          {t.artifact.inspect}
        </button>
        <button type="button" className="at-btn ghost small" aria-pressed={listening} onClick={() => (listening ? journeyFlow.stopListening() : journeyFlow.listen(id))}>
          {listening ? t.artifact.stop : t.artifact.listen}
        </button>
        <button type="button" className="at-btn ghost small" onClick={journeyFlow.openAsk}>
          {t.artifact.ask}
        </button>
        {a.compare && (
          <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.openCompare(a.compare!)}>
            {t.artifact.compare}
          </button>
        )}
        {a.experience && (
          <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.openExperience(a.experience!)}>
            {t.artifact.experience}
          </button>
        )}
      </div>
      <h3 className="at-h3">{h.context}</h3>
      <p>{x.context}</p>
      <h3 className="at-h3">{h.why}</h3>
      <p>{x.why}</p>
      <h3 className="at-h3">{h.impact}</h3>
      <p>{x.impact}</p>
      <h3 className="at-h3">{h.sources}</h3>
      <Sources id={id} />
      <p className="at-small at-muted jr-access">{x.access}</p>
      <p className="at-small jr-discovered">◆ {t.artifact.discovered}</p>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/** Inspection toolbar: rotate, zoom, reset, describe; drag / wheel / keys on the view. */
export function InspectorBar() {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const target = journeyRuntime.inspectTarget
  const art = target ? artifactById(target) : undefined
  const cmp = useJourney((s) => s.compare)
  const rot = (dy: number, dx: number) => {
    const i = journeyRuntime.inspect
    i.rotY += dy
    i.rotX = Math.max(-1.2, Math.min(1.2, i.rotX + dx))
  }
  const zoom = (k: number) => {
    const i = journeyRuntime.inspect
    i.zoom = Math.max(0.6, Math.min(2.6, i.zoom * k))
  }
  const reset = () => Object.assign(journeyRuntime.inspect, { rotY: 0, rotX: 0, zoom: 1 })
  const describe = () => {
    let text = art?.text[lang].access
    if (!text && cmp && target?.startsWith('cmp:')) {
      const c = comparisonById(cmp)
      const side = target === 'cmp:0' ? c?.left : c?.right
      const aid = side?.artifact
      text = (aid && artifactById(aid)?.text[lang].access) || side?.label[lang]
    }
    if (text) {
      window.dispatchEvent(new CustomEvent('journey:announce', { detail: text }))
      sayAside(text, 'explaining', 'idle')
    }
  }
  useEffect(() => {
    const canvas = () => document.querySelector<HTMLCanvasElement>('.scene-canvas canvas')
    let drag: { x: number; y: number; id: number } | null = null
    const pts = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const down = (e: PointerEvent) => {
      if (e.target !== canvas()) return
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]
        pinch = Math.hypot(a.x - b.x, a.y - b.y)
      }
    }
    const move = (e: PointerEvent) => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch > 0) zoom(d / pinch)
        pinch = d
        return
      }
      if (!drag || e.pointerId !== drag.id) return
      rot((e.clientX - drag.x) * 0.01, (e.clientY - drag.y) * 0.008)
      drag.x = e.clientX
      drag.y = e.clientY
    }
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId)
      if (pts.size < 2) pinch = 0
      if (drag?.id === e.pointerId) drag = null
    }
    const wheel = (e: WheelEvent) => {
      if (e.target !== canvas()) return
      zoom(e.deltaY < 0 ? 1.1 : 0.9)
    }
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return
      if (e.key === 'ArrowLeft') rot(-0.25, 0)
      else if (e.key === 'ArrowRight') rot(0.25, 0)
      else if (e.key === 'ArrowUp') rot(0, -0.2)
      else if (e.key === 'ArrowDown') rot(0, 0.2)
      else if (e.key === '+' || e.key === '=') zoom(1.15)
      else if (e.key === '-') zoom(0.87)
      else if (e.key === '0') reset()
      else return
      e.preventDefault()
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }, [])
  const done = useRef<HTMLButtonElement>(null)
  useEffect(() => done.current?.focus({ preventScroll: true }), [])
  return (
    <section className="jr-inspector" role="toolbar" aria-label={t.inspect.title}>
      <p className="jr-inspector-hint">{t.inspect.hint}</p>
      <div className="jr-inspector-row">
        <button type="button" className="ctl icon-btn" onClick={() => rot(-0.35, 0)} aria-label={t.inspect.left} title={t.inspect.left}>
          ⟲
        </button>
        <button type="button" className="ctl icon-btn" onClick={() => rot(0.35, 0)} aria-label={t.inspect.right} title={t.inspect.right}>
          ⟳
        </button>
        <button type="button" className="ctl icon-btn" onClick={() => rot(0, -0.25)} aria-label={t.inspect.up} title={t.inspect.up}>
          ↑
        </button>
        <button type="button" className="ctl icon-btn" onClick={() => rot(0, 0.25)} aria-label={t.inspect.down} title={t.inspect.down}>
          ↓
        </button>
        <button type="button" className="ctl icon-btn" onClick={() => zoom(1.2)} aria-label={t.inspect.zoomIn} title={t.inspect.zoomIn}>
          +
        </button>
        <button type="button" className="ctl icon-btn" onClick={() => zoom(0.83)} aria-label={t.inspect.zoomOut} title={t.inspect.zoomOut}>
          −
        </button>
        <button type="button" className="at-btn ghost small" onClick={reset}>
          {t.inspect.reset}
        </button>
        <button type="button" className="at-btn ghost small" onClick={describe}>
          {t.inspect.describe}
        </button>
        <button ref={done} type="button" className="at-btn primary small" onClick={journeyFlow.endInspect}>
          {t.inspect.done}
        </button>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
export function InstallationPanel() {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const place = useJourney((s) => s.place)
  const discovered = useJourney((s) => s.progress.discovered)
  if (!isEra(place)) return null
  const era = ERAS[place]
  const e = era.text[lang]
  const spec = era.kind === 'speculative'
  return (
    <Dialog className={`at-side jr-installation ${spec ? 'is-spec' : ''}`} kicker={`${place} · ${e.title}`} title={e.installation.title} onClose={journeyFlow.closePanel} closeLabel={t.close}>
      {spec && <p className="jr-badge spec">{t.speculativeShort}</p>}
      <p className="at-lead">{e.installation.body}</p>
      <div className="jr-tools">
        <button type="button" className="at-btn primary small" onClick={() => journeyFlow.openExperience(era.experience)} data-autofocus>
          {t.prompts.experience(e.experience.title)}
        </button>
        <button type="button" className="at-btn ghost small" onClick={journeyFlow.openAsk}>
          {t.hud.ask}
        </button>
        {place === '2046' && (
          <button type="button" className="at-btn ghost small" onClick={journeyFlow.finale}>
            {t.hud.finish}
          </button>
        )}
      </div>
      <h3 className="at-h3">{t.nav.artifacts}</h3>
      <ul className="at-nav-list">
        {era.artifacts.map((id) => (
          <li key={id}>
            <button type="button" className="at-nav-btn" onClick={() => journeyFlow.openArtifactFromList(id)}>
              {artifactById(id)?.text[lang].title}
              {discovered.includes(id) && <span className="jr-seen"> ◆ {t.nav.seen}</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="at-small at-muted">{e.summary}</p>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
export function ComparePanel() {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const id = useJourney((s) => s.compare)
  const c = id ? comparisonById(id) : undefined
  if (!c) return null
  const x = c.text[lang]
  const side = (s: typeof c.left, k: 'cmp:0' | 'cmp:1') => {
    const a = s.artifact ? artifactById(s.artifact) : undefined
    const spec = ERAS[s.era].kind === 'speculative'
    return (
      <li className={spec ? 'is-spec' : ''}>
        <p className="at-kicker">
          {s.era} {spec ? `· ${t.speculativeShort}` : ''}
        </p>
        <p className="jr-cmp-label">{s.label[lang]}</p>
        <div className="jr-tools">
          <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.inspect(k)}>
            {t.artifact.inspect}
          </button>
          {a && (
            <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.openArtifact(a.id)}>
              {t.compare.open(a.text[lang].title)}
            </button>
          )}
        </div>
      </li>
    )
  }
  return (
    <Dialog className={`at-side jr-compare ${c.speculative ? 'is-spec' : ''}`} kicker={`${t.compare.kicker} · ${t.categories[c.category]}`} title={x.title} onClose={journeyFlow.closePanel} closeLabel={t.close}>
      {c.speculative && <p className="jr-badge spec">{t.compare.speculativeNote}</p>}
      <ul className="jr-cmp-sides">
        {side(c.left, 'cmp:0')}
        {side(c.right, 'cmp:1')}
      </ul>
      <h3 className="at-h3">{t.compare.changed}</h3>
      <p>{x.changed}</p>
      <h3 className="at-h3">{t.compare.benefits}</h3>
      <p>{x.benefits}</p>
      <h3 className="at-h3">{t.compare.limitations}</h3>
      <p>{x.limitations}</p>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/** Accessible navigation: everything in this place, one press away (no first-person controls needed). */
export function JourneyNav({ persistent = false }: { persistent?: boolean }) {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const place = useJourney((s) => s.place)
  const discovered = useJourney((s) => s.progress.discovered)
  const items: { key: string; label: string; act: () => void }[] = []
  if (isEra(place)) {
    const era = ERAS[place]
    items.push({ key: 'installation', label: `${t.nav.installation}: ${era.text[lang].installation.title}`, act: () => journeyFlow.guideTo('installation') })
    for (const id of era.artifacts) {
      const a = artifactById(id)
      if (a) items.push({ key: id, label: `${a.text[lang].title}${discovered.includes(id) ? ` ◆ ${t.nav.seen}` : ''}`, act: () => journeyFlow.openArtifactFromList(id) })
    }
    items.push({ key: 'experience', label: `${t.nav.experience}: ${era.text[lang].experience.title}`, act: () => journeyFlow.openExperience(era.experience) })
    items.push({ key: 'corridor', label: t.nav.corridor, act: () => void journeyFlow.travelTo('corridor') })
  } else {
    for (const y of ERA_IDS) items.push({ key: y, label: `${y} — ${ERAS[y].text[lang].title}`, act: () => void journeyFlow.travelTo(y) })
  }
  items.push({ key: 'atrium', label: t.nav.atrium, act: () => void journeyFlow.returnToAtrium() })
  const list = (
    <ul className="at-nav-list">
      {items.map((it) => (
        <li key={it.key}>
          <button type="button" className="at-nav-btn" onClick={it.act}>
            {it.label}
          </button>
        </li>
      ))}
      <li>
        <button type="button" className="at-nav-btn" onClick={() => journeyFlow.openPanel('text')}>
          {t.nav.text}
        </button>
      </li>
    </ul>
  )
  if (persistent)
    return (
      <nav className="at-nav-persistent jr-nav-persistent" aria-label={t.nav.title}>
        <p className="at-kicker">{t.nav.title}</p>
        {list}
      </nav>
    )
  return (
    <Dialog className="at-side" kicker={isEra(place) ? `${place} · ${ERAS[place].text[lang].title}` : t.corridor} title={t.nav.title} onClose={journeyFlow.closePanel} closeLabel={t.close}>
      <nav aria-label={t.nav.title}>{list}</nav>
      {isEra(place) && (
        <>
          <h3 className="at-h3">{t.nav.travel}</h3>
          <ul className="at-nav-list">
            {ERA_IDS.filter((y) => y !== place).map((y) => (
              <li key={y}>
                <button type="button" className="at-nav-btn" onClick={() => void journeyFlow.travelTo(y)}>
                  {y} — {ERAS[y].text[lang].title}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
export function JourneyPause() {
  const t = useJT()
  const at = useAT()
  const auto = useJourney((s) => s.progress.autoNarration)
  const update = useJourney((s) => s.update)
  const [confirm, setConfirm] = useState(false)
  const touch = matchMedia('(pointer: coarse)').matches
  return (
    <Dialog className="at-center at-pause" kicker={t.brand} title={t.pause.title} onClose={journeyFlow.resume} closeLabel={t.pause.resume}>
      <nav className="at-menu" aria-label={t.pause.title}>
        <button type="button" className="at-btn primary" onClick={journeyFlow.resume} data-autofocus>
          {t.pause.resume}
        </button>
        <button
          type="button"
          className="at-btn ghost"
          onClick={() => {
            journeyFlow.resetPosition()
            journeyFlow.resume()
          }}
        >
          {t.pause.reset}
        </button>
        <button type="button" className="at-btn ghost" onClick={journeyFlow.replayNarration}>
          {t.pause.replay}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => journeyFlow.openPanel('personalize')}>
          {t.pause.personalize}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => journeyFlow.openPanel('text')}>
          {t.pause.text}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => void journeyFlow.returnToAtrium()}>
          {t.pause.atrium}
        </button>
      </nav>
      <div className="at-switches jr-auto">
        <Switch checked={auto} onChange={(b) => update(() => ({ autoNarration: b }))} label={t.pause.auto} hint={t.pause.autoHint} />
      </div>
      {confirm ? (
        <div className="jr-confirm" role="alertdialog" aria-label={t.pause.restart}>
          <p>{t.pause.restartConfirm}</p>
          <div className="at-actions">
            <button type="button" className="at-btn primary" onClick={journeyFlow.restart}>
              {t.pause.restartYes}
            </button>
            <button type="button" className="at-btn ghost" onClick={() => setConfirm(false)}>
              {at.controls.close}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="text-btn jr-restart" onClick={() => setConfirm(true)}>
          {t.pause.restart}
        </button>
      )}
      <section className="at-help" aria-label={at.pause.help}>
        <h3 className="at-kicker">{at.pause.help}</h3>
        <ul>
          {touch ? (
            <>
              <li>{at.keys.touchMove}</li>
              <li>{at.keys.touchLook}</li>
            </>
          ) : (
            <li>{t.pause.keys}</li>
          )}
        </ul>
      </section>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/** Offered on re-entry: continue where the visitor left off, or start again. */
export function ResumeCard({ era }: { era: EraId }) {
  const t = useJT()
  return (
    <section className="jr-resume" aria-label={t.brand}>
      <button type="button" className="at-btn primary" onClick={() => void journeyFlow.travelTo(era)}>
        {t.resume(era)}
      </button>
      <button type="button" className="at-btn ghost" onClick={journeyFlow.restart}>
        {t.pause.restart}
      </button>
    </section>
  )
}

/* ------------------------------------------------------------------ */
export function FinalPanel() {
  const t = useJT()
  const found = useJourney((s) => s.progress.discovered.length)
  const pr = useJourney((s) => s.progress.priorities)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => btn.current?.focus(), [])
  return (
    <section className="jr-final" role="dialog" aria-modal="true" aria-labelledby="jr-final-t">
      <p className="at-kicker">{t.brand} · 2006 — 2046</p>
      <h2 id="jr-final-t" className="jr-final-title">
        {t.final.title}
      </h2>
      <div className="jr-final-lines">
        {t.finale.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      <p className="at-small at-muted">
        {t.progress(found, TOTAL_ARTIFACTS)}
        {pr.length ? ` · ${pr.map((p) => t.priorities.options[p]).join(', ')}` : ''}
      </p>
      <div className="jr-final-actions">
        <button ref={btn} type="button" className="at-btn primary" onClick={() => void journeyFlow.returnToAtrium()}>
          {t.final.atrium}
        </button>
        <button type="button" className="at-btn ghost" onClick={journeyFlow.continueThematic}>
          {t.final.thematic}
        </button>
      </div>
      <button type="button" className="text-btn" onClick={journeyFlow.closeFinal}>
        {t.final.back}
      </button>
    </section>
  )
}

/** Part 04 is not built yet: say so plainly. */
export function ThematicPlaceholder() {
  const t = useJT()
  const at = useAT()
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => btn.current?.focus(), [])
  return (
    <section className="at-destination jr-thematic" role="dialog" aria-modal="true" aria-labelledby="jr-th-t">
      <p className="at-dev-label">{at.destination.label}</p>
      <h2 id="jr-th-t" className="at-dest-title">
        {t.final.placeholderTitle}
      </h2>
      <p className="at-dest-body">{t.final.placeholderBody}</p>
      <div className="jr-final-actions">
        <button ref={btn} type="button" className="at-btn primary" onClick={() => useJourney.getState().setPanel('final')}>
          {t.final.back}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => void journeyFlow.returnToAtrium()}>
          {t.final.atrium}
        </button>
      </div>
    </section>
  )
}
