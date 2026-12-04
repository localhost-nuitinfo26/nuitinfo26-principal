import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { QUALITY } from '../config/quality'
import { useStore } from '../state/store'
import type { QualityTier } from '../lib/device'

const ORDER: QualityTier[] = ['high', 'medium', 'low']

/** Live frame-time measurements, exposed for the debug overlay and automated checks. */
export const perfStats = { fps: 0, frameMs: 0, samples: [] as number[], tier: 'high' as QualityTier, dpr: 1, programs: 0, calls: 0, triangles: 0 }

declare global {
  interface Window {
    __m2046?: typeof perfStats
  }
}

/**
 * Measures real frame times and adapts quality: first the pixel ratio, then the tier
 * (which drops reflections, AO, shadows and particle counts).
 */
export function PerformanceManager() {
  const tier = useStore((s) => s.tier)
  const dpr = useStore((s) => s.dpr)
  const setTier = useStore((s) => s.setTier)
  const setDpr = useStore((s) => s.setDpr)
  const acc = useRef({ frames: 0, time: 0 })

  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    // development only: lets the scripts in scripts/ inspect the scene graph
    if (import.meta.env.DEV) Object.assign(window, { __scene: scene, __camera: camera })
  }, [scene])
  useEffect(() => {
    window.__m2046 = perfStats
    // count every pass of a frame (scene + post-processing), reset once per frame below
    gl.info.autoReset = false
    return () => {
      gl.info.autoReset = true
    }
  }, [gl])
  const frame = useRef({ calls: 0, triangles: 0 })
  // runs first in each frame: the totals now held are those of the previous, complete frame
  useFrame((state) => {
    frame.current.calls = state.gl.info.render.calls
    frame.current.triangles = state.gl.info.render.triangles
    state.gl.info.reset()
  }, -1000)
  perfStats.tier = tier
  perfStats.dpr = dpr

  useFrame((state, dt) => {
    acc.current.frames++
    acc.current.time += dt
    if (acc.current.time >= 1) {
      perfStats.fps = Math.round(acc.current.frames / acc.current.time)
      perfStats.frameMs = +((acc.current.time / acc.current.frames) * 1000).toFixed(1)
      perfStats.samples.push(perfStats.fps)
      perfStats.programs = state.gl.info.programs?.length ?? 0
      perfStats.calls = frame.current.calls
      perfStats.triangles = frame.current.triangles
      if (perfStats.samples.length > 60) perfStats.samples.shift()
      acc.current.frames = 0
      acc.current.time = 0
    }
  })

  const fixed = new URLSearchParams(window.location.search).has('quality')

  return (
    <PerformanceMonitor
      ms={400}
      iterations={6}
      bounds={(refresh) => (refresh > 90 ? [50, 90] : [40, 60])}
      flipflops={4}
      onDecline={() => {
        if (fixed) return
        const [min] = QUALITY[tier].dpr
        if (dpr - 0.2 >= min) setDpr(+(dpr - 0.2).toFixed(2))
        else {
          const i = ORDER.indexOf(tier)
          if (i < ORDER.length - 1) {
            const next = ORDER[i + 1]
            setTier(next)
            setDpr(Math.min(QUALITY[next].dpr[1], Math.max(QUALITY[next].dpr[0], dpr)))
          }
        }
      }}
      onIncline={() => {
        if (fixed) return
        const [, max] = QUALITY[tier].dpr
        const cap = Math.min(max, window.devicePixelRatio || 1)
        if (dpr + 0.15 <= cap) setDpr(+(dpr + 0.15).toFixed(2))
      }}
    />
  )
}
