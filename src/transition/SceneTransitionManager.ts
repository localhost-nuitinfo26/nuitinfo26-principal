import gsap from 'gsap'
import { audio } from '../audio/AudioController'
import { useAtrium } from '../state/atrium'
import { useJourney } from '../state/journey'
import { director } from '../state/director'
import { useStore } from '../state/store'
import { returnToEntrance } from '../intro/IntroSequence'
import { veil } from './veil'

/**
 * Moves the visitor between worlds without a page reload. One canvas, one
 * renderer: the exterior is unmounted and the atrium mounted behind a radiant
 * veil, while the time-tunnel streaks (camera-attached, shared by both worlds)
 * keep flowing so the crossing reads as one continuous move.
 *
 *   exterior fly-through (≈2.2 s, warp rises) → veil → swap → atrium compiled
 *   → veil lifts while the camera emerges from the interior portal.
 * Reduced motion: a plain cross-fade.
 */

let atriumChunk: Promise<unknown> | null = null
/** Load the atrium code ahead of time (called when the entrance is ready). */
export function preloadAtrium() {
  if (!atriumChunk) atriumChunk = Promise.all([import('../atrium/AtriumWorld'), import('../atrium/ui/AtriumOverlay')]).catch(() => (atriumChunk = null))
  return atriumChunk
}

let journeyChunk: Promise<unknown> | null = null
/** Load the Chronos journey code (corridor + overlay) ahead of time: called when the visitor faces the first gate. */
export function preloadJourney() {
  if (!journeyChunk) journeyChunk = Promise.all([import('../journey/JourneyWorld'), import('../journey/ui/JourneyOverlay'), import('../journey/flow')]).catch(() => (journeyChunk = null))
  return journeyChunk
}

const PORTAL_TINT = '#9fefff'
const GUIDED_TINT = '#ffc978'
let busy = false

function waitFor(cond: () => boolean, timeoutMs: number) {
  return new Promise<void>((resolve) => {
    const t0 = performance.now()
    const tick = () => {
      if (cond() || performance.now() - t0 > timeoutMs) resolve()
      else requestAnimationFrame(tick)
    }
    tick()
  })
}

export async function enterMuseum() {
  if (busy) return
  busy = true
  const store = useStore.getState()
  const reduced = director.reduced
  performance.mark('m2046:enter')
  const chunk = preloadAtrium()
  useAtrium.getState().setExperience('PORTAL_TRANSITION')
  store.setPhase('entering')
  director.hoverTarget = 0
  audio.enter()

  if (reduced || !store.webgl) {
    await veil.to(1, 0.5, PORTAL_TINT)
  } else {
    await new Promise<void>((resolve) => {
      gsap
        .timeline({ onComplete: resolve })
        .to(director, { enter: 1, duration: 2.2, ease: 'power1.in' }, 0.25)
        .to(director, { warp: 1, duration: 1.3, ease: 'power2.in' }, 0.7)
        .add(() => void veil.to(1, 0.35, PORTAL_TINT), 2.15)
        .to({}, { duration: 0.01 }, 2.5)
    })
  }
  performance.mark('m2046:fly-done')
  veil.waiting(true)
  await chunk
  performance.mark('m2046:chunk')
  store.setPhase('entered')
  useAtrium.getState().setReady(false)
  store.setWorld('atrium')
  audio.setScene('atrium')
  if (store.webgl) await waitFor(() => useAtrium.getState().ready, 6000)
  performance.mark('m2046:atrium-ready')
  const { flow } = await import('../atrium/flow')
  veil.waiting(false)
  flow.arrive()
  await veil.to(0, reduced ? 0.5 : 0.9)
  busy = false
}

/** From the atrium back to the museum entrance. */
export async function exitToEntrance(onDone?: () => void) {
  if (busy) return
  busy = true
  const reduced = director.reduced
  await veil.to(1, reduced ? 0.3 : 0.6, PORTAL_TINT)
  const { flow } = await import('../atrium/flow')
  flow.teardown()
  director.warp = 0
  audio.setScene('exterior')
  useStore.getState().setWorld('exterior')
  // the exterior remounts behind the veil; returnToEntrance lifts it
  await new Promise((r) => setTimeout(r, 200))
  returnToEntrance(veil.element)
  window.setTimeout(() => veil.plain(), 1400)
  busy = false
  onDone?.()
}

