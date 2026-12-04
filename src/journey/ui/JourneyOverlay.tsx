import { lazy, Suspense, useEffect, useState } from 'react'
import '../../styles/atrium.css'
import '../../styles/journey.css'
import { dialogue } from '../../atrium/dialogue'
import { DialoguePanel } from '../../atrium/ui/DialoguePanel'
import { Joystick } from '../../atrium/ui/Joystick'
import { AskPanel, PersonalizePanel } from '../../atrium/ui/Panels'
import { usePlayerInput, type InputController } from '../../controls/usePlayerInput'
import { journeyRuntime, useJourney } from '../../state/journey'
import { useStore } from '../../state/store'
import { LanguageSelector, SoundToggle } from '../../ui/AccessibilityControls'
import { AccessibilityIcon, ChatIcon, CompassIcon, PauseIcon } from '../../ui/Icons'
import { Emblem } from '../../ui/Emblem'
import { ERAS, isEra } from '../content'
import { journeyFlow, nextEra, onThematicWorlds, setJourneyAnnouncer } from '../flow'
import { journeyScripted } from '../scripted'
import { ExperiencePanel } from './experiences'
import { ArtifactPanel, ComparePanel, FinalPanel, InspectorBar, InstallationPanel, JourneyNav, JourneyPause, promptLabel, ResumeCard, ThematicPlaceholder, Timeline, useJT } from './panels'
import { TextJourney } from './TextJourney'
import { isThemePlace } from '../../themes/types'

/** Part 04 (the Hall of Knowledge and the thematic worlds) has its own HTML layer, loaded with it. */
const ThemeOverlay = lazy(() => import('../../themes/ui/ThemeOverlay'))
const ThemeText = lazy(() => import('../../themes/ui/ThemeOverlay').then((m) => ({ default: m.ThemeText })))

const J = () => useJourney.getState()
const exploring = () => {
  const e = J().experience
  return e === 'ERA_EXPLORATION' || e === 'CORRIDOR' || e === 'JOURNEY_COMPLETED'
}

/** The journey's rules for the shared input layer (same keys as the Grand Atrium). */
const journeyController: InputController = {
  freeNow: () => exploring() && J().panel === 'none' && !journeyRuntime.inputBlocked,
  escape() {
    const s = J()
    if (s.inspecting) journeyFlow.endInspect()
    else if (s.panel === 'pause') journeyFlow.resume()
    else if (s.panel === 'final' || s.panel === 'thematic') return
    else if (s.panel !== 'none') journeyFlow.closePanel()
    else journeyFlow.pause()
  },
  interact() {
    const p = J().prompt
    if (!p) return false
    journeyFlow.interact(p)
    return true
  },
  reset: () => journeyFlow.resetPosition(),
  lockLost: () => journeyFlow.pause(),
  setLocked: (b) => J().setPointerLocked(b),
  onPanelOpen: (cb) =>
    useJourney.subscribe((s, prev) => {
      if ((s.panel !== 'none' && prev.panel === 'none') || (s.experience !== prev.experience && !exploring())) cb()
    }),
}

export interface JourneyOverlayProps {
  /** Host callback for the "Continue to the Thematic Worlds" action (Part 04 placeholder). */
  onThematicWorlds?: () => void
}

/**
 * The journey's HTML layer: chronological HUD, the speculative label, prompts,
 * NOUR's dialogue, artifact / comparison / experience panels, the accessible
 * navigation and text version, and screen-reader announcements.
 */
