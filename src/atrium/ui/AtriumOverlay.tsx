import { useEffect, useRef, useState } from 'react'
import '../../styles/atrium.css'
import type { Journey } from '../../config/atriumI18n'
import { atriumInput, useAtrium } from '../../state/atrium'
import { useStore } from '../../state/store'
import { LanguageSelector, SoundToggle } from '../../ui/AccessibilityControls'
import { AccessibilityIcon, ChatIcon, CompassIcon, PauseIcon, SkipIcon } from '../../ui/Icons'
import { Emblem } from '../../ui/Emblem'
import { dialogue } from '../dialogue'
import { flow, onJourneySelected, setAnnouncer } from '../flow'
import { DialoguePanel } from './DialoguePanel'
import { AskPanel, CorePanel, GatePanel, JourneyPlaceholder, NavList, PauseMenu, PersonalizePanel, TextVersion, promptLabel } from './Panels'
import { useAT } from './useAT'
import { useAtriumInput } from './useAtriumInput'

export interface AtriumOverlayProps {
  /** Return to the museum entrance. */
  onExit: () => void
  /** Navigation callback for the next chapters of the museum. */
  onJourneySelected?: (journey: Journey) => void
}

/** Virtual joystick (bottom-left) for touch screens. Looking is a drag on the view. */
function Joystick() {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const active = useRef<number | null>(null)
  const R = 46
  const update = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect()
    let x = e.clientX - (b.left + b.width / 2)
    let y = e.clientY - (b.top + b.height / 2)
    const l = Math.hypot(x, y)
    if (l > R) {
      x *= R / l
      y *= R / l
    }
    setKnob({ x, y })
    atriumInput.joyX = x / R
    atriumInput.joyY = y / R
  }
  const end = () => {
    active.current = null
    setKnob({ x: 0, y: 0 })
    atriumInput.joyX = 0
    atriumInput.joyY = 0
  }
  useEffect(() => end, [])
  return (
    <div
      ref={base}
      className="at-joystick"
      aria-hidden="true"
      onPointerDown={(e) => {
        active.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e)
      }}
      onPointerMove={(e) => active.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span className="at-joy-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  )
}

/**
 * The atrium's HTML layer: minimal HUD, the interaction prompt, NOUR's dialogue,
 * panels, touch controls and the screen-reader announcements.
 */
