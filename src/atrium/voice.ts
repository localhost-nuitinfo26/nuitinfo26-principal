import type { Lang } from '../config/i18n'

/**
 * NOUR's voice: the browser's own speech synthesis (Web Speech API). Nothing is
 * downloaded or sent anywhere. Availability depends on the voices installed on
 * the visitor's device; when there is none for the language, subtitles carry
 * everything.
 */
const LANG_TAG: Record<Lang, string> = { en: 'en', fr: 'fr', ar: 'ar' }
// Prefer voices whose names are known feminine system voices, to match NOUR's character.
const PREFERRED = /female|zira|aria|jenny|samantha|serena|sonia|libby|natasha|hortense|julie|denise|amelie|amélie|audrey|marie|elsa|vivienne|hoda|salma|zariyah|laila|google (us|uk) english female|google français/i

let voices: SpeechSynthesisVoice[] = []
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

function refresh() {
  if (synth) voices = synth.getVoices()
}
if (synth) {
  refresh()
  synth.addEventListener?.('voiceschanged', refresh)
}

function pick(lang: Lang) {
  const tag = LANG_TAG[lang]
  const list = voices.filter((v) => v.lang.toLowerCase().startsWith(tag))
  return list.find((v) => PREFERRED.test(v.name)) ?? list.find((v) => v.localService) ?? list[0] ?? null
}

let current: SpeechSynthesisUtterance | null = null

export const voice = {
  supported: !!synth,
  available(lang: Lang) {
    if (!synth) return false
    if (!voices.length) refresh()
    return !!pick(lang)
  },
  /** Speak a line. Returns false when no voice could be used (the caller then times the line itself). */
  speak(text: string, lang: Lang, handlers: { onEnd: () => void; onBoundary?: () => void }) {
    if (!synth) return false
    const v = pick(lang)
    if (!v) return false
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.voice = v
    u.lang = v.lang
    u.rate = lang === 'ar' ? 0.92 : 0.96
    u.pitch = 1.04
    u.volume = 0.95
    let ended = false
    const end = () => {
      if (ended || current !== u) return
      ended = true
      current = null
      handlers.onEnd()
    }
    u.onend = end
    u.onerror = end
    u.onboundary = () => handlers.onBoundary?.()
    current = u
    synth.speak(u)
    return true
  },
  cancel() {
    current = null
    synth?.cancel()
  },
  get speaking() {
    return current !== null
  },
}
