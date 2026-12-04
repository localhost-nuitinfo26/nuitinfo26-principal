import { create } from 'zustand'
import type { EraId, Priority } from '../journey/content/types'
import type { ThemePlace } from '../themes/types'

export type { EraId, Priority }
/** The corridor and the five eras (Part 03), the Hall of Knowledge and its worlds (Part 04). */
export type Place = 'corridor' | EraId | ThemePlace

/** Explicit visitor experience states for the Chronos journey (Part 03). */
export type JourneyExperience =
  | 'CORRIDOR'
  | 'ERA_LOADING'
  | 'ERA_ARRIVAL'
  | 'ERA_EXPLORATION'
  | 'ARTIFACT_INSPECTION'
  | 'NOUR_DIALOGUE'
  | 'INTERACTIVE_EXPERIENCE'
  | 'ERA_TRANSITION'
  | 'JOURNEY_COMPLETED'

export type JourneyPanel = 'none' | 'artifact' | 'installation' | 'compare' | 'experience' | 'ask' | 'nav' | 'pause' | 'personalize' | 'text' | 'final' | 'thematic'

/** Non-sensitive progress kept on this device only. */
export interface JourneyProgress {
  visited: EraId[]
  discovered: string[]
  completed: string[]
  priorities: Priority[]
  /** Where the visitor was last (to resume). */
  last: Place
  autoNarration: boolean
  thresholdSeen: boolean
  finished: boolean
  /** Part 04: thematic worlds entered, achievements unlocked, subjects the visitor lingered on. */
  worlds: string[]
  badges: string[]
  interests: string[]
}

const KEY = 'm2046:chronos'
const EMPTY: JourneyProgress = { visited: [], discovered: [], completed: [], priorities: [], last: 'corridor', autoNarration: true, thresholdSeen: false, finished: false, worlds: [], badges: [], interests: [] }

function readProgress(): JourneyProgress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<JourneyProgress> | null
    if (!raw || typeof raw !== 'object') return { ...EMPTY }
    const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v.filter((x) => typeof x === 'string') as T[]) : [])
    return {
      visited: arr<EraId>(raw.visited),
      discovered: arr<string>(raw.discovered),
      completed: arr<string>(raw.completed),
      priorities: arr<Priority>(raw.priorities),
      last: typeof raw.last === 'string' ? (raw.last as Place) : 'corridor',
      autoNarration: raw.autoNarration !== false,
      thresholdSeen: raw.thresholdSeen === true,
      finished: raw.finished === true,
      worlds: arr<string>(raw.worlds),
      badges: arr<string>(raw.badges),
      interests: arr<string>(raw.interests),
    }
  } catch {
    return { ...EMPTY }
  }
}
function save(p: JourneyProgress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    /* private mode */
  }
}

interface JourneyState {
  experience: JourneyExperience | null
  place: Place
  /** The current place is rendered and its shaders compiled. */
  ready: boolean
  panel: JourneyPanel
  artifact: string | null
  inspecting: boolean
  compare: string | null
  /** Open interactive experience id. */
  activity: string | null
  /** Interactable the visitor faces (id), for the prompt. */
  prompt: string | null
  pointerLocked: boolean
  /** A first-visit narration bubble or the speculative banner is showing. */
  banner: 'speculative' | null
  /** A short transient caption (travel announcements), also read by screen readers. */
  caption: string | null
  /** Era the visitor can resume (offered on re-entry). */
  resume: EraId | null
  progress: JourneyProgress
  setExperience: (e: JourneyExperience | null) => void
  setPlace: (p: Place) => void
  setReady: (b: boolean) => void
  setPanel: (p: JourneyPanel) => void
  setArtifact: (id: string | null) => void
  setInspecting: (b: boolean) => void
  setCompare: (id: string | null) => void
  setActivity: (id: string | null) => void
  setPrompt: (id: string | null) => void
  setPointerLocked: (b: boolean) => void
  setBanner: (b: JourneyState['banner']) => void
  update: (fn: (p: JourneyProgress) => Partial<JourneyProgress>) => void
  restart: () => void
}

