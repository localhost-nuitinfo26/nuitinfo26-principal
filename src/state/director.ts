/**
 * The director holds the continuously animated values of the cinematic.
 * GSAP tweens these numbers; the 3D scene reads them every frame.
 * They are deliberately not React state, so animating them never re-renders.
 */
export const director = {
  /** 0 → 1: overall environment exposure (sky, fog, ambient). */
  reveal: 0,
  /** 0 → 1: architectural gold lighting, staged floor → stairs → facade → crown. */
  arch: 0,
  /** 0 → 1: portal activation (rings lit, cyan energy). */
  portal: 0,
  /** 0 → 1: camera travel from the far plaza to the hero composition. */
  cam: 0,
  /** 0 → 1: enables pointer parallax and breathing once the intro settles. */
  settle: 0,
  /** Smoothed hover boost of the portal (target set by the CTA). */
  hover: 0,
  hoverTarget: 0,
  /** 0 → 1: entrance transition into the portal. */
  enter: 0,
  /** 0 → 1: the time tunnel between the exterior and the atrium. */
  warp: 0,
  /** Normalised pointer position, -1 … 1. */
  pointerX: 0,
  pointerY: 0,
  /** Whether motion should be minimised (mirrors the store). */
  reduced: false,
}

export type Director = typeof director

export function resetDirector() {
  director.reveal = 0
  director.arch = 0
  director.portal = 0
  director.cam = 0
  director.settle = 0
  director.hover = 0
  director.hoverTarget = 0
  director.enter = 0
  director.warp = 0
}
