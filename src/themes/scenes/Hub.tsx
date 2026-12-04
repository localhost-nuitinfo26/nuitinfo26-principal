import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { director } from '../../state/director'
import { journeyRuntime, useJourney } from '../../state/journey'
import type { Palette } from '../../journey/kit/palette'
import { FONT, rand } from '../../journey/kit/textures'
import { buildModel } from '../../journey/models'
import { Dust, PlaceReady, Sign, TimeDoor, useBuilt, usePalette } from '../../journey/scenes/kit'
import { HUB_PORTAL_R, HUB_R, portalPos, WORLD_COLOR } from '../places'
import { BADGE_OF, WORLD_IDS, type WorldId } from '../types'
import { cloudTex, earthTex, Portal, Spinner, useDispose, useThemeLayout, usePortalWalkIn, useTS } from './common'

const WALL_H = 9

/* ----------------------------------------------------- the sculptures */
/** Neural network: three layers of nodes, their links, and pulses travelling through them. */
function NeuralSculpture({ P, color }: { P: Palette; color: string }) {
  const { nodes, links, pulses, edges } = useMemo(() => {
    const layers = [5, 7, 7, 4]
    const pts: THREE.Vector3[][] = layers.map((n, li) => Array.from({ length: n }, (_, i) => new THREE.Vector3((li - 1.5) * 0.75, (i - (n - 1) / 2) * 0.36, Math.sin(i * 1.7 + li) * 0.18)))
    const flat = pts.flat()
    const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 8), P.glow(color, 1.5), flat.length)
    const m = new THREE.Matrix4()
    flat.forEach((p, i) => nodes.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
    const edges: [THREE.Vector3, THREE.Vector3][] = []
    for (let l = 0; l < pts.length - 1; l++) for (const a of pts[l]) for (const b of pts[l + 1]) edges.push([a, b])
    const pos = new Float32Array(edges.length * 6)
    edges.forEach(([a, b], i) => pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6))
    const lg = new THREE.BufferGeometry()
    lg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const links = new THREE.LineSegments(lg, P.track(new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.28, toneMapped: false })))
    const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), P.glow('#ffffff', 1.8), 24)
    return { nodes, links, pulses, edges }
  }, [P, color])
  useDispose(nodes, links, pulses)
  const seeds = useMemo(() => Array.from({ length: 24 }, (_, i) => ({ e: (i * 37) % edges.length, o: i / 24 })), [edges])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame((s) => {
    const t = director.reduced ? 0 : s.clock.elapsedTime
    seeds.forEach((sd, i) => {
      const k = (t * 0.6 + sd.o) % 1
      const e = edges[(sd.e + Math.floor(t * 0.6 + sd.o) * 11) % edges.length]
      v.lerpVectors(e[0], e[1], k)
      pulses.setMatrixAt(i, m.makeTranslation(v.x, v.y, v.z))
    })
    pulses.instanceMatrix.needsUpdate = true
  })
  return (
    <Spinner speed={0.15}>
      <primitive object={nodes} />
      <primitive object={links} />
      <primitive object={pulses} />
    </Spinner>
  )
}

function DnaSculpture({ P }: { P: Palette }) {
  const g = useMemo(() => {
    const m = buildModel('dnaModel', P)
    m.scale.setScalar(3)
    m.position.y = -1.05
    return m
  }, [P])
  useDispose(g)
  return (
    <Spinner speed={0.35}>
      <primitive object={g} />
    </Spinner>
  )
}

/** A small planetary system: a star and three planets on tilted orbits. */
function OrbitSculpture({ P, color }: { P: Palette; color: string }) {
  const planets = useRef<THREE.Group[]>([])
  const m = useMemo(
    () => ({
      sun: P.glow('#ffcf7a', 1.6),
      orbit: P.holo(color, 0.45),
      p: [P.std('#c98a5a', 0.6), P.std('#4f8fd0', 0.5), P.std('#d9c08a', 0.6)],
      ring: P.holo('#e8d6a6', 0.6),
    }),
    [P, color],
  )
  const radii = [0.6, 0.95, 1.3]
  useFrame((s) => {
    const t = director.reduced ? 0 : s.clock.elapsedTime
    planets.current.forEach((g, i) => {
      if (!g) return
      const a = t * (0.9 - i * 0.25) + i * 2
      g.position.set(Math.cos(a) * radii[i], 0, Math.sin(a) * radii[i])
    })
  })
  return (
    <group rotation-x={0.35}>
      <mesh material={m.sun}>
        <sphereGeometry args={[0.26, 24, 16]} />
      </mesh>
      {radii.map((r, i) => (
        <group key={r}>
          <mesh material={m.orbit} rotation-x={Math.PI / 2}>
            <torusGeometry args={[r, 0.008, 4, 80]} />
          </mesh>
          <group ref={(g) => void (planets.current[i] = g!)}>
            <mesh material={m.p[i]}>
              <sphereGeometry args={[0.08 + i * 0.03, 16, 12]} />
            </mesh>
            {i === 2 && (
              <mesh material={m.ring} rotation-x={Math.PI / 2.4}>
                <torusGeometry args={[0.2, 0.02, 4, 32]} />
              </mesh>
            )}
          </group>
        </group>
      ))}
    </group>
  )
}

