import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { director } from '../../state/director'
import { journeyRuntime as rt, type CircleCollider } from '../../state/journey'
import type { Palette } from '../../journey/kit/palette'
import { FONT, rand } from '../../journey/kit/textures'
import { buildModel } from '../../journey/models'
import { clickable, PlaceReady, Sign, useBuilt, usePalette } from '../../journey/scenes/kit'
import { MOON_SAMPLES, MOON_STATION } from '../places'
import { useThemes } from '../state'
import { earthTex, Portal, Stars, useDispose, useThemeLayout, usePortalWalkIn, useTS } from './common'

const SIZE = 220
const HALF = 74
const ROVER_PARK = { x: 4, z: 2.2, yaw: 0 }
const GATE = { x: -9, z: 4 }

/** Craters of the landscape: centre, radius, depth (none on the station's flat ground or the sample sites). */
const CRATERS = (() => {
  const r = rand(17)
  const out: { x: number; z: number; r: number; d: number }[] = [
    { x: -30, z: -45, r: 14, d: 3.2 },
    { x: 34, z: -52, r: 10, d: 2.4 },
    { x: -8, z: -36, r: 6, d: 1.4 },
    { x: 30, z: 18, r: 9, d: 2 },
  ]
  while (out.length < 34) {
    const c = { x: (r() * 2 - 1) * 70, z: (r() * 2 - 1) * 70, r: 1.5 + r() * 4.5, d: 0.3 + r() * 0.9 }
    if (Math.hypot(c.x - MOON_STATION.x, c.z - MOON_STATION.z) < 18) continue
    if (MOON_SAMPLES.some((s) => Math.hypot(c.x - s.x, c.z - s.z) < c.r + 4)) continue
    out.push(c)
  }
  return out
})()

/** Terrain height (metres) at x, z: gentle swells, craters with raised rims, flat ground around the station. */
export function moonHeight(x: number, z: number) {
  let h = 0.7 * Math.sin(x * 0.045) * Math.cos(z * 0.04) + 0.3 * Math.sin(x * 0.13 + 1) * Math.sin(z * 0.11 + 2) + 0.08 * Math.sin(x * 0.7) * Math.sin(z * 0.6)
  for (const c of CRATERS) {
    const d = Math.hypot(x - c.x, z - c.z)
    if (d < c.r) h -= c.d * (1 - (d / c.r) ** 2)
    const rim = (d - c.r) / (c.r * 0.35)
    h += c.d * 0.35 * Math.exp(-rim * rim)
  }
  const ds = Math.hypot(x - MOON_STATION.x, z - (MOON_STATION.z - 3))
  const k = THREE.MathUtils.smoothstep(ds, 11, 20)
  return h * k
}

function useTerrain(P: Palette) {
  return useMemo(() => {
    const seg = 200
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position as THREE.BufferAttribute
    const col = new Float32Array(pos.count * 3)
    const r = rand(3)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const h = moonHeight(x, z)
      pos.setY(i, h)
      const g = 0.52 + h * 0.05 + (r() - 0.5) * 0.06
      col.set([g, g, g * 1.02], i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    geo.computeVertexNormals()
    const mesh = new THREE.Mesh(geo, P.std('#b9b6b0', 0.96, 0, { vertexColors: true }))
    return mesh
  }, [P])
}

/** Scattered boulders (one instanced mesh) and their colliders. */
function useBoulders(P: Palette) {
  return useMemo(() => {
    const r = rand(29)
    const list: { x: number; z: number; s: number }[] = []
    while (list.length < 60) {
      const x = (r() * 2 - 1) * 66
      const z = (r() * 2 - 1) * 66
      if (Math.hypot(x - MOON_STATION.x, z - MOON_STATION.z) < 16) continue
      if (MOON_SAMPLES.some((s) => Math.hypot(x - s.x, z - s.z) < 5)) continue
      list.push({ x, z, s: 0.3 + r() ** 2 * 1.6 })
    }
    const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), P.std('#8d8a85', 0.95, 0), list.length)
    const o = new THREE.Object3D()
    list.forEach((b, i) => {
      o.position.set(b.x, moonHeight(b.x, b.z) + b.s * 0.3, b.z)
      o.rotation.set(r() * 3, r() * 3, r() * 3)
      o.scale.set(b.s, b.s * 0.7, b.s * 1.1)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    const circles: CircleCollider[] = list.filter((b) => b.s > 0.6).map((b) => ({ x: b.x, z: b.z, r: b.s * 0.95 }))
    return { mesh, circles }
  }, [P])
}

/** The research station: modules, airlock, solar arrays and an antenna. */
function useStation(P: Palette) {
  return useBuilt((b) => {
    const white = P.std('#eef0f2', 0.45, 0.15)
    const grey = P.std('#9aa3ad', 0.4, 0.6)
    const gold = P.std('#d4a54a', 0.3, 1)
    const panel = P.std('#1a3a6e', 0.25, 0.6, { emissive: '#0a1a38', emissiveIntensity: 0.6 })
    const { x, z } = MOON_STATION
    const mod = new THREE.CylinderGeometry(2.1, 2.1, 9, 32)
    mod.rotateZ(Math.PI / 2)
    b.add(mod, white, x, 2.3, z)
    b.ball(white, 2.1, x - 4.5, 2.3, z, 24)
    b.ball(white, 2.1, x + 4.5, 2.3, z, 24)
    for (const s of [-3, 0, 3]) b.add(new THREE.TorusGeometry(2.12, 0.06, 6, 40), grey, x + s, 2.3, z, Math.PI / 2)
    b.block(gold, 9, 0.3, 4.4, x, 0, z)
    // airlock facing the landscape
    b.cyl(white, 1.0, 1.0, 2.6, x, 0.3, z - 2.4, 24)
    b.block(P.std('#2a3038', 0.4, 0.5), 1.1, 1.9, 0.1, x, 0.4, z - 3.4)
    b.block(P.glow('#7fbfff', 1.2), 1.15, 0.06, 0.12, x, 2.35, z - 3.38)
    // solar arrays
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const px = x + s * (9 + i * 3.2)
        b.cyl(grey, 0.06, 0.06, 1.4, px, 0, z, 6)
        b.add(new THREE.BoxGeometry(2.8, 0.06, 1.8), panel, px, 1.5, z, 0, -0.5)
      }
    // antenna
    b.cyl(grey, 0.05, 0.08, 4, x + 3, 4.2, z + 0.5, 8)
    const dish = new THREE.SphereGeometry(0.8, 20, 8, 0, Math.PI * 2, 0, Math.PI / 3)
    b.add(dish, white, x + 3, 8.4, z + 0.5, 0, -0.6)
    b.collideBox(x, z, 13.4, 4.6)
    b.collideCircle(x, z - 2.4, 1.1)
    for (const s of [-1, 1]) b.collideBox(x + s * 12.2, z, 9.6, 1.9)
  }, [P])
}

