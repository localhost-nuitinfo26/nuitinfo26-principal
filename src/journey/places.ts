import type { EraId } from './content/types'
import type { Place } from '../state/journey'
import { THEME_PLACES_CFG } from '../themes/places'

/**
 * Light, atmosphere and spawn settings of every place of the journey. The light
 * rig has the same lights everywhere (one hemisphere, one sun, two points, plus
 * NOUR's own light), only their colours and strengths change: three's shader
 * programs depend on the number of lights, so keeping it constant lets the
 * programs compiled for one era be reused by the next.
 */
export interface PointCfg {
  color: string
  intensity: number
  pos: [number, number, number]
  distance: number
}
export interface Former {
  form: 'rect' | 'circle' | 'ring'
  color: string
  intensity: number
  pos: [number, number, number]
  scale: number | [number, number, number]
  /** Rotation (x, y). */
  rot?: [number, number]
}
export interface PlaceCfg {
  background: string
  fog: { color: string; density: number }
  hemi: { sky: string; ground: string; intensity: number }
  sun: { color: string; intensity: number; pos: [number, number, number] }
  points: [PointCfg, PointCfg]
  env: { intensity: number; formers: Former[] }
  /** Where the visitor stands on arrival (yaw 0 faces −z). */
  spawn: { x: number; z: number; yaw: number }
  /** NOUR's projection platform. */
  nour: { x: number; z: number }
  /** Where a Then-vs-Now comparison is set up (default: 2 m ahead of the spawn point). */
  compare?: { x: number; z: number; yaw: number }
  /** Veil and accent colour. */
  tint: string
  /** Post-processing bloom (bright rooms need less). */
  bloom: number
  /** Film-grain strength (bright daylight places need less). */
  grain?: number
}

/** Year markers along the corridor (z) and the side they stand on. */
export const MARKERS: Record<EraId, { z: number; side: 1 | -1 }> = {
  '2006': { z: -10, side: -1 },
  '2016': { z: -21, side: 1 },
  '2026': { z: -32, side: -1 },
  '2036': { z: -52, side: 1 },
  '2046': { z: -63, side: -1 },
}
export const THRESHOLD_Z = -42
export const CORRIDOR = { start: 5, end: -68, halfWidth: 2.05, ringR: 3.3, markerX: 1.55 }

