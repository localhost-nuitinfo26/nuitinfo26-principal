import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { director } from '../../state/director'
import { journeyRuntime as rt } from '../../state/journey'
import type { Palette } from '../../journey/kit/palette'
import { canvasTex, FONT, rand } from '../../journey/kit/textures'
import { clickable, PlaceReady, Sign, Station, useBuilt, usePalette } from '../../journey/scenes/kit'
import { WORLD_COLOR } from '../places'
import { earthTex, Portal, Stars, useThemeLayout, usePortalWalkIn, useTS } from './common'

const C = WORLD_COLOR.cosmos
const CX = 0
const CZ = -13
const DOME_R = 15
const POOL_R = 7.9
const SUN_Y = 1.5

/** Bodies of the solar system: orbit radius, size and speed adjusted for the exhibition. */
const PLANETS: { id: string; orbit: number; size: number; color: string; speed: number; ring?: boolean; bands?: boolean }[] = [
  { id: 'mercury', orbit: 2.0, size: 0.12, color: '#b5a89a', speed: 1.6 },
  { id: 'venus', orbit: 2.7, size: 0.2, color: '#e6c98a', speed: 1.2 },
  { id: 'earth', orbit: 3.4, size: 0.22, color: '#ffffff', speed: 1.0 },
  { id: 'mars', orbit: 4.1, size: 0.16, color: '#c8613f', speed: 0.8 },
  { id: 'jupiter', orbit: 5.0, size: 0.48, color: '#d8b48a', speed: 0.45, bands: true },
  { id: 'saturn', orbit: 5.9, size: 0.4, color: '#e3cf9a', speed: 0.34, ring: true, bands: true },
  { id: 'uranus', orbit: 6.6, size: 0.3, color: '#9fe3e8', speed: 0.24 },
  { id: 'neptune', orbit: 7.2, size: 0.29, color: '#4f7fe0', speed: 0.18 },
]

