import { useEffect, useRef, useState, type FormEvent } from 'react'
import { audio } from '../../audio/AudioController'
import { JOURNEYS, type Journey } from '../../config/atriumI18n'
import { LANGS, STRINGS, type Lang } from '../../config/i18n'
import { useAtrium, type InteractableId } from '../../state/atrium'
import { DEFAULT_PREFS, useStore, type InteractionMode } from '../../state/store'
import { Switch } from '../../ui/AccessibilityControls'
import { askNour } from '../conversation'
import { dialogue, sayAside } from '../dialogue'
import { flow } from '../flow'
import { voice } from '../voice'
import { Dialog } from './Dialog'
import { useAT } from './useAT'

/* ------------------------------------------------------------------ */
export function CorePanel() {
  const t = useAT()
  return (
    <Dialog className="at-side" kicker={t.location} title={t.coreTitle} onClose={flow.closePanel} closeLabel={t.controls.close}>
      <p className="at-lead">{t.coreBody}</p>
      <p className="at-small">{t.descriptions.core}</p>
      <button type="button" className="at-btn primary" onClick={flow.closePanel} data-autofocus>
        {t.controls.close}
      </button>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
export function GatePanel() {
  const t = useAT()
  const gate = useAtrium((s) => s.gate)
  const simple = useStore((s) => s.prefs.mode === 'simple')
  if (!gate) return null
  const g = t.gates[gate]
  return (
    <Dialog className={`at-side gate-${gate}`} kicker={`${g.numeral} · ${t.location}`} title={g.inscription} onClose={flow.closePanel} closeLabel={t.controls.close}>
      <p className="at-subtitle">{g.subtitle}</p>
      <figure className="at-quote">
        <blockquote>{simple ? g.nourSimple : g.nour}</blockquote>
        <figcaption>— {t.nourName}</figcaption>
      </figure>
      <p className="at-small">{t.descriptions.gates[gate]}</p>
      <div className="at-actions">
        <button type="button" className="at-btn primary" onClick={flow.confirmJourney} data-autofocus>
          {t.gatePanel.begin}
        </button>
        <button type="button" className="at-btn ghost" onClick={flow.closePanel}>
          {t.gatePanel.notNow}
        </button>
      </div>
      {gate !== 'guided' && <p className="at-small at-muted">{t.gatePanel.destinationNote}</p>}
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
export interface AskPanelProps {
  /** Close handler (the atrium's by default). */
  onClose?: () => void
  /** Extra context sent with each question (location, exhibit, era…). */
  context?: Record<string, unknown>
  /** Scripted fallback for this place (used, and labelled, when the AI is unavailable). */
  scripted?: (question: string, lang: Lang) => string
  /** Suggested questions (the atrium's by default). */
  suggestions?: string[]
}

export function AskPanel({ onClose = flow.closePanel, context, scripted, suggestions }: AskPanelProps = {}) {
  const t = useAT()
  const lang = useStore((s) => s.lang)
  const simplified = useStore((s) => s.prefs.mode === 'simple')
  const log = useAtrium((s) => s.askLog)
  const asking = useAtrium((s) => s.asking)
  const journey = useAtrium((s) => s.journey)
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  const [fallback, setFallback] = useState(false)
  const end = useRef<HTMLLIElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [log.length, asking])

  const ask = async (question: string) => {
    const text = question.trim()
    if (!text) {
      setError(t.ask.empty)
      return
    }
    setError('')
    setQ('')
    const st = useAtrium.getState()
    const history = st.askLog
    st.pushAsk({ role: 'user', text })
    st.setAsking(true)
    st.setNour('thinking')
    const nearby = st.prompt
    const res = await askNour(text, lang, history, { nearby, journey, simplified, ...context }, scripted)
    const s2 = useAtrium.getState()
    s2.setAsking(false)
    s2.pushAsk({ role: 'assistant', text: res.answer, source: res.source })
    if (res.source === 'scripted') setFallback(true)
    if (s2.panel === 'ask') sayAside(res.answer, 'speaking', 'listening')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void ask(q)
  }

  return (
    <Dialog className="at-side at-ask" kicker={t.nourRole} title={t.ask.title} onClose={onClose} closeLabel={t.controls.close} initialFocus="input">
      <ol className="at-chat" aria-live="polite" aria-busy={asking}>
        {log.map((m, i) => (
          <li key={i} className={`at-msg ${m.role}`}>
            <p>{m.text}</p>
            {m.role === 'assistant' && <span className={`at-source ${m.source}`}>{m.source === 'ai' ? t.ask.sourceAi : t.ask.sourceScripted}</span>}
          </li>
        ))}
        {asking && (
          <li className="at-msg assistant thinking">
            <p>{t.ask.thinking}</p>
          </li>
        )}
        <li ref={end} aria-hidden="true" className="at-chat-end" />
      </ol>
      {fallback && <p className="at-small at-muted">{t.ask.sourceNote}</p>}
      <form className="at-ask-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="ask-q">
          {t.ask.label}
        </label>
        <input id="ask-q" type="text" value={q} maxLength={500} autoComplete="off" placeholder={t.ask.placeholder} onChange={(e) => setQ(e.target.value)} disabled={asking} aria-invalid={!!error} aria-describedby={error ? 'ask-err' : undefined} />
        <button type="submit" className="at-btn primary" disabled={asking}>
          {t.ask.send}
        </button>
      </form>
      {error && (
        <p id="ask-err" className="at-small at-error" role="alert">
          {error}
        </p>
      )}
      <ul className="at-chips" aria-label={t.ask.title}>
        {(suggestions ?? t.ask.suggestions).map((s) => (
          <li key={s}>
            <button type="button" className="at-chip" disabled={asking} onClick={() => void ask(s)}>
              {s}
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
const MODES: InteractionMode[] = ['text-voice', 'text', 'audio', 'simple']

export function PersonalizePanel({ onClose = flow.closePanel }: { onClose?: () => void } = {}) {
  const t = useAT()
  const lang = useStore((s) => s.lang)
  const setLang = useStore((s) => s.setLang)
  const prefs = useStore((s) => s.prefs)
  const setPrefs = useStore((s) => s.setPrefs)
  const sound = useStore((s) => s.sound)
  const setSound = useStore((s) => s.setSound)
  const reduced = useStore((s) => s.reducedMotion)
  const setReduced = useStore((s) => s.setReducedMotion)
  const contrast = useStore((s) => s.highContrast)
  const setContrast = useStore((s) => s.setHighContrast)
  const experience = useAtrium((s) => s.experience)
  const first = experience === 'PERSONALIZATION'
  const P = t.personalize
  const wantsVoice = prefs.mode !== 'text'

  return (
    <Dialog className="at-center at-personalize" kicker={t.nourName} title={P.title} onClose={onClose} closeLabel={t.controls.close}>
      <p className="at-lead">{t.personalizeAsk}</p>
      <fieldset className="at-field">
        <legend>{P.language}</legend>
        <div className="at-seg">
          {LANGS.map((l: Lang) => (
            <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {STRINGS[l].langName}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="at-field">
        <legend>{P.modeLabel}</legend>
        <div className="at-radios">
          {MODES.map((m) => (
            <label key={m} className="at-radio">
              <input type="radio" name="nour-mode" value={m} checked={prefs.mode === m} onChange={() => setPrefs({ mode: m })} />
              <span>{P.modes[m]}</span>
            </label>
          ))}
        </div>
        {wantsVoice && !sound && (
          <p className="at-note">
            {P.voiceNeedsSound}{' '}
            <button
              type="button"
              className="text-btn inline"
              onClick={async () => {
                await audio.enable()
                setSound(true)
              }}
            >
              {P.turnSoundOn}
            </button>
          </p>
        )}
        {wantsVoice && sound && !voice.available(lang) && <p className="at-note">{P.noVoice}</p>}
      </fieldset>
      <fieldset className="at-field">
        <legend>{P.access}</legend>
        <div className="at-switches">
          <Switch checked={reduced} onChange={setReduced} label={P.reducedMotion} hint="" />
          <Switch checked={contrast} onChange={setContrast} label={P.highContrast} hint="" />
          <Switch checked={prefs.largeText} onChange={(b) => setPrefs({ largeText: b })} label={P.largeText} hint="" />
          <Switch checked={prefs.captions} onChange={(b) => setPrefs({ captions: b })} label={P.captions} hint="" />
          <Switch checked={prefs.audioDescriptions} onChange={(b) => setPrefs({ audioDescriptions: b })} label={P.audioDescriptions} hint="" />
          <Switch checked={prefs.accessibleNav} onChange={(b) => setPrefs({ accessibleNav: b })} label={P.accessibleNav} hint="" />
          <Switch checked={prefs.keyboardHints} onChange={(b) => setPrefs({ keyboardHints: b })} label={P.keyboardHints} hint="" />
        </div>
      </fieldset>
      <p className="at-small at-muted">{P.privacy}</p>
      <div className="at-actions">
        <button type="button" className="at-btn primary" onClick={onClose}>
          {first ? P.begin : t.controls.close}
        </button>
        <button
          type="button"
          className="at-btn ghost"
          onClick={() => {
            setPrefs({ ...DEFAULT_PREFS })
            setReduced(matchMedia('(prefers-reduced-motion: reduce)').matches)
            setContrast(false)
            if (first) onClose()
          }}
        >
          {P.defaults}
        </button>
      </div>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
export function PauseMenu({ onExit }: { onExit: () => void }) {
  const t = useAT()
  const setPanel = useAtrium((s) => s.setPanel)
  const experience = useAtrium((s) => s.experience)
  const touch = matchMedia('(pointer: coarse)').matches
  const resume = () => {
    setPanel('none')
    dialogue.resume()
  }
  const free = experience === 'FREE_ATRIUM_EXPLORATION'
  return (
    <Dialog className="at-center at-pause" kicker={t.location} title={t.pause.title} onClose={resume} closeLabel={t.pause.resume}>
      <nav className="at-menu" aria-label={t.pause.title}>
        <button type="button" className="at-btn primary" onClick={resume} data-autofocus>
          {t.pause.resume}
        </button>
        {free && (
          <button
            type="button"
            className="at-btn ghost"
            onClick={() => {
              flow.resetPosition()
              resume()
            }}
          >
            {t.pause.reset}
          </button>
        )}
        <button type="button" className="at-btn ghost" onClick={() => flow.replayIntroduction()}>
          {t.pause.replay}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => setPanel('personalize')}>
          {t.pause.personalize}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => setPanel('text')}>
          {t.pause.textVersion}
        </button>
        <button type="button" className="at-btn ghost" onClick={onExit}>
          {t.pause.exit}
        </button>
      </nav>
      <section className="at-help" aria-label={t.pause.help}>
        <h3 className="at-kicker">{t.pause.help}</h3>
        <ul>
          {touch ? (
            <>
              <li>{t.keys.touchMove}</li>
              <li>{t.keys.touchLook}</li>
            </>
          ) : (
            <>
              <li>{t.keys.move}</li>
              <li>{t.keys.look}</li>
              <li>{t.keys.interact}</li>
              <li>{t.keys.reset}</li>
              <li>{t.keys.pause}</li>
            </>
          )}
        </ul>
      </section>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/** Accessible navigation: every destination in the hall, one press away. */
export function NavList({ persistent = false }: { persistent?: boolean }) {
  const t = useAT()
  const items: { id: InteractableId; label: string }[] = [
    { id: 'nour', label: t.nav.nour },
    { id: 'core', label: t.nav.core },
    ...JOURNEYS.map((j) => ({ id: `gate:${j}` as InteractableId, label: `${t.gates[j].numeral} · ${t.nav.gate(t.gates[j].inscription)}` })),
    { id: 'exit', label: t.nav.exit },
  ]
  const list = (
    <ul className="at-nav-list">
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" className="at-nav-btn" onClick={() => flow.guideTo(it.id)}>
            {it.label}
          </button>
        </li>
      ))}
    </ul>
  )
  if (persistent)
    return (
      <nav className="at-nav-persistent" aria-label={t.nav.title}>
        <p className="at-kicker">{t.nav.title}</p>
        {list}
      </nav>
    )
  return (
    <Dialog className="at-side" kicker={t.location} title={t.nav.title} onClose={flow.closePanel} closeLabel={t.controls.close}>
      <nav aria-label={t.nav.title}>{list}</nav>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/**
 * The whole atrium as plain text: the accessible alternative to the 3D scene,
 * and the atrium itself when WebGL is unavailable.
 */
export function TextVersion({ standalone = false, onChoose, onExit }: { standalone?: boolean; onChoose: (j: Journey) => void; onExit: () => void }) {
  const t = useAT()
  const simple = useStore((s) => s.prefs.mode === 'simple')
  const body = (
    <>
      <p className="at-lead">{t.textVersion.intro}</p>
      <p>{t.descriptions.arrival}</p>
      <p>{t.descriptions.nour}</p>
      <h3 className="at-h3">{t.textVersion.transcript}</h3>
      <div className="at-transcript">
        {(simple ? t.introSimple : t.intro).map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      <h3 className="at-h3">{t.coreTitle}</h3>
      <p>{t.coreBody}</p>
      <p className="at-small">{t.descriptions.core}</p>
      <h3 className="at-h3">{t.textVersion.journeys}</h3>
      <ul className="at-journeys">
        {JOURNEYS.map((j) => (
          <li key={j} className={`gate-${j}`}>
            <h4>
              <span className="at-numeral">{t.gates[j].numeral}</span> {t.gates[j].inscription}
            </h4>
            <p className="at-subtitle">{t.gates[j].subtitle}</p>
            <p>{simple ? t.gates[j].nourSimple : t.gates[j].nour}</p>
            <p className="at-small">{t.descriptions.gates[j]}</p>
            <button type="button" className="at-btn primary" onClick={() => onChoose(j)}>
              {t.textVersion.choose}: {t.gates[j].inscription}
            </button>
          </li>
        ))}
      </ul>
      <div className="at-actions">
        {!standalone && (
          <button type="button" className="at-btn ghost" onClick={flow.closePanel}>
            {t.textVersion.back}
          </button>
        )}
        <button type="button" className="at-btn ghost" onClick={onExit}>
          {t.pause.exit}
        </button>
      </div>
    </>
  )
  if (standalone)
    return (
      <main className="at-text-page" aria-labelledby="tv-title">
        <p className="at-kicker">MUSEUM 2046 · {t.location}</p>
        <h1 id="tv-title" className="at-dialog-title">
          {t.textVersion.title}
        </h1>
        {body}
      </main>
    )
  return (
    <Dialog className="at-center at-text" kicker={t.location} title={t.textVersion.title} onClose={flow.closePanel} closeLabel={t.textVersion.back}>
      {body}
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/** Where a journey leads, until the next chapter is built. Says so plainly. */
export function JourneyPlaceholder({ journey, onBack }: { journey: Journey; onBack: () => void }) {
  const t = useAT()
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    btn.current?.focus()
  }, [])
  const g = t.gates[journey]
  return (
    <section className={`at-destination gate-${journey}`} role="dialog" aria-modal="true" aria-labelledby="dest-title">
      <p className="at-dev-label">{t.destination.label}</p>
      <p className="at-numeral big" aria-hidden="true">
        {g.numeral}
      </p>
      <h2 id="dest-title" className="at-dest-title">
        {t.destination.title(g.inscription)}
      </h2>
      <p className="at-subtitle">{g.subtitle}</p>
      <p className="at-dest-body">{t.destination.body}</p>
      <button ref={btn} type="button" className="at-btn primary" onClick={onBack}>
        {t.destination.back}
      </button>
    </section>
  )
}

/** Reads the current interaction prompt for the HUD. */
export function promptLabel(t: ReturnType<typeof useAT>, id: InteractableId) {
  if (id === 'core') return t.prompts.core
  if (id === 'nour') return t.prompts.nour
  if (id === 'exit') return t.prompts.exit
  const j = id.slice(5) as Journey
  return t.prompts.gate(`${t.gates[j].numeral} · ${t.gates[j].inscription}`)
}