/** A sample site: a light beacon, a marked rock, a ring on the ground; dark once collected. */
function SampleSite({ P, id, x, z }: { P: Palette; id: string; x: number; z: number }) {
  const done = useThemes((s) => s.mission.samples.includes(id))
  const y = moonHeight(x, z)
  const m = useMemo(() => ({ beam: P.holo('#7fbfff', 0.28), ring: P.holo('#7fbfff', 0.8), rock: P.std('#6f6a62', 0.9, 0, { emissive: '#1a3a6e', emissiveIntensity: 0.6 }) }), [P])
  const beam = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (beam.current) (beam.current.material as THREE.MeshBasicMaterial).opacity = 0.18 + 0.1 * Math.sin(s.clock.elapsedTime * 2 + x)
  })
  if (done)
    return (
      <mesh material={m.ring} position={[x, y + 0.05, z]} rotation-x={-Math.PI / 2} scale={0.5}>
        <ringGeometry args={[1.2, 1.3, 32]} />
      </mesh>
    )
  return (
    <group position={[x, y, z]} {...clickable(`sample:${id}`)}>
      <mesh ref={beam} material={m.beam} position-y={9}>
        <cylinderGeometry args={[0.35, 0.6, 18, 16, 1, true]} />
      </mesh>
      <mesh material={m.ring} position-y={0.05} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.2, 1.35, 40]} />
      </mesh>
      <mesh material={m.rock} position-y={0.25}>
        <dodecahedronGeometry args={[0.35, 0]} />
      </mesh>
    </group>
  )
}

/** The rover: parked by the station, or driven by the visitor (it follows the terrain). */
function Rover({ P, collider }: { P: Palette; collider: CircleCollider }) {
  const g = useMemo(() => {
    const m = buildModel('lunarRover', P)
    m.scale.setScalar(1.7)
    m.rotation.y = Math.PI / 2 // the model's front is +x; the rover drives along −z
    return m
  }, [P])
  useDispose(g)
  const wheels = useMemo(() => {
    const w: THREE.Object3D[] = []
    g.traverse((o) => o.name === 'wheel' && w.push(o))
    return w
  }, [g])
  const root = useRef<THREE.Group>(null)
  const park = useRef({ ...ROVER_PARK })
  const was = useRef(false)
  const last = useRef({ x: ROVER_PARK.x, z: ROVER_PARK.z })
  useFrame(() => {
    const pl = rt.player
    if (rt.rover && !was.current) {
      // getting in: the visitor takes the rover's place and heading
      Object.assign(pl, { x: park.current.x, z: park.current.z, yaw: park.current.yaw, vx: 0, vz: 0 })
      collider.r = 0
    }
    if (!rt.rover && was.current) {
      // getting out: the rover stays, the visitor steps beside it
      park.current = { x: pl.x, z: pl.z, yaw: pl.yaw }
      pl.x += Math.cos(pl.yaw) * 2.4
      pl.z -= Math.sin(pl.yaw) * 2.4
      collider.r = 1.4
    }
    was.current = rt.rover
    const p = rt.rover ? { x: pl.x, z: pl.z, yaw: pl.yaw } : park.current
    collider.x = p.x
    collider.z = p.z
    const it = rt.interactables.find((i) => i.id === 'rover')
    if (it) {
      // while driving, the rover is not a destination (the HUD offers "leave the rover")
      it.x = rt.rover ? 1e6 : p.x
      it.z = rt.rover ? 1e6 : p.z
    }
    const r = root.current
    if (!r) return
    const y = moonHeight(p.x, p.z)
    r.position.set(p.x, y, p.z)
    // tilt with the slope (pitch along the heading, roll across it)
    const fx = -Math.sin(p.yaw)
    const fz = -Math.cos(p.yaw)
    const pitch = Math.atan2(moonHeight(p.x + fx * 1.2, p.z + fz * 1.2) - moonHeight(p.x - fx * 1.2, p.z - fz * 1.2), 2.4)
    const roll = Math.atan2(moonHeight(p.x - fz * 1, p.z + fx * 1) - moonHeight(p.x + fz * 1, p.z - fx * 1), 2)
    r.rotation.set(pitch, p.yaw, roll, 'YXZ')
    const moved = Math.hypot(p.x - last.current.x, p.z - last.current.z)
    if (!director.reduced) for (const w of wheels) w.rotation.y -= moved / 0.29
    last.current = { x: p.x, z: p.z }
  })
  return (
    <group ref={root} {...clickable('rover')}>
      <primitive object={g} />
    </group>
  )
}

