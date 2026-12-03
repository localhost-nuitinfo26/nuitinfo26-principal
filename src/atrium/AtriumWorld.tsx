import * as THREE from 'three'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { QUALITY } from '../config/quality'
import { useAtrium } from '../state/atrium'
import { useStore } from '../state/store'
import { AtriumArchitecture } from './AtriumArchitecture'
import { AtriumCamera } from './AtriumCamera'
import { AtriumFloor } from './AtriumFloor'
import { AtriumLighting, AtriumParticles } from './AtriumLighting'
import { ArrivalPortal } from './ArrivalPortal'
import { flow } from './flow'
import { HumanityCore } from './HumanityCore'
import { JourneyGates } from './JourneyGates'
import { createAtriumMaterials } from './materials'
import { Nour } from './nour/Nour'
import { atriumRuntime, type InteractableId } from '../state/atrium'

/**
 * Behind the veil, rendering is paused while every atrium shader compiles
 * asynchronously (KHR_parallel_shader_compile where available), so the main
 * thread never blocks on a first frame. Then two real frames, then ready.
 */
function AtriumReady() {
  const { gl, scene, camera, setFrameloop } = useThree()
  useLayoutEffect(() => {
    setFrameloop('never')
    return () => setFrameloop('always')
  }, [setFrameloop])
  useEffect(() => {
    let cancelled = false
    const done = () => {
      if (cancelled) return
      performance.mark('m2046:atrium-compiled')
      setFrameloop('always')
      let n = 0
      const tick = () => {
        if (cancelled) return
        if (++n >= 3) {
          ;(window as unknown as { __m2046ReadyPrograms?: number }).__m2046ReadyPrograms = gl.info.programs?.length
          useAtrium.getState().setReady(true)
        }
        else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }
    performance.mark('m2046:atrium-mounted')
    // Frames are drawn into the post-processing composer's buffer, never straight
    // to the canvas, and three keys programs by render target (tone mapping and
    // output colour space). Compile against an offscreen target, or every
    // program would be compiled a second time on the first real frame.
    const prev = gl.getRenderTarget()
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    gl.setRenderTarget(rt)
    const compiling = gl.compileAsync(scene, camera)
    gl.setRenderTarget(prev)
    compiling.then(done, done).finally(() => rt.dispose())
    return () => {
      cancelled = true
    }
  }, [gl, scene, camera, setFrameloop])
  return null
}

/** Applies the arrival's light-up (atriumRuntime.lights) to the architectural emissives. */
function LightDriver({ M }: { M: ReturnType<typeof createAtriumMaterials> }) {
  const last = useRef(-1)
  useFrame(() => {
    const k = atriumRuntime.lights
    if (Math.abs(k - last.current) > 0.002) {
      last.current = k
      M.setLight(k)
    }
  })
  return null
}

/** 3D clicks: ignored while the pointer is locked (the centre prompt is used instead). */
const select = (id: InteractableId) => {
  atriumRuntime.hit = true
  if (useAtrium.getState().pointerLocked || atriumRuntime.dragged) return
  flow.interact(id)
}

/**
 * The Grand Atrium, mounted in the shared canvas when the visitor crosses the
 * portal. Lazy-loaded: its code is fetched while the entrance is on screen.
 */
export default function AtriumWorld() {
  const tier = useStore((s) => s.tier)
  const q = QUALITY[tier]
  // oculus shadows on the high tier only: every shadowed light multiplies shader variants and compile time
  const shadows = tier === 'high' && q.shadows > 0
  const M = useMemo(() => createAtriumMaterials(q.texture), [q.texture])
  useEffect(() => () => M.dispose(), [M])
  const shortArrival = useMemo(() => useAtrium.getState().atriumSeen, [])

  return (
    <>
      <color attach="background" args={['#06090f']} />
      <fogExp2 attach="fog" args={['#0c121b', 0.009]} />
      <AtriumLighting shadowSize={tier === 'high' ? q.shadows : 0} warm={false} />
      <AtriumArchitecture M={M} shadows={shadows} segments={q.segments} />
      <AtriumFloor M={M} reflector={q.reflector} texSize={q.texture} shadows={shadows} segments={q.segments} />
      <ArrivalPortal M={M} segments={q.segments} onSelect={() => select('exit')} />
      <HumanityCore M={M} particles={Math.round(q.dust * 0.45)} segments={q.segments} shadows={shadows} onSelect={() => select('core')} />
      <Nour M={M} onSelect={() => select('nour')} />
      <JourneyGates M={M} shadows={shadows} lights={false} onSelect={(id) => select(`gate:${id}`)} />
      <AtriumParticles count={Math.round(q.dust * 0.5)} />
      <AtriumCamera shortArrival={shortArrival} />
      <LightDriver M={M} />
      <AtriumReady />
    </>
  )
}
