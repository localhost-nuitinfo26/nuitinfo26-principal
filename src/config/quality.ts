import type { QualityTier } from '../lib/device'

export interface QualitySettings {
  dpr: [number, number]
  shadows: number // shadow map size, 0 = off
  reflector: number // reflection resolution, 0 = plain stone
  ao: boolean
  bloom: boolean
  grain: boolean
  msaa: number
  dust: number
  swirl: number
  stars: number
  segments: number // radial segments of portal rings
  texture: number // procedural texture size
  mist: number
}

export const QUALITY: Record<QualityTier, QualitySettings> = {
  high: { dpr: [1, 1.75], shadows: 2048, reflector: 1024, ao: true, bloom: true, grain: true, msaa: 4, dust: 900, swirl: 700, stars: 1800, segments: 192, texture: 1024, mist: 5 },
  medium: { dpr: [0.75, 1.4], shadows: 1024, reflector: 512, ao: false, bloom: true, grain: true, msaa: 0, dust: 600, swirl: 400, stars: 1200, segments: 128, texture: 1024, mist: 3 },
  low: { dpr: [0.6, 1.15], shadows: 0, reflector: 0, ao: false, bloom: true, grain: false, msaa: 0, dust: 260, swirl: 220, stars: 700, segments: 96, texture: 512, mist: 2 },
}
