import { useEffect, useRef, useState } from 'react'
import { audio } from '../../audio/AudioController'
import { useAtrium } from '../../state/atrium'
import { useStore } from '../../state/store'
import { NextIcon, PauseIcon, PlayIcon, ReplayIcon, SkipIcon, SoundOffIcon, SoundOnIcon } from '../../ui/Icons'
import { dialogue, voiceUsable, voiceWanted } from '../dialogue'
import { voice } from '../voice'
import { useAT } from './useAT'

/**
 * NOUR's subtitles and dialogue controls. Semantic HTML; the current line is in
 * a polite live region so screen readers follow the conversation.
 */
export function DialoguePanel() {
  const t = useAT()
  const d = useAtrium((s) => s.dialogue)
  const muted = useAtrium((s) => s.voiceMuted)
  const setMuted = useAtrium((s) => s.setVoiceMuted)
  const sound = useStore((s) => s.sound)
  const setSound = useStore((s) => s.setSound)
  const prefs = useStore((s) => s.prefs)
  const lang = useStore((s) => s.lang)
  const continueBtn = useRef<HTMLButtonElement>(null)
  const [, force] = useState(0)

  // voices load asynchronously in some browsers
  useEffect(() => {
    const id = window.setTimeout(() => force((n) => n + 1), 800)
    return () => window.clearTimeout(id)
  }, [lang])

  // a new conversation: offer Continue to keyboard users without stealing focus from a control
  const did = d?.id
  useEffect(() => {
    if (did && (document.activeElement === document.body || !document.activeElement)) continueBtn.current?.focus({ preventScroll: true })
  }, [did])

  if (!d) return null
  const lines = dialogue.lines(t)
  const line = lines[Math.min(d.index, lines.length - 1)] ?? ''
  const usable = voiceUsable()
  // captions can be hidden only when the voice actually carries the words
  const showText = prefs.captions || !usable
  const wantsVoice = prefs.mode !== 'text'

  return (
    <aside className={`at-dialogue ${showText ? '' : 'is-compact'}`} aria-label={`${t.nourName} — ${t.nourRole}`}>
      <header className="at-speaker">
        <span className="at-speaker-mark" aria-hidden="true" />
        <span className="at-speaker-name">{t.nourName}</span>
        <span className="at-speaker-role">{t.nourRole}</span>
        {lines.length > 1 && (
          <span className="at-progress" aria-hidden="true">
            {lines.map((_, i) => (
              <i key={i} className={i <= d.index ? 'on' : ''} />
            ))}
          </span>
        )}
      </header>
      <p className={`at-line ${showText ? '' : 'sr-only'}`} aria-live="polite" key={`${d.id}-${d.index}-${lang}`}>
        {line}
      </p>
      {wantsVoice && !sound && (
        <p className="at-note">
          {t.personalize.voiceNeedsSound}{' '}
          <button
            type="button"
            className="text-btn inline"
            onClick={async () => {
              await audio.enable()
              setSound(true)
              dialogue.refresh()
            }}
          >
            {t.personalize.turnSoundOn}
          </button>
        </p>
      )}
      {wantsVoice && sound && voice.supported && !voice.available(lang) && <p className="at-note">{t.personalize.noVoice}</p>}
      <div className="at-dialogue-controls" role="group" aria-label={t.nourName}>
        <button ref={continueBtn} type="button" className="at-btn primary" onClick={() => dialogue.next()}>
          {t.controls.continue}
          <NextIcon />
        </button>
        <button type="button" className="ctl icon-btn" onClick={() => dialogue.replay()} aria-label={t.controls.replay} title={t.controls.replay}>
          <ReplayIcon />
        </button>
        {d.paused ? (
          <button type="button" className="ctl icon-btn" onClick={() => dialogue.resume()} aria-label={t.controls.resume} title={t.controls.resume}>
            <PlayIcon />
          </button>
        ) : (
          <button type="button" className="ctl icon-btn" onClick={() => dialogue.pause()} aria-label={t.controls.pause} title={t.controls.pause}>
            <PauseIcon />
          </button>
        )}
        {voiceWanted() || muted ? (
          <button
            type="button"
            className="ctl icon-btn"
            aria-pressed={muted}
            onClick={() => {
              setMuted(!muted)
              dialogue.refresh()
            }}
            aria-label={muted ? t.controls.unmute : t.controls.mute}
            title={muted ? t.controls.unmute : t.controls.mute}
          >
            {muted ? <SoundOffIcon /> : <SoundOnIcon />}
          </button>
        ) : null}
        {lines.length > 1 && (
          <button type="button" className="at-btn ghost" onClick={() => dialogue.skip()}>
            {t.controls.skip}
            <SkipIcon />
          </button>
        )}
      </div>
    </aside>
  )
}
