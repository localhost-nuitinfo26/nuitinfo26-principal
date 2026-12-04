import { create } from 'zustand'
import type { Journey } from '../config/atriumI18n'

/** Explicit visitor experience states for the Grand Atrium (Part 02). */
export type Experience =
  | 'PORTAL_TRANSITION'
  | 'ATRIUM_ARRIVAL'
  | 'NOUR_MATERIALIZATION'
  | 'NOUR_INTRODUCTION'
  | 'PERSONALIZATION'
  | 'FREE_ATRIUM_EXPLORATION'
  | 'JOURNEY_SELECTION'
  | 'JOURNEY_TRANSITION'

/** NOUR's animation state machine. */
export type NourState =
  | 'dormant'
  | 'materializing'
  | 'idle'
  | 'greeting'
  | 'speaking'
  | 'listening'
  | 'thinking'
  | 'explaining'
  | 'pointing'
  | 'farewell'

export type Panel = 'none' | 'core' | 'gate' | 'ask' | 'personalize' | 'pause' | 'text' | 'nav'

export type InteractableId = 'core' | 'nour' | 'exit' | `gate:${Journey}`

export interface DialogueLine {
  text: string
  /** Optional animation while this line is spoken. */
  anim?: NourState
}

export interface AskEntry {
  role: 'user' | 'assistant'
  text: string
  source?: 'ai' | 'scripted'
}

const JOURNEY_KEY = 'm2046:journey'
const SEEN_KEY = 'm2046:atrium-seen'
const readJourney = (): Journey | null => {
  try {
    const v = localStorage.getItem(JOURNEY_KEY)
    return v === 'guided' || v === 'personal' || v === 'free' ? v : null
  } catch {
    return null
  }
}

interface AtriumState {
  experience: Experience | null
  nour: NourState
  /** Where NOUR points when in the pointing state (world position). */
  pointTarget: [number, number, number] | null
  ready: boolean
  panel: Panel
  /** Panel that was open when pause was opened, to restore on resume. */
  prompt: InteractableId | null
  gate: Journey | null
  journey: Journey | null
  destination: Journey | null
  dialogue: { lines: DialogueLine[]; index: number; paused: boolean; id: string } | null
  voiceMuted: boolean
  atriumSeen: boolean
  askLog: AskEntry[]
  asking: boolean
  pointerLocked: boolean
  setExperience: (e: Experience | null) => void
  setNour: (n: NourState, target?: [number, number, number] | null) => void
  setReady: (b: boolean) => void
  setPanel: (p: Panel) => void
  setPrompt: (p: InteractableId | null) => void
  setGate: (g: Journey | null) => void
  setJourney: (j: Journey) => void
  setDestination: (j: Journey | null) => void
  setDialogue: (d: AtriumState['dialogue']) => void
  setVoiceMuted: (b: boolean) => void
  markSeen: () => void
  pushAsk: (e: AskEntry) => void
  setAsking: (b: boolean) => void
  setPointerLocked: (b: boolean) => void
}

export const useAtrium = create<AtriumState>((set) => ({
  experience: null,
  nour: 'dormant',
  pointTarget: null,
  ready: false,
  panel: 'none',
  prompt: null,
  gate: null,
  journey: readJourney(),
  destination: null,
  dialogue: null,
  voiceMuted: false,
  atriumSeen: (() => {
    try {
      return localStorage.getItem(SEEN_KEY) === '1'
    } catch {
      return false
    }
  })(),
  askLog: [],
  asking: false,
  pointerLocked: false,
  setExperience: (experience) => set({ experience }),
  setNour: (nour, target) => set((s) => ({ nour, pointTarget: target === undefined ? s.pointTarget : target })),
  setReady: (ready) => set({ ready }),
  setPanel: (panel) => set({ panel }),
  setPrompt: (prompt) => set({ prompt }),
  setGate: (gate) => set({ gate }),
  setJourney: (journey) => {
    try {
      localStorage.setItem(JOURNEY_KEY, journey)
    } catch {
      /* private mode */
    }
    set({ journey })
  },
  setDestination: (destination) => set({ destination }),
  setDialogue: (dialogue) => set({ dialogue }),
  setVoiceMuted: (voiceMuted) => set({ voiceMuted }),
  markSeen: () => {
    try {
      localStorage.setItem(SEEN_KEY, '1')
    } catch {
      /* private mode */
    }
    set({ atriumSeen: true })
  },
  pushAsk: (e) => set((s) => ({ askLog: [...s.askLog.slice(-11), e] })),
  setAsking: (asking) => set({ asking }),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
}))

export type CamMode = 'still' | 'arrival' | 'talk' | 'free'

/**
 * Continuously animated / per-frame values for the atrium (never React state).
 * The camera, player and cinematic all read and write these.
 */
export const atriumRuntime = {
  /** First-person player. */
  player: { x: 0, z: 13.4, yaw: 0, pitch: 0.02, vx: 0, vz: 0 },
  /** Cinematic progress 0 → 1 through the arrival path. */
  arrival: 0,
  /** 0 → 1 NOUR materialisation. */
  materialize: 0,
  /** 0 → 1 platform activation (precedes the body). */
  platform: 0,
  /** Blend from scripted camera (0) to player camera (1). */
  control: 0,
  /** 0 → 1 move toward a selected gate. */
  journeyMove: 0,
  /** Guided navigation in progress. */
  guiding: false,
  /** The player was placed explicitly (returning from the journey): do not take the camera's pose on hand-over. */
  placed: false,
  /** Proximity 0 → 1 per gate (for lighting). */
  gateNear: { guided: 0, personal: 0, free: 0 } as Record<Journey, number>,
  coreNear: 0,
  exitNear: 0,
  /** Smoothed pointer parallax for the conversation camera. */
  lookSmooth: { x: 0, y: 0 },
  /** Mouse is over the Core (hover glow). */
  coreFocus: false,
  /** 0 → 1: architectural light level (rises during the arrival). */
  lights: 1,
  /** Camera behaviour. */
  camMode: 'still' as CamMode,
  /** Visitor input is ignored (guided moves, journey transition, panels). */
  inputBlocked: true,
  /** Set by 3D click handlers so the canvas click handler knows an object was hit. */
  hit: false,
  /** The last pointer gesture was a drag (look), not a click. */
  dragged: false,
  /** Is NOUR speaking right now (drives mouth glow and gestures). */
  speaking: false,
  speechEnergy: 0,
  /** Current camera world position (for audio listener, interactions). */
  cam: { x: 0, y: 1.65, z: 13.4, fx: 0, fz: -1 },
}

/** Input state written by keyboard / touch / pointer handlers. */
export const atriumInput = {
  keys: new Set<string>(),
  joyX: 0,
  joyY: 0,
  lookDX: 0,
  lookDY: 0,
}
