import { create } from 'zustand'
import type { Lang } from '../config/i18n'
import { detectTier, prefersHighContrast, prefersReducedMotion, type QualityTier } from '../lib/device'
import { director } from './director'

/**
 * loading   – black screen, real asset progress
 * intro     – cinematic reveal running (skippable)
 * ready     – hero composition, interactive
 * entering  – entrance transition into the portal
 * entered   – entrance complete (placeholder destination)
 */
export type Phase = 'loading' | 'intro' | 'ready' | 'entering' | 'entered'

/** Which 3D world the shared canvas is showing. */
export type World = 'exterior' | 'atrium' | 'journey'

export type InteractionMode = 'text-voice' | 'text' | 'audio' | 'simple'

export interface VisitorPrefs {
  mode: InteractionMode
  largeText: boolean
  captions: boolean
  audioDescriptions: boolean
  accessibleNav: boolean
  keyboardHints: boolean
}

export const DEFAULT_PREFS: VisitorPrefs = {
  mode: 'text-voice',
  largeText: false,
  captions: true,
  audioDescriptions: false,
  accessibleNav: false,
  keyboardHints: true,
}

export const LOAD_STEPS = ['fonts', 'scene', 'textures', 'gpu'] as const
export type LoadStep = (typeof LOAD_STEPS)[number]

const STORAGE = {
  lang: 'm2046:lang',
  seen: 'm2046:intro-seen',
  reduced: 'm2046:reduced-motion',
  contrast: 'm2046:high-contrast',
  prefs: 'm2046:visitor-prefs',
  sound: 'm2046:sound',
}

function readPrefs(): VisitorPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE.prefs) ?? 'null') as Partial<VisitorPrefs> | null
    return raw ? { ...DEFAULT_PREFS, ...raw } : { ...DEFAULT_PREFS }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

const read = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* private mode */
  }
}

function initialLang(): Lang {
  const url = new URLSearchParams(window.location.search).get('lang')
  const stored = url ?? read(STORAGE.lang)
  if (stored === 'en' || stored === 'fr' || stored === 'ar') return stored
  const nav = navigator.language.slice(0, 2)
  return nav === 'fr' || nav === 'ar' ? nav : 'en'
}

const storedReduced = read(STORAGE.reduced)
const storedContrast = read(STORAGE.contrast)

interface State {
  phase: Phase
  /** UI reveal step during the identity reveal: 0 hidden … 7 everything shown. */
  textStep: number
  loaded: Record<LoadStep, boolean>
  lang: Lang
  sound: boolean
  reducedMotion: boolean
  highContrast: boolean
  tier: QualityTier
  dpr: number
  introSeen: boolean
  webgl: boolean
  world: World
  prefs: VisitorPrefs
  setWorld: (w: World) => void
  setPrefs: (p: Partial<VisitorPrefs>) => void
  setPhase: (p: Phase) => void
  setTextStep: (n: number) => void
  markLoaded: (s: LoadStep) => void
  setLang: (l: Lang) => void
  setSound: (b: boolean) => void
  setReducedMotion: (b: boolean) => void
  setHighContrast: (b: boolean) => void
  setTier: (t: QualityTier) => void
  setDpr: (d: number) => void
  markIntroSeen: () => void
  setWebgl: (b: boolean) => void
}

const reduced = storedReduced ? storedReduced === '1' : prefersReducedMotion()
director.reduced = reduced

export const useStore = create<State>((set) => ({
  phase: 'loading',
  textStep: 0,
  loaded: { fonts: false, scene: false, textures: false, gpu: false },
  lang: initialLang(),
  sound: false,
  reducedMotion: reduced,
  highContrast: storedContrast ? storedContrast === '1' : prefersHighContrast(),
  tier: detectTier(),
  dpr: 1,
  introSeen: read(STORAGE.seen) === '1',
  webgl: true,
  world: 'exterior',
  prefs: readPrefs(),
  setWorld: (world) => set({ world }),
  setPrefs: (p) =>
    set((st) => {
      const prefs = { ...st.prefs, ...p }
      write(STORAGE.prefs, JSON.stringify(prefs))
      return { prefs }
    }),
  setPhase: (phase) => set({ phase }),
  setTextStep: (textStep) => set({ textStep }),
  markLoaded: (s) => set((st) => (st.loaded[s] ? st : { loaded: { ...st.loaded, [s]: true } })),
  setLang: (lang) => {
    write(STORAGE.lang, lang)
    set({ lang })
  },
  setSound: (sound) => {
    write(STORAGE.sound, sound ? '1' : '0')
    set({ sound })
  },
  setReducedMotion: (reducedMotion) => {
    write(STORAGE.reduced, reducedMotion ? '1' : '0')
    director.reduced = reducedMotion
    set({ reducedMotion })
  },
  setHighContrast: (highContrast) => {
    write(STORAGE.contrast, highContrast ? '1' : '0')
    set({ highContrast })
  },
  setTier: (tier) => set({ tier }),
  setDpr: (dpr) => set({ dpr }),
  markIntroSeen: () => {
    write(STORAGE.seen, '1')
    set({ introSeen: true })
  },
  setWebgl: (webgl) => set({ webgl }),
}))

/*
 * Sound is remembered between visits, but browsers only start audio after a
 * gesture: a visitor who left it on gets it back at their first click or key.
 */
if (typeof window !== 'undefined' && read(STORAGE.sound) === '1') {
  const wake = () => {
    window.removeEventListener('pointerdown', wake, true)
    window.removeEventListener('keydown', wake, true)
    if (useStore.getState().sound) return
    void import('../audio/AudioController').then(async ({ audio }) => {
      await audio.enable()
      useStore.getState().setSound(true)
    })
  }
  window.addEventListener('pointerdown', wake, true)
  window.addEventListener('keydown', wake, true)
}
