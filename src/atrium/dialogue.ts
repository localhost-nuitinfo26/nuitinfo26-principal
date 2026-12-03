import { ATRIUM, type AtriumStrings } from '../config/atriumI18n'
import { atriumRuntime, useAtrium, type NourState } from '../state/atrium'
import { useStore } from '../state/store'
import { voice } from './voice'

/**
 * NOUR's dialogue system. A dialogue is a function of the current strings (so a
 * language change mid-sentence re-renders and re-speaks the current line), an
 * optional animation per line, and a completion callback.
 *
 * Lines advance on the end of speech (when the voice is used) or after a reading
 * time; the visitor can continue, pause, replay, skip and mute at any moment.
 */
export type LinesFn = (t: AtriumStrings) => string[]

interface Active {
  id: string
  lines: LinesFn
  anims: NourState[]
  after: NourState
  onDone?: () => void
}

let active: Active | null = null
let timer = 0
let energyTimer = 0
let token = 0

const strings = () => ATRIUM[useStore.getState().lang]

/** Whether NOUR's voice should be used right now. */
export function voiceWanted() {
  const s = useStore.getState()
  const mode = s.prefs.mode
  return s.sound && mode !== 'text' && !useAtrium.getState().voiceMuted
}
export function voiceUsable() {
  return voiceWanted() && voice.available(useStore.getState().lang)
}

function clearTimers() {
  window.clearTimeout(timer)
  window.clearInterval(energyTimer)
  atriumRuntime.speaking = false
  atriumRuntime.speechEnergy = 0
}

/** Reading time for a line when it is not spoken aloud. */
const readingTime = (text: string) => {
  const words = text.trim().split(/\s+/).length
  const simple = useStore.getState().prefs.mode === 'simple' ? 1.2 : 1
  return Math.min(10, Math.max(2.6, 1.4 + words * 0.36)) * 1000 * simple
}

function runLine() {
  clearTimers()
  const st = useAtrium.getState()
  const d = st.dialogue
  if (!active || !d) return
  const lines = active.lines(strings())
  if (d.index >= lines.length) {
    finish()
    return
  }
  if (d.paused) return
  const text = lines[d.index]
  const anim = active.anims[Math.min(d.index, active.anims.length - 1)] ?? 'speaking'
  st.setNour(anim)
  atriumRuntime.speaking = true
  const my = ++token
  const next = () => {
    if (my !== token) return
    advance()
  }
  let spoken = false
  if (voiceWanted()) {
    spoken = voice.speak(text, useStore.getState().lang, {
      onEnd: () => {
        atriumRuntime.speaking = false
        timer = window.setTimeout(next, 450)
      },
      onBoundary: () => {
        atriumRuntime.speechEnergy = 1
      },
    })
  }
  // speech energy: decays continuously; refreshed by word boundaries, or simulated while reading
  const started = performance.now()
  const dur = readingTime(text)
  energyTimer = window.setInterval(() => {
    const e = atriumRuntime.speechEnergy * 0.86
    const sim = !spoken && performance.now() - started < dur * 0.8 ? 0.35 + 0.25 * Math.abs(Math.sin(performance.now() / 160)) : 0
    atriumRuntime.speechEnergy = Math.max(e, sim)
  }, 50)
  if (!spoken) timer = window.setTimeout(next, dur)
}

function advance() {
  const st = useAtrium.getState()
  const d = st.dialogue
  if (!d) return
  st.setDialogue({ ...d, index: d.index + 1 })
  runLine()
}

function finish() {
  clearTimers()
  voice.cancel()
  const a = active
  active = null
  const st = useAtrium.getState()
  st.setDialogue(null)
  if (a) st.setNour(a.after)
  a?.onDone?.()
}

export const dialogue = {
  play(id: string, lines: LinesFn, opts: { anims?: NourState[]; after?: NourState; onDone?: () => void } = {}) {
    clearTimers()
    voice.cancel()
    active = { id, lines, anims: opts.anims ?? ['speaking'], after: opts.after ?? 'idle', onDone: opts.onDone }
    useAtrium.getState().setDialogue({ lines: [], index: 0, paused: false, id })
    runLine()
  },
  /** Current text lines, for the subtitle panel. */
  lines(t: AtriumStrings) {
    return active ? active.lines(t) : []
  },
  get id() {
    return active?.id ?? null
  },
  next() {
    token++
    voice.cancel()
    advance()
  },
  pause() {
    const d = useAtrium.getState().dialogue
    if (!d || d.paused) return
    token++
    clearTimers()
    voice.cancel()
    useAtrium.getState().setDialogue({ ...d, paused: true })
    useAtrium.getState().setNour('idle')
  },
  resume() {
    const d = useAtrium.getState().dialogue
    if (!d || !d.paused) return
    useAtrium.getState().setDialogue({ ...d, paused: false })
    runLine()
  },
  replay() {
    const d = useAtrium.getState().dialogue
    if (!d) return
    token++
    useAtrium.getState().setDialogue({ ...d, index: 0, paused: false })
    runLine()
  },
  /** Re-speak the current line (language or voice settings changed). */
  refresh() {
    const d = useAtrium.getState().dialogue
    if (!d || d.paused) return
    token++
    runLine()
  },
  skip() {
    token++
    finish()
  },
  /** Stop without running the completion callback. */
  stop() {
    token++
    clearTimers()
    voice.cancel()
    const a = active
    active = null
    useAtrium.getState().setDialogue(null)
    if (a) useAtrium.getState().setNour('idle')
  },
}

/** Say one line without the subtitle panel (the text is already on screen, e.g. in a panel). */
export function sayAside(text: string, anim: NourState = 'explaining', after: NourState = 'idle') {
  dialogue.stop()
  const st = useAtrium.getState()
  if (!voiceWanted()) {
    st.setNour(anim)
    window.clearTimeout(timer)
    timer = window.setTimeout(() => useAtrium.getState().nour === anim && useAtrium.getState().setNour(after), readingTime(text) * 0.7)
    return
  }
  st.setNour(anim)
  atriumRuntime.speaking = true
  const ok = voice.speak(text, useStore.getState().lang, {
    onEnd: () => {
      atriumRuntime.speaking = false
      atriumRuntime.speechEnergy = 0
      if (useAtrium.getState().nour === anim) useAtrium.getState().setNour(after)
    },
    onBoundary: () => (atriumRuntime.speechEnergy = 1),
  })
  if (!ok) {
    atriumRuntime.speaking = false
    timer = window.setTimeout(() => useAtrium.getState().nour === anim && useAtrium.getState().setNour(after), readingTime(text) * 0.7)
  }
  window.clearInterval(energyTimer)
  energyTimer = window.setInterval(() => (atriumRuntime.speechEnergy *= 0.86), 50)
}