export const useJourney = create<JourneyState>((set) => ({
  experience: null,
  place: 'corridor',
  ready: false,
  panel: 'none',
  artifact: null,
  inspecting: false,
  compare: null,
  activity: null,
  prompt: null,
  pointerLocked: false,
  banner: null,
  caption: null,
  resume: null,
  progress: readProgress(),
  setExperience: (experience) => set({ experience }),
  setPlace: (place) => set({ place }),
  setReady: (ready) => set({ ready }),
  setPanel: (panel) => set({ panel }),
  setArtifact: (artifact) => set({ artifact }),
  setInspecting: (inspecting) => set({ inspecting }),
  setCompare: (compare) => set({ compare }),
  setActivity: (activity) => set({ activity }),
  setPrompt: (prompt) => set({ prompt }),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  setBanner: (banner) => set({ banner }),
  update: (fn) =>
    set((s) => {
      const progress = { ...s.progress, ...fn(s.progress) }
      save(progress)
      return { progress }
    }),
  restart: () => {
    const progress = { ...EMPTY, autoNarration: true }
    save(progress)
    set({ progress })
  },
}))

/** Add `v` to a list once. */
export const addOnce = <T,>(list: T[], v: T) => (list.includes(v) ? list : [...list, v])

export type JourneyCamMode = 'still' | 'free' | 'travel' | 'arrival' | 'inspect'

export interface Interactable {
  id: string
  x: number
  y: number
  z: number
  /** Distance at which the prompt appears. */
  range: number
  /** Minimum facing (cosine) required. */
  facing: number
  /** Camera distance when this spot is framed (installation, experience). */
  view?: number
  /** What the camera frames when this spot opens (default: the spot itself), e.g. the globe a terminal drives. */
  frame?: { x: number; y: number; z: number }
  /** Fixed camera yaw for framing (otherwise taken from where the visitor stands). */
  frameYaw?: number
  /** Camera pitch for framing (default 0.22 rad). */
  framePitch?: number
  /** Fixed framing direction (same convention as the inspect yaw); default: from where the visitor stands. */
  viewYaw?: number
}

export interface BoxCollider {
  x: number
  z: number
  hx: number
  hz: number
  /** Rotation around Y (radians). */
  rot: number
}
export interface CircleCollider {
  x: number
  z: number
  r: number
}

/**
 * Per-frame values for the journey (never React state). Scenes register their
 * walkable area, colliders and interactables here when they mount.
 */
