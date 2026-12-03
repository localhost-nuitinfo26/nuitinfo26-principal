import gsap from 'gsap'
import { audio } from '../audio/AudioController'
import { useAtrium } from '../state/atrium'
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

const PORTAL_TINT = '#9fefff'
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
