import gsap from 'gsap'
import { TIMING } from '../config/theme'
import { audio } from '../audio/AudioController'
import { director } from '../state/director'
import { useStore } from '../state/store'

/**
 * The cinematic, as data on a GSAP timeline:
 *   1 initialization (LoadingScreen) → 2 awakening → 3 portal activation
 *   → 4 identity reveal → 5 interaction.
 * Only numbers on `director` and UI steps in the store are animated; the scene
 * and the overlay react to them.
 */

let intro: gsap.core.Timeline | null = null
let entrance: gsap.core.Timeline | null = null

export const TEXT_STEPS = {
  kicker: 1,
  title: 2,
  year: 3,
  subtitle: 4,
  tagline: 5,
  chrome: 6,
  cta: 7,
} as const

function finishIntro() {
  const s = useStore.getState()
  s.setTextStep(TEXT_STEPS.cta)
  s.setPhase('ready')
  s.markIntroSeen()
  intro = null
}

export type IntroMode = 'full' | 'quick' | 'reduced'

export function playIntro(mode: IntroMode) {
  intro?.kill()
  const store = useStore.getState()
  store.setPhase('intro')
  store.setTextStep(0)

  if (mode !== 'full') {
    // Returning visitors and reduced motion: no camera travel, one calm fade.
    director.cam = 1
    const d = mode === 'reduced' ? 0.6 : TIMING.quickIntro
    intro = gsap
      .timeline({ onComplete: finishIntro })
      .to(director, { reveal: 1, arch: 1, portal: 1, duration: d, ease: 'power2.out' }, 0)
      .to(director, { settle: 1, duration: d }, 0)
      .call(() => store.setTextStep(TEXT_STEPS.chrome), [], d * 0.3)
    return
  }

  const tl = gsap.timeline({ onComplete: finishIntro })
  // Phase 2 — awakening: the environment fades in, lights ignite from the plaza upward
  tl.to(director, { reveal: 1, duration: TIMING.awaken, ease: 'power1.inOut' }, 0)
  tl.to(director, { cam: 1, duration: TIMING.cameraTravel, ease: 'power2.inOut' }, 0)
  tl.to(director, { arch: 1, duration: 2.8, ease: 'sine.inOut' }, 0.4)
  // Phase 3 — portal activation: the dial winds from 2006 to 2046, energy rises
  tl.call(() => audio.activate(), [], 1.6)
  tl.to(director, { portal: 1, duration: 2.2, ease: 'power2.inOut' }, 1.6)
  // Phase 4 — identity reveal
  const steps = [TEXT_STEPS.kicker, TEXT_STEPS.title, TEXT_STEPS.year, TEXT_STEPS.subtitle, TEXT_STEPS.tagline, TEXT_STEPS.chrome]
  steps.forEach((step, i) => tl.call(() => useStore.getState().setTextStep(step), [], TIMING.textStart + i * TIMING.textStagger))
  // Phase 5 — interaction: parallax eases in, the button appears last
  tl.to(director, { settle: 1, duration: 1.4, ease: 'sine.out' }, TIMING.cameraTravel - 0.6)
  tl.to({}, { duration: 0.01 }, TIMING.textStart + steps.length * TIMING.textStagger + 0.2)
  intro = tl
}

/** Jump to the hero composition (Skip Intro). */
export function skipIntro() {
  if (!intro) return
  intro.kill()
  intro = null
  gsap.to(director, { reveal: 1, arch: 1, portal: 1, cam: 1, settle: 1, duration: director.reduced ? 0.2 : 0.7, ease: 'power2.out', overwrite: true })
  finishIntro()
}

export function isIntroRunning() {
  return intro !== null
}

/**
 * Entrance: typography fades (CSS, on phase change), the portal flares, the rings
 * accelerate, the camera rises and flies through, then the screen goes dark and
 * `onComplete` fires. Kept independent so it can hand over to the NOUR scene later.
 */
export function playEntrance(veil: HTMLElement | null, onComplete: () => void) {
  if (entrance) return
  intro?.kill()
  intro = null
  const store = useStore.getState()
  store.setPhase('entering')
  director.hoverTarget = 0
  audio.enter()
  const reduced = director.reduced
  const tl = gsap.timeline({
    onComplete: () => {
      entrance = null
      useStore.getState().setPhase('entered')
      onComplete()
    },
  })
  if (reduced) {
    if (veil) tl.to(veil, { opacity: 1, duration: 0.6, ease: 'power1.inOut' }, 0.2)
  } else {
    tl.to(director, { enter: 1, duration: TIMING.entrance, ease: 'power1.in' }, 0.45)
    if (veil) tl.to(veil, { opacity: 1, duration: 0.7, ease: 'power2.in' }, TIMING.entrance - 0.2)
  }
  entrance = tl
}

/** Return from the placeholder destination to the hero composition. */
export function returnToEntrance(veil: HTMLElement | null) {
  entrance?.kill()
  entrance = null
  const store = useStore.getState()
  director.enter = 0
  director.cam = 1
  store.setTextStep(TEXT_STEPS.cta)
  store.setPhase('ready')
  if (veil) gsap.to(veil, { opacity: 0, duration: director.reduced ? 0.3 : 1.2, ease: 'power2.out' })
}

/** Replay the full cinematic from the dark (Accessibility panel). */
export function replayIntro() {
  intro?.kill()
  gsap.killTweensOf(director)
  director.reveal = 0
  director.arch = 0
  director.portal = 0
  director.cam = 0
  director.settle = 0
  playIntro(director.reduced ? 'reduced' : 'full')
}
