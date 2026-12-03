/** MUSEUM 2046 — visual and timing constants shared by scene and UI. */
export const PALETTE = {
  obsidian: '#050810',
  midnight: '#101C30',
  titanium: '#263442',
  gold: '#D4B477',
  cyan: '#62D9F5',
  ivory: '#EDE9DF',
} as const

/** World layout (metres). The facade front plane sits at z = 0, the visitor stands at +z. */
export const WORLD = {
  platformHeight: 3.2,
  portalCenterY: 16.4,
  portalOuterRadius: 14.4,
  portalHoleRadius: 12.9,
  portalInnerRadius: 9.4,
  centralHalfWidth: 27,
  centralHeight: 41,
  wingHalfWidth: 86,
  wingHeight: 27,
  stairsWidth: 42,
  eyeHeight: 1.7,
} as const

/** Cinematic sequence timings, in seconds. */
export const TIMING = {
  awaken: 2.2,
  cameraTravel: 4.8,
  portalOn: 1.4,
  textStart: 2.9,
  textStagger: 0.32,
  quickIntro: 1.1,
  entrance: 3.4,
} as const
