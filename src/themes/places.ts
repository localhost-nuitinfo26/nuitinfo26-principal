import type { PlaceCfg } from '../journey/places'
import type { ThemePlace, WorldId } from './types'

/**
 * Part 04 layouts. Every place keeps the journey's light rig (hemisphere, sun,
 * two points), so compiled shader programs carry over between worlds.
 */

/** Hall of Knowledge: a circular hall (radius HUB_R) with four portals and the way back to the atrium. */
export const HUB_R = 14
export const HUB_PORTAL_R = 12.2
/** Portal angles (0 = straight ahead, −z; positive to the right). */
export const PORTAL_ANGLE: Record<WorldId, number> = {
  nexus: -100 * (Math.PI / 180),
  frontier: -36 * (Math.PI / 180),
  cosmos: 36 * (Math.PI / 180),
  planet: 100 * (Math.PI / 180),
}
export const WORLD_COLOR: Record<WorldId, string> = { nexus: '#3fd0ff', frontier: '#5fe0c8', cosmos: '#a98bff', planet: '#7fdc6a' }
export function portalPos(w: WorldId, r = HUB_PORTAL_R) {
  const a = PORTAL_ANGLE[w]
  return { x: Math.sin(a) * r, z: -Math.cos(a) * r, yaw: -a }
}

/** Lunar sample sites (the rover mission) and the station. */
export const MOON_STATION = { x: 0, z: 7 }
export const MOON_SAMPLES: { id: string; x: number; z: number }[] = [
  { id: 's1', x: -17, z: -20 },
  { id: 's2', x: 13, z: -31 },
  { id: 's3', x: 25, z: -6 },
]