export default function AtriumOverlay({ onExit, onJourneySelected: onSelected }: AtriumOverlayProps) {
  const t = useAT()
  const webgl = useStore((s) => s.webgl)
  const lang = useStore((s) => s.lang)
  const sound = useStore((s) => s.sound)
  const prefs = useStore((s) => s.prefs)
  const experience = useAtrium((s) => s.experience)
  const panel = useAtrium((s) => s.panel)
  const setPanel = useAtrium((s) => s.setPanel)
  const prompt = useAtrium((s) => s.prompt)
  const destination = useAtrium((s) => s.destination)
  const locked = useAtrium((s) => s.pointerLocked)
  const hasDialogue = useAtrium((s) => s.dialogue !== null)
  const [announce, setAnnounce] = useState('')
  const [hint, setHint] = useState(false)
  const [touch] = useState(() => matchMedia('(pointer: coarse)').matches)
  const [textPick, setTextPick] = useState<Journey | null>(null)

  useAtriumInput()

  useEffect(() => {
    setAnnouncer((text) => setAnnounce(text))
    return () => setAnnouncer(() => {})
  }, [])
  useEffect(() => {
    onJourneySelected(onSelected)
    return () => onJourneySelected(undefined)
  }, [onSelected])

  // language, sound or voice mode changed mid-sentence: re-speak the current line
  useEffect(() => {
    dialogue.refresh()
  }, [lang, sound, prefs.mode])

  useEffect(() => {
    document.documentElement.dataset.text = prefs.largeText ? 'large' : 'normal'
    return () => {
      document.documentElement.dataset.text = 'normal'
    }
  }, [prefs.largeText])

  // first hand-over: show how to look around (desktop) for a few seconds
  const free = experience === 'FREE_ATRIUM_EXPLORATION'
  useEffect(() => {
    if (!free || touch) return
    setHint(true)
    const id = window.setTimeout(() => setHint(false), 9000)
    return () => window.clearTimeout(id)
  }, [free, touch])
  useEffect(() => {
    if (locked) setHint(false)
  }, [locked])

  useEffect(() => {
    if (experience === 'FREE_ATRIUM_EXPLORATION') setAnnounce(touch ? t.explorationHintTouch : t.explorationHint)
  }, [experience, touch, t])

  // No WebGL: the atrium is its text version
  if (!webgl) {
    return (
      <div className="atrium-ui is-text">
        <header className="corner corner-top at-top">
          <div className="at-loc">
            <Emblem withSub={false} />
            <span className="at-loc-name">{t.location}</span>
          </div>
          <nav className="controls" aria-label={t.location}>
            <LanguageSelector />
          </nav>
        </header>
        {textPick ? (
          <JourneyPlaceholder
            journey={textPick}
            onBack={() => {
              setTextPick(null)
            }}
          />
        ) : (
          <TextVersion
            standalone
            onExit={onExit}
            onChoose={(j) => {
              useAtrium.getState().setJourney(j)
              window.dispatchEvent(new CustomEvent('museum2046:journey-selected', { detail: { journey: j } }))
              onSelected?.(j)
              setTextPick(j)
            }}
          />
        )}
      </div>
    )
  }

  const arriving = experience === 'ATRIUM_ARRIVAL' || experience === 'NOUR_MATERIALIZATION'
  const pick = (j: Journey) => {
    const st = useAtrium.getState()
    st.setGate(j)
    st.setExperience('JOURNEY_SELECTION')
    flow.confirmJourney()
  }

  return (
    <div className={`atrium-ui ${destination ? 'has-destination' : ''}`} data-experience={experience ?? 'none'}>
      <header className="corner corner-top at-top">
        <div className="at-loc">
          <Emblem withSub={false} />
          <span className="at-loc-name">{t.location}</span>
        </div>
        <nav className="controls" aria-label={t.location}>
          <LanguageSelector />
          <span className="controls-sep" aria-hidden="true" />
          <SoundToggle />
          <button type="button" className="ctl icon-btn" aria-label={t.pause.personalize} title={t.pause.personalize} onClick={() => setPanel('personalize')} aria-haspopup="dialog">
            <AccessibilityIcon />
          </button>
          <button
            type="button"
            className="ctl icon-btn"
            aria-label={t.controls.pause}
            title={t.controls.pause}
            aria-haspopup="dialog"
            onClick={() => {
              dialogue.pause()
              setPanel('pause')
            }}
          >
            <PauseIcon />
          </button>
        </nav>
      </header>

      {arriving && (
        <button type="button" className="skip at-skip" onClick={flow.skipArrival}>
          {t.skipArrival}
          <SkipIcon />
        </button>
      )}

      {free && !destination && locked && <span className="at-crosshair" aria-hidden="true" />}

      {free && panel === 'none' && !destination && (
        <>
          {prompt && (
            <button type="button" className="at-prompt" onClick={() => flow.interact(prompt)}>
              <kbd>{touch ? t.prompts.tap : 'E'}</kbd>
              <span>{promptLabel(t, prompt)}</span>
            </button>
          )}
          <div className="at-actions-hud">
            <button type="button" className="at-btn ghost small" onClick={() => flow.interact('nour')}>
              <ChatIcon />
              {t.controls.ask}
            </button>
            <button type="button" className="at-btn ghost small" onClick={() => setPanel('nav')} aria-haspopup="dialog">
              <CompassIcon />
              {t.nav.open}
            </button>
          </div>
          {prefs.accessibleNav && <NavList persistent />}
          {hint && !hasDialogue && prefs.keyboardHints && (
            <div className="at-hint" role="note">
              <p>{t.pointerLockHint}</p>
              <ul>
                <li>{t.keys.move}</li>
                <li>{t.keys.interact}</li>
                <li>{t.keys.pause}</li>
              </ul>
            </div>
          )}
          {touch && <Joystick />}
        </>
      )}

      {!destination && panel === 'none' && <DialoguePanel />}

      {panel === 'core' && <CorePanel />}
      {panel === 'gate' && <GatePanel />}
      {panel === 'ask' && <AskPanel />}
      {panel === 'personalize' && <PersonalizePanel />}
      {panel === 'pause' && <PauseMenu onExit={onExit} />}
      {panel === 'nav' && <NavList />}
      {panel === 'text' && <TextVersion onChoose={pick} onExit={onExit} />}

      {destination && <JourneyPlaceholder journey={destination} onBack={flow.backFromDestination} />}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