export const journeyRuntime = {
  player: { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0 },
  camMode: 'still' as JourneyCamMode,
  inputBlocked: true,
  guiding: false,
  /** Corridor travel: camera z (animated) and the direction faced. */
  travel: { z: 4, dir: -1 as 1 | -1 },
  /** 0 → 1 rotation intensity of the corridor rings. */
  ringSpin: 0,
  /** 0 → 1 visibility of holographic fragments around the visitor. */
  fragments: 0.25,
  /** Era arrival glide 0 → 1 from `arrivalFrom` to the spawn point. */
  arrival: 1,
  arrivalFrom: { x: 0, y: 3, z: 0, yaw: 0, pitch: -0.1 },
  /** Inspection framing (camera orbits the target). */
  inspect: { x: 0, y: 1, z: 0, yaw: 0, pitch: 0.15, dist: 1.6, rotY: 0, rotX: 0, zoom: 1, side: 0 as 0 | 1 },
  walk: { minX: -5, maxX: 5, minZ: -5, maxZ: 5 },
  boxes: [] as BoxCollider[],
  circles: [] as CircleCollider[],
  interactables: [] as Interactable[],
  spawn: { x: 0, z: 0, yaw: 0 },
  /** Era light-up 0 → 1 during arrival. */
  lights: 1,
  /** Highlighted (prompted) interactable, for subtle illumination. */
  highlight: null as string | null,
  /** Selected priorities lit on the Tree of Humanity (mirrors progress). */
  tree: new Set<string>(),
  /** Hands-on exhibits: start time (performance.now() / 1000) of each demonstration. */
  demos: {} as Record<string, number>,
  /** 0 → 1 the Tree of Humanity's energy (roots, trunk, then the chosen branches). */
  treeFlow: 0,
  /** The 2026 classifier, mirrored on the research terminal's screen (bumped on change). */
  ml: { samples: [] as { x: number; y: number; label: 0 | 1 }[], w: null as null | { w1: number; w2: number; b: number }, probe: null as null | { x: number; y: number; p: number }, v: 0 },
  /** City simulation weights 0 … 6 (2036). */
  city: { energy: 3, transport: 3, water: 3 },
  /** 2016 data journey: active route as a list of [lon, lat] points and progress. */
  route: { points: [] as [number, number][], t: 0 },
  cam: { x: 0, y: 1.65, z: 0, fx: 0, fz: -1 },
  /** What the inspector shows when it is not the open artifact (a comparison side: 'cmp:0' / 'cmp:1'). */
  inspectTarget: null as string | null,
  /** Extra camera height during an arrival glide (metres, eases to 0). */
  lift: 0,
  /** Travel speed 0 → 1 (widens the field of view a little). */
  speed: 0,
  /** Era whose marker is lit in the corridor during a journey. */
  litMarker: null as string | null,
  /** 0 → 1 the corridor's branching future paths (threshold). */
  branches: 0,
  /** Where the comparison platform stands (in front of the visitor). */
  compareAt: { x: 0, z: 0, yaw: 0 },
  /** Part 04: terrain height under the visitor (the lunar landscape), or null for flat floors. */
  ground: null as ((x: number, z: number) => number) | null,
  /** Part 04: a round room (the Hall of Knowledge, the observatory, the biodome): the visitor stays inside the circle. */
  round: null as { x: number; z: number; r: number } | null,
  /** Driving the lunar rover: third-person camera behind the vehicle. */
  rover: false,
  /** 0 → 1 activity of the Artificial Mind (rises while the visitor trains the classifier). */
  brain: 0,
  /** Visible prediction pulse colour of the Artificial Mind: 0 class A, 1 class B. */
  brainClass: 0,
  /** Anatomy: the organ lit in the body model. */
  organ: null as string | null,
  /** Anatomy systems shown (skeleton, circulation, respiration, nerves, digestion). */
  systems: { skeleton: true, circulation: true, respiration: true, nervous: true, digestion: true } as Record<string, boolean>,
  /** Solar system: paused, and the selected body. */
  solarPaused: false,
  planet: null as string | null,
  /** Lunar samples collected (ids). */
  samples: new Set<string>(),
  /** Living Planet levers, each 0 → 1. */
  balance: { energy: 0.35, water: 0.35, biodiversity: 0.35, agriculture: 0.35 },
}

/** Keep a point inside the walkable area and outside obstacles (slides along them). */
export function collideJourney(p: { x: number; z: number }, radius = 0.32) {
  const w = journeyRuntime.walk
  for (let it = 0; it < 2; it++) {
    p.x = Math.min(w.maxX - radius, Math.max(w.minX + radius, p.x))
    p.z = Math.min(w.maxZ - radius, Math.max(w.minZ + radius, p.z))
    const o = journeyRuntime.round
    if (o) {
      const dx = p.x - o.x
      const dz = p.z - o.z
      const d = Math.hypot(dx, dz)
      if (d > o.r - radius) {
        p.x = o.x + (dx / d) * (o.r - radius)
        p.z = o.z + (dz / d) * (o.r - radius)
      }
    }
    for (const c of journeyRuntime.circles) {
      const dx = p.x - c.x
      const dz = p.z - c.z
      const d = Math.hypot(dx, dz)
      const r = c.r + radius
      if (d < r && d > 1e-4) {
        p.x = c.x + (dx / d) * r
        p.z = c.z + (dz / d) * r
      }
    }
    for (const b of journeyRuntime.boxes) {
      // into box space
      const cos = Math.cos(b.rot)
      const sin = Math.sin(b.rot)
      const dx = p.x - b.x
      const dz = p.z - b.z
      const lx = dx * cos - dz * sin
      const lz = dx * sin + dz * cos
      const hx = b.hx + radius
      const hz = b.hz + radius
      if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
        // push out along the shallowest axis
        const px = hx - Math.abs(lx)
        const pz = hz - Math.abs(lz)
        let nx = lx
        let nz = lz
        if (px < pz) nx = Math.sign(lx || 1) * hx
        else nz = Math.sign(lz || 1) * hz
        p.x = b.x + nx * cos + nz * sin
        p.z = b.z - nx * sin + nz * cos
      }
    }
  }
}
