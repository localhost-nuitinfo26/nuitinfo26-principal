import { useEffect, useId, useRef, useState } from 'react'
import { LANGS, STRINGS, type Lang } from '../config/i18n'
import { audio } from '../audio/AudioController'
import { replayIntro } from '../intro/IntroSequence'
import { useT } from '../lib/useT'
import { useStore } from '../state/store'
import { AccessibilityIcon, SoundOffIcon, SoundOnIcon } from './Icons'

export function LanguageSelector() {
  const lang = useStore((s) => s.lang)
  const setLang = useStore((s) => s.setLang)
  const t = useT()
  return (
    <div className="lang" role="group" aria-label={t.language}>
      {LANGS.map((l: Lang) => (
        <button
          key={l}
          type="button"
          className="ctl lang-btn"
          lang={l}
          aria-pressed={lang === l}
          aria-label={STRINGS[l].langName}
          onClick={() => setLang(l)}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

export function SoundToggle() {
  const sound = useStore((s) => s.sound)
  const setSound = useStore((s) => s.setSound)
  const t = useT()
  return (
    <button
      type="button"
      className="ctl icon-btn"
      aria-pressed={sound}
      aria-label={sound ? t.soundOn : t.soundOff}
      title={sound ? t.soundOn : t.soundOff}
      onClick={async () => {
        if (sound) {
          audio.disable()
          setSound(false)
        } else {
          await audio.enable()
          setSound(true)
        }
      }}
    >
      {sound ? <SoundOnIcon /> : <SoundOffIcon />}
    </button>
  )
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (b: boolean) => void; label: string; hint: string }) {
  const id = useId()
  return (
    <div className="a11y-row">
      <input id={id} type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-describedby={`${id}-hint`} />
      <label htmlFor={id}>
        <span className="a11y-label">{label}</span>
        <span className="a11y-hint" id={`${id}-hint`}>
          {hint}
        </span>
      </label>
    </div>
  )
}

function AccessibilityPanel() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const reduced = useStore((s) => s.reducedMotion)
  const contrast = useStore((s) => s.highContrast)
  const setReduced = useStore((s) => s.setReducedMotion)
  const setContrast = useStore((s) => s.setHighContrast)
  const phase = useStore((s) => s.phase)
  const btn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>('input, button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <div className="a11y">
      <button
        ref={btn}
        type="button"
        className="ctl icon-btn"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t.accessibility}
        title={t.accessibility}
        onClick={() => setOpen((o) => !o)}
      >
        <AccessibilityIcon />
      </button>
      <div ref={panel} id={panelId} className="a11y-panel" role="group" aria-label={t.accessibility} hidden={!open}>
        <p className="a11y-title">{t.accessibility}</p>
        <Switch checked={reduced} onChange={setReduced} label={t.reducedMotion} hint={t.reducedMotionHint} />
        <Switch checked={contrast} onChange={setContrast} label={t.highContrast} hint={t.highContrastHint} />
        <button
          type="button"
          className="text-btn"
          disabled={phase === 'loading' || phase === 'entering' || phase === 'entered'}
          onClick={() => {
            setOpen(false)
            replayIntro()
          }}
        >
          {t.replayIntro}
        </button>
      </div>
    </div>
  )
}

/** Top-right cluster: language, sound, accessibility. */
export function AccessibilityControls() {
  const t = useT()
  return (
    <nav className="controls" aria-label={t.settings}>
      <LanguageSelector />
      <span className="controls-sep" aria-hidden="true" />
      <SoundToggle />
      <AccessibilityPanel />
    </nav>
  )
}