export const THEME_PLACES_CFG: Record<ThemePlace, PlaceCfg> = {
  hub: {
    background: '#07090e',
    fog: { color: '#0b0f16', density: 0.016 },
    hemi: { sky: '#b9c8e0', ground: '#2a2118', intensity: 0.6 },
    sun: { color: '#ffe2b0', intensity: 0.9, pos: [0, 16, 2] },
    points: [
      { color: '#ffd29a', intensity: 22, pos: [0, 5, 0], distance: 22 },
      { color: '#8fd8ff', intensity: 12, pos: [0, 7, -9], distance: 22 },
    ],
    env: {
      intensity: 1,
      formers: [
        { form: 'ring', color: '#e6c07a', intensity: 2.2, pos: [0, 10, 0], scale: 10, rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#8fd8ff', intensity: 1, pos: [0, 3, -14], scale: [16, 4, 1] },
        { form: 'rect', color: '#d4b477', intensity: 0.8, pos: [14, 3, 0], scale: [16, 4, 1], rot: [0, -Math.PI / 2] },
        { form: 'rect', color: '#d4b477', intensity: 0.8, pos: [-14, 3, 0], scale: [16, 4, 1], rot: [0, Math.PI / 2] },
      ],
    },
    spawn: { x: 0, z: 9.5, yaw: 0 },
    nour: { x: 0, z: 1.2 },
    compare: { x: 0, z: 5.5, yaw: 0 },
    tint: '#d4b477',
    bloom: 1,
  },
  nexus: {
    background: '#05080d',
    fog: { color: '#071019', density: 0.018 },
    hemi: { sky: '#9fd8ff', ground: '#1a1f28', intensity: 0.85 },
    sun: { color: '#d8ecff', intensity: 0.8, pos: [4, 14, 2] },
    points: [
      { color: '#3fd0ff', intensity: 26, pos: [0, 5, -13], distance: 22 },
      { color: '#9a7bff', intensity: 10, pos: [9, 3.5, -8], distance: 16 },
    ],
    env: {
      intensity: 1,
      formers: [
        { form: 'rect', color: '#e9f6ff', intensity: 1.6, pos: [0, 9, -12], scale: [4, 26, 1], rot: [Math.PI / 2, 0] },
        { form: 'ring', color: '#3fd0ff', intensity: 2.2, pos: [0, 5, -13], scale: 7, rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#9a7bff', intensity: 0.8, pos: [16, 2, -12], scale: [24, 3, 1], rot: [0, -Math.PI / 2] },
      ],
    },
    spawn: { x: 0, z: 0, yaw: 0 },
    nour: { x: -2.6, z: -3.2 },
    compare: { x: 3.4, z: -3.5, yaw: 0 },
    tint: '#3fd0ff',
    bloom: 1.1,
  },
  frontier: {
    background: '#c9dcdc',
    fog: { color: '#d3e4e3', density: 0.0045 },
    hemi: { sky: '#ffffff', ground: '#7d9494', intensity: 0.7 },
    sun: { color: '#fffaf0', intensity: 1.9, pos: [6, 16, 4] },
    points: [
      { color: '#9ff5e6', intensity: 14, pos: [0, 5, -13], distance: 18 },
      { color: '#ffffff', intensity: 8, pos: [-8, 4, -6], distance: 16 },
    ],
    env: {
      intensity: 1.05,
      formers: [
        { form: 'rect', color: '#ffffff', intensity: 2.2, pos: [0, 12, -12], scale: [24, 24, 1], rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#a9f0e4', intensity: 1.2, pos: [15, 3, -12], scale: [24, 6, 1], rot: [0, -Math.PI / 2] },
        { form: 'rect', color: '#dff4ff', intensity: 1.2, pos: [-15, 3, -12], scale: [24, 6, 1], rot: [0, Math.PI / 2] },
      ],
    },
    spawn: { x: 0, z: 0, yaw: 0 },
    nour: { x: -2.6, z: -3.2 },
    compare: { x: 3.6, z: -3.6, yaw: 0 },
    tint: '#5fe0c8',
    bloom: 0.3,
  },
  cosmos: {
    background: '#03040c',
    fog: { color: '#070a1c', density: 0.012 },
    hemi: { sky: '#7d86d8', ground: '#120f22', intensity: 0.45 },
    sun: { color: '#c8c6ff', intensity: 0.5, pos: [0, 16, 0] },
    points: [
      { color: '#ffcf7a', intensity: 40, pos: [0, 2.6, -14], distance: 20 },
      { color: '#a98bff', intensity: 10, pos: [0, 8, -4], distance: 20 },
    ],
    env: {
      intensity: 0.8,
      formers: [
        { form: 'circle', color: '#ffcf7a', intensity: 3, pos: [0, 2.6, -14], scale: 2 },
        { form: 'ring', color: '#a98bff', intensity: 1.4, pos: [0, 12, -14], scale: 12, rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#4a5bd0', intensity: 0.7, pos: [0, 3, 4], scale: [20, 4, 1], rot: [0, Math.PI] },
      ],
    },
    spawn: { x: 0, z: 0, yaw: 0 },
    nour: { x: -2.8, z: -2.6 },
    compare: { x: 3.6, z: -2.5, yaw: 0 },
    tint: '#a98bff',
    bloom: 1.15,
  },
  moon: {
    background: '#010103',
    fog: { color: '#05060a', density: 0.0035 },
    hemi: { sky: '#6a7390', ground: '#2a2a2e', intensity: 0.35 },
    sun: { color: '#fffaf0', intensity: 3.4, pos: [-30, 22, 18] },
    points: [
      { color: '#ffe8c4', intensity: 12, pos: [0, 3.2, 6], distance: 14 },
      { color: '#7fbfff', intensity: 4, pos: [0, 6, -20], distance: 30 },
    ],
    env: {
      intensity: 0.6,
      formers: [
        { form: 'circle', color: '#fffaf0', intensity: 3, pos: [-30, 22, 18], scale: 6 },
        { form: 'circle', color: '#6fa8ff', intensity: 1.2, pos: [20, 18, -60], scale: 8 },
        { form: 'rect', color: '#8a8a90', intensity: 0.4, pos: [0, -2, 0], scale: [60, 60, 1], rot: [-Math.PI / 2, 0] },
      ],
    },
    spawn: { x: 0, z: 1, yaw: 0 },
    nour: { x: -2.6, z: 3.2 },
    tint: '#9fb4d8',
    bloom: 0.8,
  },
  planet: {
    background: '#bfe0ef',
    fog: { color: '#d6ead9', density: 0.0045 },
    hemi: { sky: '#f2fbff', ground: '#6f8a4a', intensity: 1.1 },
    sun: { color: '#fff0d0', intensity: 2.8, pos: [-14, 22, -6] },
    points: [
      { color: '#9fd8ff', intensity: 18, pos: [0, 6, -22], distance: 22 },
      { color: '#ffe2a0', intensity: 10, pos: [14, 4, -16], distance: 20 },
    ],
    env: {
      intensity: 1.05,
      formers: [
        { form: 'rect', color: '#ffffff', intensity: 2.4, pos: [0, 20, -20], scale: [40, 40, 1], rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#9fd59a', intensity: 1.2, pos: [-22, 3, -20], scale: [30, 6, 1], rot: [0, Math.PI / 2] },
        { form: 'rect', color: '#ffe2b0', intensity: 1.4, pos: [22, 3, -20], scale: [30, 6, 1], rot: [0, -Math.PI / 2] },
      ],
    },
    spawn: { x: 0, z: 0, yaw: 0 },
    nour: { x: -2.6, z: -3 },
    compare: { x: 3.6, z: -3.4, yaw: 0 },
    tint: '#7fdc6a',
    bloom: 0.55,
  },
}
