import { Suspense, lazy, useEffect, useMemo } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { QUALITY } from '../config/quality'
import { PALETTE } from '../config/theme'
import { useStore } from '../state/store'
import { useJourney } from '../state/journey'
import { PLACES } from '../journey/places'
import { PerformanceManager } from '../perf/PerformanceManager'
import { AtmosphericParticles } from './AtmosphericParticles'
import { CinematicCamera } from './CinematicCamera'
import { DirectorDriver } from './DirectorDriver'
import { createMaterials } from './materials'
import { MuseumArchitecture } from './MuseumArchitecture'
import { MuseumPlaza } from './MuseumPlaza'
import { PostFX } from './PostFX'
import { SceneLighting } from './SceneLighting'
import { FOG_COLOR, SkyEnvironment } from './SkyEnvironment'
import { TimePortal } from './TimePortal'
import { TransitionTunnel } from './TransitionTunnel'
import { disposeTextures } from './textures'

const AtriumWorld = lazy(() => import('../atrium/AtriumWorld'))
const JourneyWorld = lazy(() => import('../journey/JourneyWorld'))

/** Compiles every shader up front, then reports the GPU as ready after two real frames. */
function GpuReady() {
  const { gl, scene, camera } = useThree()
  const markLoaded = useStore((s) => s.markLoaded)
  useEffect(() => {
    let cancelled = false
    const done = () => {
      let n = 0
      const tick = () => {
        if (cancelled) return
        if (++n >= 3) markLoaded('gpu')
        else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }
    gl.compileAsync(scene, camera).then(done, done)
    return () => {
      cancelled = true
    }
  }, [gl, scene, camera, markLoaded])
  return null
}

/** The museum exterior: plaza, facade and the time portal (Part 01). */
function ExteriorWorld() {
  const tier = useStore((s) => s.tier)
  const markLoaded = useStore((s) => s.markLoaded)
  const q = QUALITY[tier]
  const shadows = q.shadows > 0

  const materials = useMemo(() => createMaterials(q.texture), [q.texture])
  useEffect(() => {
    markLoaded('textures')
    return () => materials.dispose()
  }, [materials, markLoaded])
  useEffect(() => () => disposeTextures(), [])

  return (
    <>
      <color attach="background" args={[PALETTE.obsidian]} />
      <fogExp2 attach="fog" args={[FOG_COLOR, 0.0042]} />
      <DirectorDriver />
      <CinematicCamera />
      <SceneLighting shadowSize={q.shadows} />
      <SkyEnvironment stars={q.stars} />
      <MuseumArchitecture materials={materials} shadows={shadows} />
      <TimePortal materials={materials} segments={q.segments} texSize={q.texture} swirlCount={q.swirl} shadows={shadows} />
      <MuseumPlaza materials={materials} reflector={q.reflector} texSize={q.texture} mistLayers={q.mist} shadows={shadows} />
      <AtmosphericParticles count={q.dust} />
      <GpuReady />
    </>
  )
}

/**
 * Scene manager: one canvas and renderer for the whole museum. Worlds are
 * swapped inside it (no reload); the transition tunnel, post-processing and the
 * performance manager are shared.
 */
function Worlds() {
  const tier = useStore((s) => s.tier)
  const world = useStore((s) => s.world)
  const place = useJourney((s) => s.place)
  const q = QUALITY[tier]
  return (
    <>
      {world === 'exterior' ? (
        <ExteriorWorld />
      ) : (
        <Suspense fallback={null}>{world === 'atrium' ? <AtriumWorld /> : <JourneyWorld />}</Suspense>
      )}
      <TransitionTunnel count={tier === 'low' ? 350 : 700} />
      <PostFX q={q} interior={world !== 'exterior'} bloom={world === 'journey' ? PLACES[place].bloom : 1} grain={world === 'journey' ? (PLACES[place].grain ?? 1) : 1} />
      <PerformanceManager />
    </>
  )
}

export default function MuseumScene() {
  const tier = useStore((s) => s.tier)
  const dpr = useStore((s) => s.dpr)
  const setWebgl = useStore((s) => s.setWebgl)
  const q = QUALITY[tier]

  return (
    <Canvas
      className="scene-canvas"
      aria-hidden="true"
      dpr={dpr}
      flat
      shadows={q.shadows > 0 ? 'percentage' : false}
      camera={{ fov: 48, near: 0.3, far: 2500, position: [0, 9, 200] }}
      gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
      onCreated={({ gl }) => {
        // Synchronous shader-error checks stall compilation; keep them for development only.
        gl.debug.checkShaderErrors = import.meta.env.DEV
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          setWebgl(false)
        })
      }}
    >
      <Worlds />
    </Canvas>
  )
}
