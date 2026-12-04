import { create } from 'zustand'

/** UI state of Part 04 that is not saved (saved progress lives in useJourney.progress). */
interface ThemeState {
  /** Achievement just unlocked (shown as a toast, then cleared). */
  toast: string | null
  /** Lunar mission. */
  mission: { driving: boolean; samples: string[]; done: boolean; guided: boolean }
  /** Solar system: selected body and pause. */
  body: string | null
  paused: boolean
  setToast: (t: string | null) => void
  setMission: (m: Partial<ThemeState['mission']>) => void
  setBody: (b: string | null) => void
  setPaused: (b: boolean) => void
  reset: () => void
}

const MISSION = { driving: false, samples: [] as string[], done: false, guided: false }

export const useThemes = create<ThemeState>((set) => ({
  toast: null,
  mission: { ...MISSION },
  body: null,
  paused: false,
  setToast: (toast) => set({ toast }),
  setMission: (m) => set((s) => ({ mission: { ...s.mission, ...m } })),
  setBody: (body) => set({ body }),
  setPaused: (paused) => set({ paused }),
  reset: () => set({ toast: null, mission: { ...MISSION }, body: null, paused: false }),
}))