export default function JourneyOverlay({ onThematicWorlds: onThematic }: JourneyOverlayProps) {
  const t = useJT()
  const webgl = useStore((s) => s.webgl)
  const lang = useStore((s) => s.lang)
  const sound = useStore((s) => s.sound)
  const prefs = useStore((s) => s.prefs)
  const experience = useJourney((s) => s.experience)
  const place = useJourney((s) => s.place)
  const panel = useJourney((s) => s.panel)
  const prompt = useJourney((s) => s.prompt)
  const inspecting = useJourney((s) => s.inspecting)
  const caption = useJourney((s) => s.caption)
  const resume = useJourney((s) => s.resume)
  const locked = useJourney((s) => s.pointerLocked)
  const artifact = useJourney((s) => s.artifact)
  const discovered = useJourney((s) => s.progress.discovered)
  const [announce, setAnnounce] = useState('')
  const [touch] = useState(() => matchMedia('(pointer: coarse)').matches)

  usePlayerInput(journeyController)

  useEffect(() => {
    setJourneyAnnouncer((text) => setAnnounce(text))
    const onAnnounce = (e: Event) => setAnnounce(String((e as CustomEvent).detail))
    const onInteract = (e: Event) => journeyFlow.interact(String((e as CustomEvent).detail))
    window.addEventListener('journey:announce', onAnnounce)
    window.addEventListener('journey:interact', onInteract)
    return () => {
      setJourneyAnnouncer(() => {})
      window.removeEventListener('journey:announce', onAnnounce)
      window.removeEventListener('journey:interact', onInteract)
    }
  }, [])
  useEffect(() => {
    onThematicWorlds(onThematic)
    return () => onThematicWorlds(undefined)
  }, [onThematic])
  useEffect(() => {
    dialogue.refresh()
  }, [lang, sound, prefs.mode])
  useEffect(() => {
    document.documentElement.dataset.text = prefs.largeText ? 'large' : 'normal'
    return () => {
      document.documentElement.dataset.text = 'normal'
    }
  }, [prefs.largeText])

  const backToAtrium = () => void journeyFlow.returnToAtrium()

  // No WebGL: the journey is its text version
  if (!webgl) {
    return (
      <div className="atrium-ui journey-ui is-text">
        <header className="corner corner-top at-top">
          <div className="at-loc">
            <Emblem withSub={false} />
            <span className="at-loc-name">{t.brand}</span>
          </div>
          <nav className="controls" aria-label={t.brand}>
            <LanguageSelector />
          </nav>
        </header>
        {isThemePlace(place) ? (
          <Suspense fallback={null}>
            <ThemeText standalone onAtrium={backToAtrium} />
          </Suspense>
        ) : (
          <TextJourney standalone onAtrium={backToAtrium} />
        )}
      </div>
    )
  }

  if (isThemePlace(place))
    return (
      <Suspense fallback={null}>
        <ThemeOverlay announce={announce} touch={touch} />
      </Suspense>
    )

  const era = isEra(place) ? ERAS[place] : null
  const spec = era?.kind === 'speculative'
  const free = experience === 'ERA_EXPLORATION' || experience === 'CORRIDOR' || experience === 'JOURNEY_COMPLETED'
  const sideOpen = panel === 'artifact' || panel === 'installation' || panel === 'compare'
  const showDialogue = !inspecting && (panel === 'none' || sideOpen)
  const n = era ? nextEra(era.id) : null
  const askContext = {
    location: t.askLocation(era ? `${era.id} — ${era.text[lang].title}` : t.corridor),
    era: era?.id ?? null,
    artifact,
    discovered,
    speculative: spec,
    nearby: prompt,
  }

  return (
    <div className={`atrium-ui journey-ui ${spec ? 'is-speculative' : ''}`} data-experience={experience ?? 'none'} data-place={place} style={{ '--era': era?.color ?? '#d4b477' } as React.CSSProperties}>
      <header className="corner corner-top at-top jr-top">
        <div className="at-loc jr-where">
          <Emblem withSub={false} />
          <p className="jr-here">
            <span className="jr-here-year">{era ? era.id : t.brand}</span>
            <span className="jr-here-title">{era ? era.text[lang].title : t.corridor}</span>
          </p>
        </div>
        <nav className="controls" aria-label={t.brand}>
          <LanguageSelector />
          <span className="controls-sep" aria-hidden="true" />
          <SoundToggle />
          <button type="button" className="ctl icon-btn" aria-label={t.pause.personalize} title={t.pause.personalize} onClick={() => journeyFlow.openPanel('personalize')} aria-haspopup="dialog">
            <AccessibilityIcon />
          </button>
          <button type="button" className="ctl icon-btn" aria-label={t.pause.title} title={t.pause.title} aria-haspopup="dialog" onClick={journeyFlow.pause}>
            <PauseIcon />
          </button>
        </nav>
      </header>

      <Timeline />

      {(spec || (place === 'corridor' && experience === 'NOUR_DIALOGUE')) && (
        <p className="jr-spec-label" role="note">
          <span aria-hidden="true">◇ </span>
          {t.speculative}
        </p>
      )}

      {caption && (
        <p className="jr-caption" aria-hidden="true">
          {caption}
        </p>
      )}

      {free && panel === 'none' && locked && <span className="at-crosshair" aria-hidden="true" />}

      {free && panel === 'none' && (
        <>
          {prompt && (
            <button type="button" className="at-prompt" onClick={() => journeyFlow.interact(prompt)}>
              <kbd>{touch ? t.prompts.tap : t.prompts.press}</kbd>
              <span>{promptLabel(t, lang, prompt, place)}</span>
            </button>
          )}
          <div className="at-actions-hud jr-actions-hud">
            <button type="button" className="at-btn ghost small" onClick={journeyFlow.openAsk}>
              <ChatIcon />
              {t.hud.ask}
            </button>
            <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.openPanel('nav')} aria-haspopup="dialog">
              <CompassIcon />
              {t.hud.explore}
            </button>
            {era && n && (
              <button type="button" className="at-btn ghost small" onClick={() => void journeyFlow.travelTo(n)}>
                {t.hud.next(n)}
              </button>
            )}
            {era?.id === '2046' && (
              <button type="button" className="at-btn ghost small" onClick={journeyFlow.finale}>
                {t.hud.finish}
              </button>
            )}
            <button type="button" className="at-btn ghost small" onClick={backToAtrium}>
              {t.hud.atrium}
            </button>
          </div>
          {prefs.accessibleNav && <JourneyNav persistent />}
          {touch && <Joystick />}
          {resume && place === 'corridor' && <ResumeCard era={resume} />}
        </>
      )}

      {showDialogue && <DialoguePanel />}

      {panel === 'artifact' && !inspecting && <ArtifactPanel />}
      {panel === 'installation' && <InstallationPanel />}
      {panel === 'compare' && !inspecting && <ComparePanel />}
      {panel === 'experience' && <ExperiencePanel />}
      {panel === 'ask' && <AskPanel onClose={journeyFlow.closePanel} context={askContext} scripted={journeyScripted} suggestions={t.askSuggestions} />}
      {panel === 'nav' && <JourneyNav />}
      {panel === 'pause' && <JourneyPause />}
      {panel === 'personalize' && <PersonalizePanel onClose={journeyFlow.closePanel} />}
      {panel === 'text' && <TextJourney onAtrium={backToAtrium} />}
      {panel === 'final' && <FinalPanel />}
      {panel === 'thematic' && <ThematicPlaceholder />}
      {inspecting && <InspectorBar />}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
