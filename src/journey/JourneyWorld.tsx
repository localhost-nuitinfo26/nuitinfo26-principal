import * as THREE from 'three'
import { Suspense, lazy, useEffect, useMemo, useRef, type ComponentType, type LazyExoticComponent } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { QUALITY } from '../config/quality'
import { useStore } from '../state/store'
import { Environment, Lightformer } from '@react-three/drei'
import { Nour } from '../atrium/nour/Nour'
import { journeyRuntime, useJourney, type Place } from '../state/journey'
import { comparisonById, ERAS } from './content'
import type { EraId } from './content/types'
import { ERA_LOADERS } from './eraLoaders'
import { JourneyCamera } from './JourneyCamera'
import { nourYaw, PLACES } from './places'
import { Corridor } from './scenes/Corridor'
import { PlaceReady, select, Station, usePalette } from './scenes/kit'
import { THEME_LOADERS } from '../themes/loaders'
import { isThemePlace, type ThemePlace } from '../themes/types'

const ERA_SCENES = Object.fromEntries(Object.entries(ERA_LOADERS).map(([id, load]) => [id, lazy(load)])) as Record<EraId, LazyExoticComponent<ComponentType>>
const THEME_SCENES = Object.fromEntries(Object.entries(THEME_LOADERS).map(([id, load]) => [id, lazy(load)])) as Record<ThemePlace, LazyExoticComponent<ComponentType>>

/**
 * One light rig for every place (same light count, so compiled shader programs
 * carry over from one era to the next): hemisphere, sun, two points. Colours and
 * strengths follow the place, scaled by the arrival light-up.
 */
function LightRig({ place }: { place: Place }) {
  const scene = useThree((s) => s.scene)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const p0 = useRef<THREE.PointLight>(null)
  const p1 = useRef<THREE.PointLight>(null)
  const cfg = PLACES[place]
  useEffect(() => {
    hemi.current?.color.set(cfg.hemi.sky)
    hemi.current?.groundColor.set(cfg.hemi.ground)
    sun.current?.color.set(cfg.sun.color)
    sun.current?.position.set(...cfg.sun.pos)
    ;[p0.current, p1.current].forEach((p, i) => {
      if (!p) return
      const c = cfg.points[i]
      p.color.set(c.color)
      p.position.set(...c.pos)
      p.distance = c.distance
    })
  }, [cfg])
  const shadowSize = useStore((s) => QUALITY[s.tier].shadows)
  useEffect(() => {
    const s = sun.current
    if (!s) return
    s.castShadow = shadowSize > 0
    s.shadow.mapSize.set(shadowSize || 512, shadowSize || 512)
    Object.assign(s.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 })
    s.shadow.camera.updateProjectionMatrix()
    s.shadow.bias = -0.0004
    s.shadow.normalBias = 0.03
    s.shadow.map?.dispose()
    s.shadow.map = null
    scene.add(s.target)
    return () => {
      scene.remove(s.target)
    }
  }, [shadowSize, scene])
  const dir = useMemo(() => new THREE.Vector3(...cfg.sun.pos).normalize(), [cfg])
  useFrame(() => {
    // the sun's shadow follows the visitor (32 m square), snapped to its texels to avoid shimmering
    const s = sun.current
    if (s) {
      const step = 32 / (shadowSize || 512)
      const x = Math.round(journeyRuntime.player.x / step) * step
      const z = Math.round(journeyRuntime.player.z / step) * step
      s.target.position.set(x, 0, z)
      s.position.set(x + dir.x * 40, dir.y * 40, z + dir.z * 40)
    }
    const k = 0.3 + 0.7 * journeyRuntime.lights
    if (hemi.current) hemi.current.intensity = cfg.hemi.intensity * k
    if (sun.current) sun.current.intensity = cfg.sun.intensity * k
    if (p0.current) p0.current.intensity = cfg.points[0].intensity * k
    if (p1.current) p1.current.intensity = cfg.points[1].intensity * k
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={[cfg.hemi.sky, cfg.hemi.ground, cfg.hemi.intensity]} />
      <directionalLight ref={sun} position={cfg.sun.pos} color={cfg.sun.color} intensity={cfg.sun.intensity} />
      <pointLight ref={p0} decay={2} />
      <pointLight ref={p1} decay={2} />
    </>
  )
}