export const PLACES: Record<Place, PlaceCfg> = {
  corridor: {
    background: '#05070b',
    fog: { color: '#0a0f17', density: 0.024 },
    hemi: { sky: '#8fa6c8', ground: '#2c2216', intensity: 0.55 },
    sun: { color: '#cfdcff', intensity: 0.5, pos: [2, 10, 4] },
    points: [
      { color: '#ffd29a', intensity: 14, pos: [0, 2.6, 0], distance: 16 },
      { color: '#7fe3ff', intensity: 10, pos: [0, 2.4, -24], distance: 18 },
    ],
    env: {
      intensity: 0.9,
      formers: [
        { form: 'rect', color: '#d4b477', intensity: 2, pos: [0, 4, -10], scale: [2, 30, 1], rot: [Math.PI / 2, 0] },
        { form: 'ring', color: '#62d9f5', intensity: 1.4, pos: [0, 0, -12], scale: 8 },
        { form: 'rect', color: '#8aa0c0', intensity: 0.8, pos: [6, 1, 0], scale: [10, 4, 1], rot: [0, -Math.PI / 2] },
        { form: 'rect', color: '#8aa0c0', intensity: 0.8, pos: [-6, 1, 0], scale: [10, 4, 1], rot: [0, Math.PI / 2] },
      ],
    },
    spawn: { x: 0, z: 3.4, yaw: 0 },
    nour: { x: 1.25, z: 1.2 },
    tint: '#d4b477',
    bloom: 1,
  },
  '2006': {
    background: '#2a2219',
    fog: { color: '#bfa98a', density: 0.012 },
    hemi: { sky: '#fff0d4', ground: '#6b5a45', intensity: 0.8 },
    sun: { color: '#ffd59a', intensity: 2.4, pos: [-12, 7, -3] },
    points: [
      { color: '#f6f2df', intensity: 9, pos: [0, 2.8, -3.5], distance: 12 },
      { color: '#f3ecd2', intensity: 8, pos: [1, 2.8, -9], distance: 12 },
    ],
    env: {
      intensity: 0.7,
      formers: [
        { form: 'rect', color: '#fff4dc', intensity: 1.6, pos: [0, 6, -5], scale: [8, 8, 1], rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#ffd59a', intensity: 2.4, pos: [-10, 2, -5], scale: [10, 2.5, 1], rot: [0, Math.PI / 2] },
        { form: 'rect', color: '#8a6d4b', intensity: 0.6, pos: [10, 1.5, -5], scale: [10, 3, 1], rot: [0, -Math.PI / 2] },
      ],
    },
    spawn: { x: 0, z: 0.6, yaw: 0 },
    nour: { x: -1.75, z: -2.5 },
    tint: '#e3a65c',
    bloom: 0.55,
  },
  '2016': {
    background: '#c9dbea',
    fog: { color: '#c3d0dc', density: 0.0035 },
    hemi: { sky: '#e4edf7', ground: '#4a4f57', intensity: 0.5 },
    sun: { color: '#fff1dc', intensity: 1.7, pos: [14, 9, 3] },
    points: [
      { color: '#e6f1ff', intensity: 16, pos: [0, 5.3, -9], distance: 16 },
      { color: '#8fc8ff', intensity: 9, pos: [-9, 3.6, -15], distance: 12 },
    ],
    env: {
      intensity: 0.65,
      formers: [
        { form: 'rect', color: '#ffffff', intensity: 1.6, pos: [0, 10, -6], scale: [16, 16, 1], rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#bcd8f2', intensity: 1.4, pos: [12, 3, -6], scale: [14, 6, 1], rot: [0, -Math.PI / 2] },
        { form: 'rect', color: '#3a4656', intensity: 0.6, pos: [-12, 3, -6], scale: [14, 6, 1], rot: [0, Math.PI / 2] },
      ],
    },
    spawn: { x: 0, z: 1.6, yaw: 0 },
    nour: { x: -2.3, z: -1.9 },
    compare: { x: 4.2, z: -1.4, yaw: 0 },
    tint: '#8fc8ff',
    bloom: 0.5,
  },
  '2026': {
    background: '#0b1016',
    fog: { color: '#101820', density: 0.006 },
    hemi: { sky: '#cfe6ff', ground: '#45423d', intensity: 0.95 },
    sun: { color: '#e6f2ff', intensity: 1.55, pos: [4, 12, 2] },
    points: [
      { color: '#62d9f5', intensity: 22, pos: [0, 4.2, -10], distance: 16 },
      { color: '#ffe2bd', intensity: 12, pos: [10, 4.5, -18], distance: 14 },
    ],
    env: {
      intensity: 1,
      formers: [
        { form: 'rect', color: '#e9f6ff', intensity: 1.8, pos: [0, 8, -7], scale: [3, 18, 1], rot: [Math.PI / 2, 0] },
        { form: 'ring', color: '#62d9f5', intensity: 2, pos: [0, 4, -7], scale: 6, rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#d4a56a', intensity: 0.9, pos: [-10, 2, -6], scale: [12, 3, 1], rot: [0, Math.PI / 2] },
        { form: 'rect', color: '#dfeaf5', intensity: 1.1, pos: [10, 3, -12], scale: [16, 3, 1], rot: [0, -Math.PI / 2] },
        { form: 'rect', color: '#bcd0e4', intensity: 0.9, pos: [0, 3, 6], scale: [20, 4, 1], rot: [0, Math.PI] },
      ],
    },
    spawn: { x: 0, z: 2.0, yaw: 0 },
    nour: { x: -2.4, z: -1.8 },
    tint: '#3fd0ff',
    bloom: 0.9,
  },
  '2036': {
    background: '#cfe2ec',
    fog: { color: '#d6e6ec', density: 0.0072 },
    hemi: { sky: '#eef6ff', ground: '#7d8a62', intensity: 0.55 },
    sun: { color: '#fff0d8', intensity: 2.1, pos: [-14, 12, 6] },
    points: [
      { color: '#fff1d6', intensity: 10, pos: [0, 4.2, -16], distance: 12 },
      { color: '#e2f4ff', intensity: 8, pos: [14, 3.6, -27.5], distance: 12 },
    ],
    env: {
      intensity: 0.55,
      formers: [
        { form: 'rect', color: '#fffaf0', intensity: 2, pos: [0, 14, -16], scale: [30, 30, 1], rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#9fd59a', intensity: 0.9, pos: [16, 2, -16], scale: [24, 4, 1], rot: [0, -Math.PI / 2] },
        { form: 'rect', color: '#ffe2b0', intensity: 1.4, pos: [-16, 5, -16], scale: [24, 8, 1], rot: [0, Math.PI / 2] },
        { form: 'rect', color: '#cfe6f5', intensity: 1.1, pos: [0, 4, 8], scale: [30, 8, 1], rot: [0, Math.PI] },
      ],
    },
    spawn: { x: 0, z: 2.0, yaw: 0 },
    nour: { x: -2.4, z: -1.4 },
    compare: { x: 4.2, z: -3.4, yaw: 0 },
    tint: '#7fdc9a',
    bloom: 0.5,
    grain: 0.35,
  },
  '2046': {
    background: '#f1d9b0',
    fog: { color: '#efd9b6', density: 0.0036 },
    hemi: { sky: '#fff3dc', ground: '#8a7a5a', intensity: 0.6 },
    sun: { color: '#ffd59a', intensity: 2.4, pos: [-10, 9, -16] },
    points: [
      { color: '#9ff0ff', intensity: 12, pos: [0, 3.2, -24], distance: 12 },
      { color: '#ffd27a', intensity: 14, pos: [0, 12, -24], distance: 18 },
    ],
    env: {
      intensity: 0.6,
      formers: [
        { form: 'circle', color: '#fff0cc', intensity: 3, pos: [-10, 9, -16], scale: 8 },
        { form: 'rect', color: '#ffe8bd', intensity: 1.4, pos: [0, 16, -20], scale: [30, 30, 1], rot: [Math.PI / 2, 0] },
        { form: 'rect', color: '#a6e2ff', intensity: 0.8, pos: [16, 3, -20], scale: [24, 6, 1], rot: [0, -Math.PI / 2] },
        { form: 'rect', color: '#ffd9a6', intensity: 1.1, pos: [0, 4, 8], scale: [30, 8, 1], rot: [0, Math.PI] },
      ],
    },
    spawn: { x: 0, z: 2.6, yaw: 0 },
    nour: { x: -6.0, z: -1.2 },
    compare: { x: 6.4, z: -5.6, yaw: 0 },
    tint: '#ffd27a',
    bloom: 0.6,
    grain: 0.35,
  },
  ...THEME_PLACES_CFG,
}

/** Yaw NOUR faces by default: toward the place's spawn point. */
export function nourYaw(p: Place) {
  const c = PLACES[p]
  return Math.atan2(c.spawn.x - c.nour.x, c.spawn.z - c.nour.z)
}