/** The living Earth wrapped in leaves. */
function EarthSculpture({ P }: { P: Palette }) {
  const m = useMemo(
    () => ({
      earth: P.std('#ffffff', 0.7, 0, { map: P.tex(earthTex({ w: 512 })) }),
      cloud: P.track(new THREE.MeshStandardMaterial({ map: P.tex(cloudTex(5)), transparent: true, depthWrite: false, roughness: 1 })),
      leaf: P.std('#5fbf4a', 0.6, 0, { side: THREE.DoubleSide }),
      vine: P.std('#3f7a2e', 0.7, 0),
    }),
    [P],
  )
  const leaves = useMemo(() => {
    const r = rand(9)
    const geo = new THREE.SphereGeometry(0.09, 8, 6)
    geo.scale(1, 0.25, 0.55)
    const inst = new THREE.InstancedMesh(geo, m.leaf, 90)
    const o = new THREE.Object3D()
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 6
      const y = -0.85 + (i / 90) * 0.9
      const rr = Math.sqrt(Math.max(0, 1.02 * 1.02 - y * y)) + 0.04
      o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr)
      o.lookAt(0, y, 0)
      o.rotateX(r() * 1.2 - 0.6)
      o.rotateZ(r() * 3)
      o.updateMatrix()
      inst.setMatrixAt(i, o.matrix)
    }
    return inst
  }, [m])
  useDispose(leaves)
  return (
    <group>
      <Spinner speed={0.12}>
        <mesh material={m.earth}>
          <sphereGeometry args={[1, 40, 28]} />
        </mesh>
        <mesh material={m.cloud} scale={1.03}>
          <sphereGeometry args={[1, 32, 20]} />
        </mesh>
      </Spinner>
      <primitive object={leaves} />
    </group>
  )
}

/* -------------------------------------------- holographic achievements */
/** The four badges float around NOUR's platform; earned ones glow and turn. */
function Emblems({ P }: { P: Palette }) {
  const badges = useJourney((s) => s.progress.badges)
  const { t } = useTS()
  const m = useMemo(() => {
    const out: Record<string, { on: THREE.Material; off: THREE.Material }> = {}
    WORLD_IDS.forEach((w) => {
      out[w] = { on: P.holo(WORLD_COLOR[w], 0.85), off: P.holo(WORLD_COLOR[w], 0.12, { wireframe: true }) }
    })
    return out
  }, [P])
  const shapes: Record<WorldId, () => THREE.BufferGeometry> = {
    nexus: () => new THREE.IcosahedronGeometry(0.22, 0),
    frontier: () => new THREE.TorusKnotGeometry(0.14, 0.04, 64, 8),
    cosmos: () => new THREE.OctahedronGeometry(0.24, 0),
    planet: () => new THREE.DodecahedronGeometry(0.22, 0),
  }
  const geos = useMemo(() => Object.fromEntries(WORLD_IDS.map((w) => [w, shapes[w]()])) as Record<WorldId, THREE.BufferGeometry>, [])
  useDispose(...Object.values(geos))
  return (
    <group>
      {WORLD_IDS.map((w, i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        const on = badges.includes(BADGE_OF[w])
        return (
          <group key={w} position={[Math.sin(a) * 2.5, 2.3, 1.2 + Math.cos(a) * 2.5]}>
            <Spinner speed={on ? 0.8 : 0.1}>
              <mesh geometry={geos[w]} material={on ? m[w].on : m[w].off} />
            </Spinner>
            {on && <Sign P={P} lines={[t.badges[BADGE_OF[w]].name]} w={1.3} h={0.2} pos={[0, -0.42, 0]} ry={a} opts={{ fg: WORLD_COLOR[w], glow: true, font: FONT.display }} />}
          </group>
        )
      })}
    </group>
  )
}