function bandsTex(base: string, seed: number) {
  return canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    const r = rand(seed)
    for (let y = 0; y < h; y += 4 + Math.floor(r() * 8)) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '120,80,50' : '255,240,220'},${0.12 + r() * 0.2})`
      ctx.fillRect(0, y, w, 2 + r() * 6)
    }
  })
}

/**
 * The interactive solar system: the Sun and eight planets on lit orbits.
 * Select a body (click / tap, or from the panel); pause the orbits.
 */
function SolarSystem({ P }: { P: Palette }) {
  const mats = useMemo(() => {
    const out: Record<string, THREE.Material> = {}
    for (const p of PLANETS) {
      if (p.id === 'earth') out[p.id] = P.std('#ffffff', 0.7, 0, { map: P.tex(earthTex({ w: 512 })), emissive: '#0b1a33', emissiveIntensity: 0.4 })
      else out[p.id] = P.std(p.color, 0.75, 0, { map: p.bands ? P.tex(bandsTex(p.color, p.orbit * 10)) : null, emissive: p.color, emissiveIntensity: 0.12 })
    }
    return { planets: out, sun: P.glow('#ffcf7a', 2.2), corona: P.holo('#ffb347', 0.25), orbit: P.holo(C, 0.3), orbitSel: P.holo('#ffffff', 0.8), ring: P.holo('#e8d6a6', 0.55), sel: P.holo('#ffffff', 0.9) }
  }, [P])
  const groups = useRef<(THREE.Group | null)[]>([])
  const orbits = useRef<(THREE.Mesh | null)[]>([])
  const sel = useRef<THREE.Mesh>(null)
  const angles = useMemo(() => PLANETS.map((_, i) => i * 1.7), [])
  const corona = useRef<THREE.Mesh>(null)
  useFrame((s, dt) => {
    const d = Math.min(dt, 0.1)
    const k = rt.solarPaused ? 0 : director.reduced ? 0.15 : 1
    PLANETS.forEach((p, i) => {
      angles[i] += p.speed * d * 0.22 * k
      const g = groups.current[i]
      if (g) {
        g.position.set(Math.cos(angles[i]) * p.orbit, 0, Math.sin(angles[i]) * p.orbit)
        g.rotation.y += d * 0.6 * k
      }
      const o = orbits.current[i]
      if (o) o.material = rt.planet === p.id ? mats.orbitSel : mats.orbit
    })
    const idx = PLANETS.findIndex((p) => p.id === rt.planet)
    if (sel.current) {
      sel.current.visible = !!rt.planet
      if (idx >= 0 && groups.current[idx]) {
        sel.current.position.copy(groups.current[idx]!.position)
        sel.current.scale.setScalar(PLANETS[idx].size * 1.9)
      } else if (rt.planet === 'sun') {
        sel.current.position.set(0, 0, 0)
        sel.current.scale.setScalar(1.25)
      }
      sel.current.rotation.z = s.clock.elapsedTime
    }
    if (corona.current) corona.current.scale.setScalar(1 + 0.04 * Math.sin(s.clock.elapsedTime * 1.7))
  })
  return (
    <group position={[CX, SUN_Y, CZ]}>
      <mesh material={mats.sun} {...clickable('planet:sun')}>
        <sphereGeometry args={[0.85, 40, 28]} />
      </mesh>
      <mesh ref={corona} material={mats.corona}>
        <sphereGeometry args={[1.15, 32, 20]} />
      </mesh>
      {PLANETS.map((p, i) => (
        <group key={p.id}>
          <mesh ref={(m) => void (orbits.current[i] = m)} material={mats.orbit} rotation-x={Math.PI / 2}>
            <torusGeometry args={[p.orbit, 0.012, 4, 128]} />
          </mesh>
          <group ref={(g) => void (groups.current[i] = g)}>
            <mesh material={mats.planets[p.id]} {...clickable(`planet:${p.id}`)}>
              <sphereGeometry args={[p.size, 32, 20]} />
            </mesh>
            {p.ring && (
              <mesh material={mats.ring} rotation-x={Math.PI / 2.4}>
                <ringGeometry args={[p.size * 1.35, p.size * 2.1, 48]} />
              </mesh>
            )}
          </group>
        </group>
      ))}
      <mesh ref={sel} material={mats.sel} visible={false}>
        <torusGeometry args={[1, 0.03, 6, 48]} />
      </mesh>
    </group>
  )
}

function floorTex() {
  return canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#0a0d22'
    ctx.fillRect(0, 0, w, h)
    const r = rand(5)
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = `rgba(200,200,255,${r() * 0.35})`
      ctx.fillRect(r() * w, r() * h, 1.5, 1.5)
    }
  })
}

function useObservatory(P: Palette) {
  return useBuilt((b) => {
    const floor = P.std('#ffffff', 0.2, 0.5, { map: P.tex(floorTex()), envMapIntensity: 1 })
    const dome = P.std('#0a0c22', 0.6, 0.3, { side: THREE.BackSide })
    const gold = P.std('#d4b477', 0.28, 1)
    const rib = P.glow('#6f6cff', 0.8)
    const violet = P.glow(C, 1.3)
    b.add(new THREE.CircleGeometry(DOME_R + 0.3, 96), floor, CX, 0, CZ, 0, -Math.PI / 2)
    const sky = new THREE.SphereGeometry(DOME_R + 0.3, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2)
    b.add(sky, dome, CX, 0, CZ)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI
      const g = new THREE.TorusGeometry(DOME_R + 0.2, 0.025, 4, 96, Math.PI)
      b.add(g, rib, CX, 0, CZ, a, 0)
    }
    b.add(new THREE.TorusGeometry(DOME_R + 0.1, 0.12, 8, 128), gold, CX, 0.06, CZ, 0, Math.PI / 2)
    b.add(new THREE.TorusGeometry(DOME_R - 0.1, 0.04, 6, 128), violet, CX, 2.6, CZ, 0, Math.PI / 2)
    // the dark pool beneath the solar system, its rim and railing
    b.add(new THREE.CircleGeometry(POOL_R, 96), P.std('#04050e', 0.05, 0.8, { envMapIntensity: 1.6 }), CX, 0.02, CZ, 0, -Math.PI / 2)
    b.add(new THREE.TorusGeometry(POOL_R, 0.06, 8, 128), violet, CX, 0.08, CZ, 0, Math.PI / 2)
    b.add(new THREE.TorusGeometry(POOL_R + 0.1, 0.03, 6, 128), P.std('#9aa6b2', 0.3, 0.9), CX, 0.95, CZ, 0, Math.PI / 2)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2
      b.cyl(P.std('#9aa6b2', 0.3, 0.9), 0.02, 0.02, 0.95, CX + Math.cos(a) * (POOL_R + 0.1), 0, CZ + Math.sin(a) * (POOL_R + 0.1), 6)
    }
    b.collideCircle(CX, CZ, POOL_R + 0.15)
  }, [P])
}

/** A big refracting telescope pointing up at the dome (scenery). */
function Telescope({ P, x, z, ry }: { P: Palette; x: number; z: number; ry: number }) {
  const built = useBuilt(
    (b) => {
      const w = P.std('#e9edf2', 0.35, 0.3)
      const d = P.std('#2a3038', 0.35, 0.7)
      b.cyl(d, 0.5, 0.7, 0.4, 0, 0, 0, 24)
      b.cyl(w, 0.18, 0.22, 1.6, 0, 0.4, 0, 16)
      const tubeG = new THREE.CylinderGeometry(0.32, 0.38, 4.2, 28)
      b.add(tubeG, w, 0, 3.2, 0.6, 0, -0.75)
      b.add(new THREE.TorusGeometry(0.33, 0.04, 8, 28), d, 0, 4.85, 2.0, 0, -0.75 + Math.PI / 2)
    },
    [P],
  )
  return <primitive object={built.group} position={[x, 0, z]} rotation-y={ry} />
}

/** The mission kiosk beside the Moon gateway. */
function MissionKiosk({ P, x, z, ry }: { P: Palette; x: number; z: number; ry: number }) {
  const m = useMemo(() => ({ b: P.std('#1a1d33', 0.35, 0.6), s: P.glow('#7fbfff', 0.9) }), [P])
  return (
    <group position={[x, 0, z]} rotation-y={ry} {...clickable('experience')}>
      <mesh material={m.b} position-y={0.55}>
        <boxGeometry args={[1.1, 1.1, 0.45]} />
      </mesh>
      <mesh material={m.s} position={[0, 1.4, 0.03]} rotation-x={-0.25}>
        <planeGeometry args={[0.95, 0.55]} />
      </mesh>
    </group>
  )
}

const ring = (a: number, r = 11.6) => ({ x: CX + Math.sin(a) * r, z: CZ + Math.cos(a) * r, ry: a + Math.PI })
const D = Math.PI / 180

export default function Cosmos() {
  const P = usePalette()
  const { t, lang } = useTS()
  const obs = useObservatory(P)
  const st = {
    hubble: ring(-50 * D),
    sat: ring(50 * D),
    probe: ring(-92 * D),
    spec: ring(92 * D),
    suit: ring(-132 * D),
    rover: ring(132 * D),
    kiosk: ring(160 * D, 12.4),
    tele: ring(-160 * D, 12.6),
  }
  const gate = { x: CX, z: CZ - DOME_R + 0.6 }
  useThemeLayout(
    'cosmos',
    () => ({
      walk: { minX: CX - DOME_R, maxX: CX + DOME_R, minZ: CZ - DOME_R, maxZ: CZ + DOME_R },
      boxes: [...obs.boxes, { x: st.kiosk.x, z: st.kiosk.z, hx: 0.6, hz: 0.3, rot: st.kiosk.ry }],
      circles: [...obs.circles, { x: st.tele.x, z: st.tele.z, r: 0.8 }, { x: st.suit.x, z: st.suit.z, r: 0.45 }, { x: st.rover.x, z: st.rover.z, r: 0.8 }],
      interactables: [
        { id: 'installation', x: CX, y: SUN_Y, z: CZ, range: 10.5, facing: 0.8, view: 13 },
        { id: 'experience', x: st.kiosk.x, y: 1.2, z: st.kiosk.z, range: 3, facing: 0.5, view: 2.6 },
        { id: 'artifact:cs-hubble', x: st.hubble.x, y: 1.2, z: st.hubble.z, range: 3, facing: 0.5 },
        { id: 'artifact:cs-satellite', x: st.sat.x, y: 1.2, z: st.sat.z, range: 3, facing: 0.5 },
        { id: 'artifact:cs-probe', x: st.probe.x, y: 1.2, z: st.probe.z, range: 3, facing: 0.5 },
        { id: 'artifact:cs-spectrometer', x: st.spec.x, y: 1.2, z: st.spec.z, range: 3, facing: 0.5 },
        { id: 'artifact:cs-suit', x: st.suit.x, y: 1.2, z: st.suit.z, range: 3, facing: 0.5 },
        { id: 'artifact:cs-rover', x: st.rover.x, y: 0.8, z: st.rover.z, range: 3.2, facing: 0.5 },
        { id: 'gateway', x: gate.x, y: 1.8, z: gate.z + 0.4, range: 4.2, facing: 0.5 },
        { id: 'hub', x: 0, y: 1.6, z: 1.1, range: 3.4, facing: 0.5 },
      ],
    }),
    { round: { x: CX, z: CZ, r: DOME_R - 0.45 } },
  )
  usePortalWalkIn([
    { id: 'hub', x: 0, z: 1.4, r: 0.8 },
    { id: 'gateway', x: gate.x, z: gate.z, r: 0.9 },
  ])
  return (
    <group>
      <primitive object={obs.group} />
      <group position={[CX, 0, CZ]}>
        <Stars count={2200} r={DOME_R - 0.4} size={1.8} />
      </group>
      <SolarSystem P={P} />
      <Sign key={`sol-${lang}`} P={P} lines={[t.worlds.cosmos.installation.title]} w={3.4} h={0.32} pos={[0, 0.04, CZ + POOL_R + 0.6]} rx={-Math.PI / 2} opts={{ fg: C, glow: true, font: FONT.display }} />
      <Sign key={`scale-${lang}`} P={P} lines={[t.exhibitionScale]} w={5.4} h={0.24} pos={[0, 0.04, CZ + POOL_R + 1.05]} rx={-Math.PI / 2} opts={{ fg: '#c9c6ff', glow: true }} />
      <Station id="cs-hubble" model="hubble" P={P} x={st.hubble.x} z={st.hubble.z} ry={st.hubble.ry} color={C} />
      <Station id="cs-satellite" model="commSatellite" P={P} x={st.sat.x} z={st.sat.z} ry={st.sat.ry} color={C} />
      <Station id="cs-probe" model="probe" P={P} x={st.probe.x} z={st.probe.z} ry={st.probe.ry} color={C} />
      <Station id="cs-spectrometer" model="spectrometer" P={P} x={st.spec.x} z={st.spec.z} ry={st.spec.ry} color={C} />
      <Station id="cs-suit" model="spacesuit" P={P} x={st.suit.x} z={st.suit.z} ry={st.suit.ry} plinth="none" color={C} />
      <Station id="cs-rover" model="lunarRover" P={P} x={st.rover.x} z={st.rover.z} ry={st.rover.ry} plinth="none" scale={1.4} color={C} />
      <Telescope P={P} x={st.tele.x} z={st.tele.z} ry={st.tele.ry} />
      <MissionKiosk P={P} x={st.kiosk.x} z={st.kiosk.z} ry={st.kiosk.ry} />
      <Sign key={`mis-${lang}`} P={P} lines={[t.worlds.cosmos.activity.title]} w={2.4} h={0.26} pos={[st.kiosk.x, 2.1, st.kiosk.z]} ry={st.kiosk.ry} opts={{ fg: '#7fbfff', glow: true }} />
      <Portal key={`moon-${lang}`} id="gateway" P={P} pos={[gate.x, 0, gate.z]} color="#9fb4d8" label={t.moonTitle} w={3} h={4} />
      <Portal key={`hub-${lang}`} id="hub" P={P} pos={[0, 0, 1.75]} ry={Math.PI} color="#e6c07a" label={t.hall} w={2.4} h={3.2} />
      <PlaceReady place="cosmos" />
    </group>
  )
}