/** A procedural environment for reflections (no HDRI download), redrawn per place. */
function PlaceEnvironment({ place }: { place: Place }) {
  const env = PLACES[place].env
  return (
    <Environment key={place} resolution={64} frames={1} environmentIntensity={env.intensity}>
      <color attach="background" args={[PLACES[place].background]} />
      {env.formers.map((f, i) => (
        <Lightformer key={i} form={f.form} color={f.color} intensity={f.intensity} position={f.pos} scale={f.scale} rotation={[f.rot?.[0] ?? 0, f.rot?.[1] ?? 0, 0]} />
      ))}
    </Environment>
  )
}

function JourneyNour({ place }: { place: Place }) {
  const n = PLACES[place].nour
  const obsidian = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0b1018', roughness: 0.2, metalness: 0.35, envMapIntensity: 1.1 }), [])
  useEffect(() => () => obsidian.dispose(), [obsidian])
  const at = useMemo(() => ({ x: n.x, z: n.z, yaw: nourYaw(place) }), [n.x, n.z, place])
  return <Nour M={{ obsidian }} onSelect={() => select('nour')} at={at} />
}

/**
 * Then versus now: the two objects of a comparison on a lit platform, set
 * 2.3 m in front of the visitor when the comparison opens (`rt.compareAt`).
 * Each side is a Station ('cmp:0', 'cmp:1'), so it can be inspected in 360°.
 */
function ComparisonStage({ id }: { id: string }) {
  const P = usePalette()
  const c = comparisonById(id)
  const at = useMemo(() => ({ ...journeyRuntime.compareAt }), [id])
  const base = useMemo(() => {
    const disc = new THREE.CylinderGeometry(1.55, 1.65, 0.08, 64)
    const rim = new THREE.TorusGeometry(1.6, 0.012, 8, 96)
    const line = new THREE.BoxGeometry(0.012, 0.002, 2.2)
    return { disc, rim, line, body: P.std('#141922', 0.35, 0.6), glow: P.holo('#e6c07a', 0.85), cut: P.holo('#9fe7c4', 0.6) }
  }, [P])
  useEffect(() => () => [base.disc, base.rim, base.line].forEach((g) => g.dispose()), [base])
  const glow = useRef<THREE.Mesh>(null)
  useFrame((st) => {
    if (glow.current) (glow.current.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(st.clock.elapsedTime * 1.4) * 0.2
  })
  if (!c) return null
  const colorOf = (era: EraId) => ERAS[era].color
  return (
    <group position={[at.x, 0, at.z]} rotation-y={at.yaw}>
      <mesh geometry={base.disc} material={base.body} position-y={0.04} />
      <mesh ref={glow} geometry={base.rim} material={base.glow} position-y={0.085} rotation-x={Math.PI / 2} />
      <mesh geometry={base.line} material={c.speculative ? base.cut : base.glow} position-y={0.082} />
      <Station id="cmp:0" model={c.left.model} P={P} x={-0.72} z={0} y={0.08} color={colorOf(c.left.era)} />
      <Station id="cmp:1" model={c.right.model} P={P} x={0.72} z={0} y={0.08} color={colorOf(c.right.era)} />
    </group>
  )
}

/**
 * The Chronos journey, mounted in the shared canvas (Part 03). The Time Corridor
 * stays loaded (it is the hub); one era at a time is loaded on demand, as its own
 * code chunk, and unmounted (geometries, materials, textures disposed) when the
 * visitor leaves it.
 */
export default function JourneyWorld() {
  const place = useJourney((s) => s.place)
  const compare = useJourney((s) => s.compare)
  const cfg = PLACES[place]
  const theme = isThemePlace(place)
  const Era = place === 'corridor' ? null : isThemePlace(place) ? THEME_SCENES[place] : ERA_SCENES[place]
  return (
    <>
      <color key={`bg-${place}`} attach="background" args={[cfg.background]} />
      <fogExp2 key={`fog-${place}`} attach="fog" args={[cfg.fog.color, cfg.fog.density]} />
      <LightRig place={place} />
      <PlaceEnvironment place={place} />
      {!theme && <Corridor active={place === 'corridor'} />}
      {place === 'corridor' && <PlaceReady key="corridor" place="corridor" />}
      <Suspense fallback={null}>{Era && <Era key={place} />}</Suspense>
      {compare && <ComparisonStage key={compare} id={compare} />}
      <JourneyNour place={place} />
      <JourneyCamera />
    </>
  )
}