/* ---------------------------------------------------------- the hall */
function useHall(P: Palette) {
  return useBuilt((b) => {
    const stone = P.std('#121317', 0.16, 0.55, { envMapIntensity: 1.3 })
    const ti = P.std('#4e545d', 0.34, 0.85)
    const tiDark = P.std('#262a31', 0.4, 0.8)
    const gold = P.std('#d4b477', 0.25, 1)
    const goldGlow = P.glow('#e6c07a', 1.3)
    // reflective floor and its engraved gold rings
    b.add(new THREE.CircleGeometry(HUB_R + 0.4, 96), stone, 0, 0, 0, 0, -Math.PI / 2)
    for (const r of [3.4, 7, 10.6]) b.add(new THREE.RingGeometry(r, r + 0.05, 128), goldGlow, 0, 0.006, 0, 0, -Math.PI / 2)
    // engraved meridians between the rings
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      b.add(new THREE.PlaneGeometry(0.03, 3.4), gold, Math.sin(a) * 8.8, 0.005, -Math.cos(a) * 8.8, -a, -Math.PI / 2)
    }
    // the wall: titanium panels behind a ring of columns
    const wall = new THREE.CylinderGeometry(HUB_R + 0.5, HUB_R + 0.5, WALL_H, 96, 1, true)
    wall.scale(-1, 1, 1)
    b.add(wall, tiDark, 0, WALL_H / 2, 0)
    b.add(new THREE.CylinderGeometry(HUB_R + 0.45, HUB_R + 0.45, 0.12, 96, 1, true).scale(-1, 1, 1), goldGlow, 0, 6.6, 0)
    b.add(new THREE.CylinderGeometry(HUB_R + 0.45, HUB_R + 0.45, 0.05, 96, 1, true).scale(-1, 1, 1), goldGlow, 0, 0.5, 0)
    const gaps = [...WORLD_IDS.map((w) => portalPos(w).yaw * -1), Math.PI]
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      if (gaps.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.24)) continue
      const x = Math.sin(a) * (HUB_R - 0.4)
      const z = -Math.cos(a) * (HUB_R - 0.4)
      b.cyl(ti, 0.32, 0.38, WALL_H - 0.6, x, 0, z, 20, true)
      b.cyl(gold, 0.5, 0.5, 0.18, x, 0, z, 20)
      b.cyl(gold, 0.46, 0.34, 0.3, x, WALL_H - 0.6, z, 20)
    }
    // ceiling: a coffered titanium dome with a gold oculus
    const dome = new THREE.SphereGeometry(HUB_R + 0.5, 64, 16, 0, Math.PI * 2, 0, Math.PI / 2.6)
    dome.scale(-1, 0.42, -1)
    b.add(dome, tiDark, 0, WALL_H, 0)
    b.add(new THREE.TorusGeometry(2.4, 0.16, 12, 64), gold, 0, WALL_H + (HUB_R + 0.5) * 0.42 * 0.83, 0, 0, Math.PI / 2)
    // NOUR's central platform: an inlaid disc of lighter stone ringed with gold
    b.add(new THREE.CircleGeometry(2.4, 64), P.std('#24262c', 0.12, 0.6), 0, 0.004, 1.2, 0, -Math.PI / 2)
    b.add(new THREE.RingGeometry(2.4, 2.5, 96), gold, 0, 0.005, 1.2, 0, -Math.PI / 2)
    b.add(new THREE.RingGeometry(1.5, 1.53, 96), goldGlow, 0, 0.006, 1.2, 0, -Math.PI / 2)
    // the archway back to the Grand Atrium
    b.block(ti, 4.6, 0.12, 1.8, 0, 0, HUB_R - 0.6)
  }, [P])
}