/**
 * From the Grand Atrium's first gate into the Chronos journey (Part 03). Called
 * once the gate's veil covers the screen: the atrium is unmounted, the Time
 * Corridor mounted and compiled behind the veil, then the journey flow starts.
 * Without WebGL the journey opens as its accessible text version.
 */
export async function enterJourney() {
  if (busy) return
  busy = true
  try {
    const store = useStore.getState()
    performance.mark('m2046:journey-enter')
    veil.waiting(true)
    const chunk = preloadJourney()
    const [{ flow }, { journeyFlow }] = await Promise.all([import('../atrium/flow'), import('../journey/flow'), chunk])
    flow.teardown()
    const js = useJourney.getState()
    js.setReady(false)
    js.setPlace('corridor')
    store.setWorld('journey')
    audio.setScene('journey')
    if (store.webgl) await waitFor(() => useJourney.getState().ready, 10000)
    performance.mark('m2046:journey-ready')
    veil.waiting(false)
    if (store.webgl) journeyFlow.start()
    else void veil.to(0, 0.4)
  } finally {
    busy = false
  }
}

let themesChunk: Promise<unknown> | null = null
/** Load the Part 04 code (journey engine, hub scene, theme flow) ahead of time: called when the visitor faces Gate II. */
export function preloadThemes() {
  if (!themesChunk)
    themesChunk = Promise.all([preloadJourney(), import('../themes/flow'), import('../themes/loaders').then((m) => m.preloadTheme('hub'))]).catch(() => (themesChunk = null))
  return themesChunk
}

/**
 * From the Grand Atrium's second gate into the Hall of Knowledge (Part 04): the
 * atrium is unmounted, the hall mounted and compiled behind the veil, then the
 * theme flow starts. Without WebGL the worlds open as their text version.
 */
export async function enterThemes() {
  if (busy) return
  busy = true
  try {
    const store = useStore.getState()
    performance.mark('m2046:themes-enter')
    veil.waiting(true)
    const chunk = preloadThemes()
    const [{ flow }, { themesFlow }] = await Promise.all([import('../atrium/flow'), import('../themes/flow'), chunk])
    flow.teardown()
    const js = useJourney.getState()
    js.setReady(false)
    js.setPlace('hub')
    store.setWorld('journey')
    audio.setScene('journey')
    if (store.webgl) await waitFor(() => useJourney.getState().ready, 12000)
    performance.mark('m2046:themes-ready')
    veil.waiting(false)
    if (store.webgl) themesFlow.start()
    else void veil.to(0, 0.4)
  } finally {
    busy = false
  }
}

/** From the journey back to the Grand Atrium, in front of the first gate. */
export async function exitJourneyToAtrium() {
  if (busy) return
  busy = true
  try {
    const store = useStore.getState()
    const reduced = director.reduced
    await veil.to(1, reduced ? 0.3 : 0.6, GUIDED_TINT)
    veil.waiting(true)
    const [{ journeyFlow }, { flow }] = await Promise.all([import('../journey/flow'), import('../atrium/flow'), preloadAtrium()])
    const { isThemePlace } = await import('../themes/types')
    const gate = isThemePlace(useJourney.getState().place) ? 'personal' : 'guided'
    if (gate === 'personal') (await import('../themes/flow')).themesFlow.teardown()
    journeyFlow.teardown()
    useAtrium.getState().setReady(false)
    store.setWorld('atrium')
    audio.setScene('atrium')
    if (store.webgl) await waitFor(() => useAtrium.getState().ready, 8000)
    veil.waiting(false)
    flow.returnFromJourney(gate)
    await veil.to(0, reduced ? 0.4 : 0.9)
  } finally {
    busy = false
  }
}