export default function Moon() {
  const P = usePalette()
  const { t, lang } = useTS()
  const terrain = useTerrain(P)
  const boulders = useBoulders(P)
  const station = useStation(P)
  useDispose(terrain, boulders.mesh)
  const roverCol = useMemo<CircleCollider>(() => ({ x: ROVER_PARK.x, z: ROVER_PARK.z, r: 1.4 }), [])
  const sky = useMemo(
    () => ({
      earth: P.track(new THREE.MeshStandardMaterial({ map: P.tex(earthTex({ w: 1024 })), roughness: 0.8, emissive: '#16305a', emissiveIntensity: 0.25, fog: false })),
      atmo: P.track(new THREE.MeshBasicMaterial({ color: '#7fb6ff', transparent: true, opacity: 0.18, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })),
      sun: P.track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#fffaf0').multiplyScalar(3), fog: false, toneMapped: false })),
    }),
    [P],
  )
  useThemeLayout(
    'moon',
    () => ({
      walk: { minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF },
      boxes: [...station.boxes],
      circles: [...station.circles, ...boulders.circles, roverCol],
      interactables: [
        ...MOON_SAMPLES.map((s) => ({ id: `sample:${s.id}`, x: s.x, y: moonHeight(s.x, s.z) + 0.5, z: s.z, range: 5, facing: 0.2 })),
        { id: 'habitat', x: MOON_STATION.x, y: 1.4, z: MOON_STATION.z - 3.6, range: 5, facing: 0.4 },
        { id: 'rover', x: ROVER_PARK.x, y: 0.8, z: ROVER_PARK.z, range: 3.4, facing: 0.4 },
        { id: 'observatory', x: GATE.x, y: 1.6, z: GATE.z, range: 3.6, facing: 0.5 },
      ],
    }),
    { ground: moonHeight },
  )
  usePortalWalkIn([{ id: 'observatory', x: GATE.x, z: GATE.z, r: 0.85 }])
  return (
    <group>
      <primitive object={terrain} />
      <primitive object={boulders.mesh} />
      <primitive object={station.group} />
      <Stars count={2600} r={230} size={1.4} />
      {/* the Earth low above the horizon, and the Sun */}
      <group position={[70, 52, -190]}>
        <mesh material={sky.earth} rotation-y={-1.2}>
          <sphereGeometry args={[11, 48, 32]} />
        </mesh>
        <mesh material={sky.atmo} scale={1.08}>
          <sphereGeometry args={[11, 32, 20]} />
        </mesh>
      </group>
      <mesh material={sky.sun} position={[-160, 120, 95]}>
        <sphereGeometry args={[5, 24, 16]} />
      </mesh>
      {MOON_SAMPLES.map((s) => (
        <SampleSite key={s.id} P={P} id={s.id} x={s.x} z={s.z} />
      ))}
      <Rover P={P} collider={roverCol} />
      <group position={[MOON_STATION.x, 0, MOON_STATION.z - 3.5]} {...clickable('habitat')}>
        <Sign key={`st-${lang}`} P={P} lines={[t.prompts.habitat]} w={3.2} h={0.34} pos={[0, 3.6, 0.1]} opts={{ fg: '#7fbfff', glow: true, font: FONT.display }} />
      </group>
      <Sign key={`sim-${lang}`} P={P} lines={[t.simulation]} w={4} h={0.3} pos={[MOON_STATION.x, 5.2, MOON_STATION.z - 2.2]} opts={{ fg: '#dfe6f0', glow: true }} />
      <Portal key={`gate-${lang}`} id="observatory" P={P} pos={[GATE.x, 0, GATE.z]} ry={Math.PI / 2} color="#a98bff" label={t.worlds.cosmos.title} w={2.4} h={3.2} />
      <PlaceReady place="moon" />
    </group>
  )
}