/** Illuminated paths from the platform to each portal (and to the atrium door). */
function Paths({ P }: { P: Palette }) {
  const built = useBuilt(
    (b) => {
      for (const w of WORLD_IDS) {
        const p = portalPos(w)
        const a = -p.yaw
        const len = HUB_PORTAL_R - 3.6
        const mid = 3.2 + len / 2
        const mat = P.glow(WORLD_COLOR[w], 1.2)
        for (const s of [-1, 1]) {
          const ox = Math.cos(a) * s * 0.7
          const oz = Math.sin(a) * s * 0.7
          b.add(new THREE.PlaneGeometry(0.06, len), mat, Math.sin(a) * mid + ox, 0.008, -Math.cos(a) * mid + oz, -a, -Math.PI / 2)
        }
        // stepping lights along the path
        for (let k = 0; k < 6; k++) {
          const d = 4 + k * 1.4
          b.add(new THREE.CircleGeometry(0.09, 12), mat, Math.sin(a) * d, 0.009, -Math.cos(a) * d, 0, -Math.PI / 2)
        }
      }
      const g = P.glow('#e6c07a', 1)
      for (const s of [-1, 1]) b.add(new THREE.PlaneGeometry(0.06, 8.6), g, s * 0.8, 0.008, 8.4, 0, -Math.PI / 2)
    },
    [P],
  )
  return <primitive object={built.group} />
}

export default function Hub() {
  const P = usePalette()
  const { t, lang } = useTS()
  const hall = useHall(P)
  const halo = useRef<THREE.Mesh>(null)
  const haloMat = useMemo(() => P.holo('#e6c07a', 0.05), [P])
  useFrame((s) => {
    const k = journeyRuntime.lights
    haloMat.opacity = (0.045 + 0.02 * Math.sin(s.clock.elapsedTime * 0.8)) * k
  })

  const portals = WORLD_IDS.map((w) => ({ w, ...portalPos(w) }))
  useThemeLayout(
    'hub',
    () => ({
      walk: { minX: -HUB_R, maxX: HUB_R, minZ: -HUB_R, maxZ: HUB_R },
      boxes: [...hall.boxes],
      circles: [...hall.circles],
      interactables: [
        ...portals.map((p) => ({ id: `portal:${p.w}`, x: p.x, y: 1.8, z: p.z, range: 4.6, facing: 0.5 })),
        { id: 'atrium', x: 0, y: 1.6, z: HUB_R - 0.9, range: 4, facing: 0.5 },
      ],
    }),
    { round: { x: 0, z: 0, r: HUB_R - 0.55 } },
  )
  usePortalWalkIn(portals.map((p) => ({ id: `portal:${p.w}`, x: p.x, z: p.z })))

  return (
    <group>
      <primitive object={hall.group} />
      <Paths P={P} />
      {/* a column of soft light above NOUR's platform */}
      <mesh ref={halo} material={haloMat} position={[0, 4.6, 1.2]}>
        <cylinderGeometry args={[1.2, 1.7, 9, 48, 1, true]} />
      </mesh>
      <Sign key={`title-${lang}`} P={P} lines={[t.hall.toUpperCase()]} w={7} h={0.6} pos={[0, 7.4, -HUB_R + 0.1]} opts={{ fg: '#e6c07a', glow: true, font: FONT.display, weight: '600' }} />
      <Sign key={`sub-${lang}`} P={P} lines={[`II · ${t.hallSub}`]} w={4} h={0.34} pos={[0, 6.9, -HUB_R + 0.1]} opts={{ fg: '#bfc8d6', glow: true, font: FONT.serif }} />
      {portals.map((p) => (
        <Portal key={`${p.w}-${lang}`} id={`portal:${p.w}`} P={P} pos={[p.x, 0, p.z]} ry={p.yaw} color={WORLD_COLOR[p.w]} label={t.worlds[p.w].title}>
          <group position={[0, 6.5, 0.6]} scale={1.5}>
            {p.w === 'nexus' && <NeuralSculpture P={P} color={WORLD_COLOR.nexus} />}
            {p.w === 'frontier' && <DnaSculpture P={P} />}
            {p.w === 'cosmos' && <OrbitSculpture P={P} color={WORLD_COLOR.cosmos} />}
            {p.w === 'planet' && <EarthSculpture P={P} />}
          </group>
          <Sign P={P} lines={[t.worlds[p.w].subtitle]} w={3.4} h={0.26} pos={[0, 0.5, 0.42]} opts={{ fg: '#dfe6f0', glow: true }} />
        </Portal>
      ))}
      <TimeDoor key={`atr-${lang}`} id="atrium" P={P} pos={[0, 0, HUB_R - 0.3]} ry={Math.PI} color="#ffc978" label={t.hud.atrium} w={2.6} h={3.4} />
      <Emblems P={P} />
      <Dust count={220} box={[-11, 11, 0.3, 7, -11, 11]} color="#ffe2b0" size={2.5} />
      <PlaceReady place="hub" />
    </group>
  )
}
