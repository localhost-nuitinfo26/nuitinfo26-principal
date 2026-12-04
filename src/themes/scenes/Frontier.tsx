import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { director } from '../../state/director'
import { journeyRuntime as rt } from '../../state/journey'
import type { Palette } from '../../journey/kit/palette'
import { FONT } from '../../journey/kit/textures'
import { tube } from '../../journey/kit/builder'
import { clickable, Dust, PlaceReady, Sign, Station, useBuilt, usePalette } from '../../journey/scenes/kit'
import { WORLD_COLOR } from '../places'
import { Portal, useDispose, useThemeLayout, usePortalWalkIn, useTS } from './common'

const XL = -15
const XR = 15
const ZF = 2
const ZB = -28
const H = 6.5
const DNA = { x: 0, z: -13, h: 9, r: 1.35 }
const BODY = { x: -9.5, z: -20.5 }
const C = WORLD_COLOR.frontier
const ZONES = {
  en: ['ANATOMY HALL', 'MEDICAL TECHNOLOGY', 'GENETICS LABORATORY'],
  fr: ['SALLE D’ANATOMIE', 'TECHNOLOGIE MÉDICALE', 'LABORATOIRE DE GÉNÉTIQUE'],
  ar: ['قاعة التشريح', 'التقنيات الطبية', 'مختبر الوراثة'],
}
/** Base pairs: A–T and C–G (teaching colours, not real colours). */
const PAIR_COLORS = ['#ffd27a', '#7cffb2', '#ff8fb0', '#8fc8ff']

/* ------------------------------------------------- The Code of Life */
/** A DNA double helix nine metres tall: two strands and their base pairs, instanced, turning slowly. */
function CodeOfLife({ P }: { P: Palette }) {
  const { strands, pairs } = useMemo(() => {
    const turns = 4.5
    const n = 150
    const strands = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 8), P.std('#ffffff', 0.25, 0.1, { emissive: '#ffffff', emissiveIntensity: 0.25 }), n * 2)
    const pairs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), P.std('#ffffff', 0.35, 0, { emissive: '#ffffff', emissiveIntensity: 0.45 }), 54)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    const c1 = new THREE.Color('#3fb8ff')
    const c2 = new THREE.Color('#ff7aa8')
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const a = t * turns * Math.PI * 2
      const y = 0.4 + t * DNA.h
      strands.setMatrixAt(i * 2, m.makeTranslation(Math.cos(a) * DNA.r, y, Math.sin(a) * DNA.r))
      strands.setMatrixAt(i * 2 + 1, m.makeTranslation(Math.cos(a + Math.PI) * DNA.r, y, Math.sin(a + Math.PI) * DNA.r))
      strands.setColorAt(i * 2, c1)
      strands.setColorAt(i * 2 + 1, c2)
    }
    for (let k = 0; k < 54; k++) {
      const t = (k + 0.5) / 54
      const a = t * turns * Math.PI * 2
      const y = 0.4 + t * DNA.h
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
      q.setFromUnitVectors(up, dir)
      m.compose(new THREE.Vector3(0, y, 0), q, new THREE.Vector3(1, DNA.r * 2, 1))
      pairs.setMatrixAt(k, m)
      pairs.setColorAt(k, new THREE.Color(PAIR_COLORS[k % 4]))
    }
    return { strands, pairs }
  }, [P])
  useDispose(strands, pairs)
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += Math.min(dt, 0.1) * (director.reduced ? 0.03 : 0.18)
  })
  return (
    <group ref={g} position={[DNA.x, 0, DNA.z]} {...clickable('installation')}>
      <primitive object={strands} />
      <primitive object={pairs} />
    </group>
  )
}

/* -------------------------------------- Explore the Human Body model */
const ORGAN_SHAPES: Record<string, { pos: [number, number, number]; scale: [number, number, number]; color: string; system: string }> = {
  brain: { pos: [0, 1.66, 0], scale: [0.085, 0.07, 0.1], color: '#f2a7b8', system: 'nervous' },
  heart: { pos: [0.03, 1.27, 0.03], scale: [0.055, 0.065, 0.05], color: '#d6334a', system: 'circulation' },
  lungs: { pos: [0, 1.3, 0], scale: [0.16, 0.12, 0.08], color: '#f08a9a', system: 'respiration' },
  liver: { pos: [-0.06, 1.12, 0.02], scale: [0.1, 0.045, 0.06], color: '#8a3a2a', system: 'digestion' },
  stomach: { pos: [0.07, 1.1, 0.03], scale: [0.06, 0.05, 0.04], color: '#e0a080', system: 'digestion' },
  kidneys: { pos: [0, 1.02, -0.05], scale: [0.11, 0.04, 0.03], color: '#a8403a', system: 'circulation' },
  intestines: { pos: [0, 0.93, 0.03], scale: [0.11, 0.08, 0.05], color: '#e8b0a0', system: 'digestion' },
}

/** A translucent body with organs and body systems that light up and switch on and off (teaching model). */
function AnatomyModel({ P }: { P: Palette }) {
  const m = useMemo(
    () => ({
      skin: P.track(new THREE.MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.16, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide })),
      bone: P.std('#f3efe6', 0.5, 0),
      vessel: P.std('#d6334a', 0.4, 0, { emissive: '#4a0a14', emissiveIntensity: 0.6 }),
      vein: P.std('#3a5fbf', 0.4, 0, { emissive: '#0a1440', emissiveIntensity: 0.6 }),
      nerve: P.glow('#ffd27a', 1.2),
      airway: P.std('#d9c3c6', 0.5, 0),
      base: P.std('#eef3f3', 0.25, 0.2),
      rim: P.glow(C, 1.3),
      organs: Object.fromEntries(Object.entries(ORGAN_SHAPES).map(([k, o]) => [k, P.std(o.color, 0.45, 0, { emissive: o.color, emissiveIntensity: 0.15 })])) as Record<string, THREE.MeshStandardMaterial>,
    }),
    [P],
  )
  const geo = useMemo(() => {
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
    const skel: THREE.BufferGeometry[] = []
    const add = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rz = 0, rx = 0) => {
      g.rotateX(rx)
      g.rotateZ(rz)
      g.translate(x, y, z)
      return g
    }
    // skeleton: skull, spine, ribs, pelvis, limbs
    skel.push(add(new THREE.SphereGeometry(0.1, 12, 10), 0, 1.66, 0))
    skel.push(add(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 6), 0, 1.15, -0.06))
    for (let i = 0; i < 6; i++) skel.push(add(new THREE.TorusGeometry(0.13 - i * 0.006, 0.008, 4, 20, Math.PI * 1.6), 0, 1.38 - i * 0.05, 0, 0, Math.PI / 2))
    skel.push(add(new THREE.TorusGeometry(0.11, 0.025, 6, 16), 0, 0.86, 0, 0, Math.PI / 2.4))
    for (const s of [-1, 1]) {
      skel.push(add(new THREE.CylinderGeometry(0.02, 0.018, 0.42, 6), s * 0.1, 0.6, 0))
      skel.push(add(new THREE.CylinderGeometry(0.016, 0.014, 0.4, 6), s * 0.1, 0.2, 0))
      skel.push(add(new THREE.CylinderGeometry(0.014, 0.012, 0.3, 6), s * 0.25, 1.27, 0, s * 0.15))
      skel.push(add(new THREE.CylinderGeometry(0.012, 0.01, 0.27, 6), s * 0.28, 0.98, 0.02, s * 0.05))
    }
    const vessels = [
      tube([V(0.03, 1.27, 0.03), V(0.02, 1.4, 0.0), V(-0.02, 1.45, -0.02), V(0, 1.2, -0.05), V(0, 0.9, -0.04)], 0.012, 24, 6),
      tube([V(0, 0.9, -0.04), V(-0.1, 0.75, 0), V(-0.1, 0.4, 0.01), V(-0.1, 0.08, 0.02)], 0.009, 24, 6),
      tube([V(0, 0.9, -0.04), V(0.1, 0.75, 0), V(0.1, 0.4, 0.01), V(0.1, 0.08, 0.02)], 0.009, 24, 6),
      tube([V(0.02, 1.42, 0), V(0.18, 1.42, 0), V(0.26, 1.2, 0.02), V(0.29, 0.95, 0.03)], 0.007, 20, 6),
      tube([V(-0.02, 1.42, 0), V(-0.18, 1.42, 0), V(-0.26, 1.2, 0.02), V(-0.29, 0.95, 0.03)], 0.007, 20, 6),
      tube([V(0.01, 1.42, 0), V(0.03, 1.56, 0.02), V(0.03, 1.64, 0.02)], 0.007, 10, 6),
    ]
    const veins = [tube([V(-0.01, 1.25, 0.05), V(-0.04, 0.95, 0.0), V(-0.06, 0.4, 0.03), V(-0.06, 0.1, 0.03)], 0.008, 20, 6), tube([V(-0.01, 1.25, 0.05), V(-0.03, 1.55, 0.03), V(-0.04, 1.62, 0.04)], 0.007, 10, 6)]
    const nerves = [
      tube([V(0, 1.6, -0.03), V(0, 1.3, -0.07), V(0, 0.9, -0.07)], 0.006, 16, 5),
      tube([V(0, 0.9, -0.07), V(-0.08, 0.5, -0.02), V(-0.09, 0.1, 0)], 0.004, 16, 5),
      tube([V(0, 0.9, -0.07), V(0.08, 0.5, -0.02), V(0.09, 0.1, 0)], 0.004, 16, 5),
      tube([V(0, 1.42, -0.06), V(0.2, 1.38, -0.02), V(0.3, 0.95, 0.03)], 0.004, 16, 5),
      tube([V(0, 1.42, -0.06), V(-0.2, 1.38, -0.02), V(-0.3, 0.95, 0.03)], 0.004, 16, 5),
    ]
    const airway = [tube([V(0, 1.55, 0.04), V(0, 1.42, 0.02), V(0, 1.36, 0.0)], 0.014, 10, 6)]
    const body = [
      add(new THREE.SphereGeometry(0.12, 16, 12), 0, 1.66, 0),
      add(new THREE.CapsuleGeometry(0.17, 0.48, 6, 16), 0, 1.15, 0),
      ...[-1, 1].flatMap((s) => [add(new THREE.CapsuleGeometry(0.06, 0.72, 4, 10), s * 0.1, 0.42, 0), add(new THREE.CapsuleGeometry(0.045, 0.52, 4, 10), s * 0.27, 1.12, 0.02, s * 0.12)]),
    ]
    return { skel, vessels, veins, nerves, airway, body }
  }, [])
  useDispose(...geo.skel, ...geo.vessels, ...geo.veins, ...geo.nerves, ...geo.airway, ...geo.body)
  const groups = useRef<Record<string, THREE.Group | null>>({})
  const organs = useRef<Record<string, THREE.Mesh | null>>({})
  useFrame((s) => {
    for (const [k, g] of Object.entries(groups.current)) if (g) g.visible = rt.systems[k] !== false
    for (const [k, o] of Object.entries(organs.current)) {
      if (!o) continue
      const on = rt.organ === k
      const sys = ORGAN_SHAPES[k].system
      o.visible = rt.systems[sys] !== false || on
      m.organs[k].emissiveIntensity = on ? 0.9 + 0.4 * Math.sin(s.clock.elapsedTime * 4) : 0.12
    }
  })
  const sys = (k: string) => (g: THREE.Group | null) => void (groups.current[k] = g)
  return (
    <group position={[BODY.x, 0, BODY.z]} rotation-y={Math.PI / 2}>
      <mesh material={m.base} position-y={0.15}>
        <cylinderGeometry args={[0.75, 0.85, 0.3, 40]} />
      </mesh>
      <mesh material={m.rim} position-y={0.31} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.76, 0.012, 6, 64]} />
      </mesh>
      <group position-y={0.3} scale={1.15} {...clickable('experience')}>
        <group ref={sys('skeleton')}>
          {geo.skel.map((g, i) => (
            <mesh key={i} geometry={g} material={m.bone} />
          ))}
        </group>
        <group ref={sys('circulation')}>
          {geo.vessels.map((g, i) => (
            <mesh key={i} geometry={g} material={m.vessel} />
          ))}
          {geo.veins.map((g, i) => (
            <mesh key={i} geometry={g} material={m.vein} />
          ))}
        </group>
        <group ref={sys('nervous')}>
          {geo.nerves.map((g, i) => (
            <mesh key={i} geometry={g} material={m.nerve} />
          ))}
        </group>
        <group ref={sys('respiration')}>
          {geo.airway.map((g, i) => (
            <mesh key={i} geometry={g} material={m.airway} />
          ))}
        </group>
        {Object.entries(ORGAN_SHAPES).map(([k, o]) =>
          k === 'lungs' ? (
            <group key={k}>
              {[-1, 1].map((s) => (
                <mesh key={s} ref={s < 0 ? (r) => void (organs.current[k] = r) : undefined} material={m.organs[k]} position={[s * 0.075, o.pos[1], o.pos[2]]} scale={[0.065, 0.12, 0.07]} {...clickable(`organ:${k}`)}>
                  <sphereGeometry args={[1, 16, 12]} />
                </mesh>
              ))}
            </group>
          ) : (
            <mesh key={k} ref={(r) => void (organs.current[k] = r)} material={m.organs[k]} position={o.pos} scale={o.scale} {...clickable(`organ:${k}`)}>
              <sphereGeometry args={[1, 16, 12]} />
            </mesh>
          ),
        )}
        {geo.body.map((g, i) => (
          <mesh key={i} geometry={g} material={m.skin} renderOrder={2} />
        ))}
      </group>
    </group>
  )
}

function useCentre(P: Palette) {
  return useBuilt((b) => {
    const floor = P.std('#f4f7f7', 0.22, 0.15, { envMapIntensity: 1.1 })
    const wall = P.std('#f7fafa', 0.5, 0.05)
    const soft = P.std('#e2eceb', 0.45, 0.05)
    const teal = P.glow(C, 1.2)
    const W = XR - XL
    const D = ZF - ZB
    const cz = (ZF + ZB) / 2
    b.plane(floor, W, D, 0, 0, cz, 0, -Math.PI / 2)
    b.plane(P.std('#ffffff', 0.7, 0), W, D, 0, H, cz, 0, Math.PI / 2)
    b.block(wall, W, H, 0.3, 0, 0, ZB - 0.15)
    b.block(wall, W, H, 0.3, 0, 0, ZF + 0.15)
    b.block(wall, 0.3, H, D, XL - 0.15, 0, cz)
    b.block(wall, 0.3, H, D, XR + 0.15, 0, cz)
    // organic rounded pillars and a light line along every wall
    for (const [x, z] of [
      [XL + 1, ZB + 1],
      [XR - 1, ZB + 1],
      [XL + 1, ZF - 1],
      [XR - 1, ZF - 1],
    ])
      b.cyl(soft, 1.0, 1.2, H, x, 0, z, 32, true)
    for (const s of [-1, 1]) b.block(teal, 0.03, 0.05, D - 3, s * (XR - 0.02), 2.6, cz)
    b.block(teal, W - 3, 0.05, 0.03, 0, 2.6, ZB + 0.02)
    // the skylight above the helix and the observation platform
    b.add(new THREE.CircleGeometry(4.5, 64), P.glow('#ffffff', 1.4), DNA.x, H - 0.01, DNA.z, 0, Math.PI / 2)
    b.add(new THREE.TorusGeometry(4.6, 0.12, 8, 96), soft, DNA.x, H - 0.1, DNA.z, 0, Math.PI / 2)
    b.cyl(soft, 2.6, 2.8, 0.25, DNA.x, 0, DNA.z, 64, true)
    b.add(new THREE.TorusGeometry(2.7, 0.025, 6, 96), teal, DNA.x, 0.26, DNA.z, 0, Math.PI / 2)
    b.add(new THREE.RingGeometry(3.4, 3.48, 96), teal, DNA.x, 0.005, DNA.z, 0, -Math.PI / 2)
    b.add(new THREE.RingGeometry(4.4, 4.45, 96), P.std('#bfe9e2', 0.3, 0.1), DNA.x, 0.005, DNA.z, 0, -Math.PI / 2)
    // glass laboratories
    const glass = P.glass('#c9f2ec', 0.16)
    for (const s of [-1, 1])
      for (const [z0, z1] of [
        [-3.8, -8.4],
        [-17, -24],
      ]) {
        const x = s * 5.4
        const len = Math.abs(z1 - z0)
        b.add(new THREE.PlaneGeometry(len, 2.5), glass, x, 1.25, (z0 + z1) / 2, Math.PI / 2)
        b.block(soft, 0.1, 0.06, len, x, 2.5, (z0 + z1) / 2)
        b.collideBox(x, (z0 + z1) / 2, 0.1, len)
      }
    // genetics benches at the back
    for (const x of [-6, 6]) b.block(soft, 2.6, 0.9, 0.8, x, 0, ZB + 0.8, 0, true)
    b.block(soft, 5.2, 0.1, 1.2, 0, 0, ZF - 0.5)
  }, [P])
}

/** The Medical Evolution kiosk (secondary activity: Then vs Now). */
function EvolutionKiosk({ P, x, z }: { P: Palette; x: number; z: number }) {
  const m = useMemo(() => ({ b: P.std('#eef3f3', 0.3, 0.1), s: P.glow('#5fe0c8', 0.8) }), [P])
  return (
    <group position={[x, 0, z]} rotation-y={-Math.PI / 2} {...clickable('secondary')}>
      <mesh material={m.b} position-y={0.55}>
        <boxGeometry args={[1.2, 1.1, 0.5]} />
      </mesh>
      <mesh material={m.s} position={[0, 1.4, 0.05]} rotation-x={-0.25}>
        <planeGeometry args={[1.0, 0.6]} />
      </mesh>
    </group>
  )
}

export default function Frontier() {
  const P = usePalette()
  const { t, lang } = useTS()
  const centre = useCentre(P)
  const zones = ZONES[lang]
  const evo = lang === 'fr' ? 'Évolution de la médecine' : lang === 'ar' ? 'تطوّر الطب' : 'Medical evolution'
  useThemeLayout('frontier', () => ({
    walk: { minX: XL, maxX: XR, minZ: ZB, maxZ: ZF },
    boxes: [...centre.boxes, { x: 11, z: -7, hx: 1.1, hz: 1.4, rot: 0 }, { x: 11, z: -15, hx: 0.45, hz: 0.5, rot: 0 }, { x: 6.5, z: -4.5, hx: 0.3, hz: 0.65, rot: 0 }],
    circles: [...centre.circles, { x: BODY.x, z: BODY.z, r: 0.9 }, { x: -11.5, z: -6, r: 0.45 }, { x: -11.5, z: -10, r: 0.45 }, { x: -11.5, z: -14, r: 0.45 }, { x: -2.5, z: ZB + 2.6, r: 0.45 }, { x: 2.5, z: ZB + 2.6, r: 0.45 }],
    interactables: [
      { id: 'installation', x: DNA.x, y: 3, z: DNA.z, range: 6.5, facing: 0.6, view: 11 },
      { id: 'experience', x: BODY.x, y: 1.35, z: BODY.z, range: 3.2, facing: 0.5, view: 3.2, viewYaw: Math.PI / 2 },
      { id: 'secondary', x: 6.5, y: 1.2, z: -4.5, range: 3, facing: 0.5, view: 2.4 },
      { id: 'artifact:fr-heart', x: -11.5, y: 1.1, z: -6, range: 2.8, facing: 0.55 },
      { id: 'artifact:fr-brain', x: -11.5, y: 1.1, z: -10, range: 2.8, facing: 0.55 },
      { id: 'artifact:fr-lungs', x: -11.5, y: 1.1, z: -14, range: 2.8, facing: 0.55 },
      { id: 'artifact:fr-mri', x: 11, y: 1.1, z: -7, range: 3.6, facing: 0.5 },
      { id: 'artifact:fr-surgical-robot', x: 11, y: 1.1, z: -15, range: 3.2, facing: 0.5 },
      { id: 'artifact:fr-microscope', x: -2.5, y: 1.1, z: ZB + 2.6, range: 2.8, facing: 0.55 },
      { id: 'artifact:fr-dna', x: 2.5, y: 1.1, z: ZB + 2.6, range: 2.8, facing: 0.55 },
      { id: 'hub', x: 0, y: 1.6, z: ZF - 0.4, range: 3.4, facing: 0.5 },
    ],
  }))
  usePortalWalkIn([{ id: 'hub', x: 0, z: ZF - 0.2, r: 0.75 }])
  return (
    <group>
      <primitive object={centre.group} />
      <CodeOfLife P={P} />
      <Sign key={`dna-${lang}`} P={P} lines={[t.worlds.frontier.installation.title]} w={3.2} h={0.32} pos={[0, 0.01, DNA.z + 3.95]} rx={-Math.PI / 2} opts={{ fg: '#178f80', font: FONT.display }} />
      <Sign key={`z0-${lang}`} P={P} lines={[zones[0]]} w={4} h={0.4} pos={[XL + 0.2, 4.4, -12]} ry={Math.PI / 2} opts={{ fg: '#178f80', font: FONT.display }} />
      <Sign key={`z1-${lang}`} P={P} lines={[zones[1]]} w={4.4} h={0.4} pos={[XR - 0.2, 4.4, -11]} ry={-Math.PI / 2} opts={{ fg: '#178f80', font: FONT.display }} />
      <Sign key={`z2-${lang}`} P={P} lines={[zones[2]]} w={4.6} h={0.4} pos={[0, 4.4, ZB + 0.2]} opts={{ fg: '#178f80', font: FONT.display }} />
      <Sign key={`act-${lang}`} P={P} lines={[t.worlds.frontier.activity.title]} w={2.6} h={0.3} pos={[BODY.x - 1.0, 2.75, BODY.z]} ry={Math.PI / 2} opts={{ fg: '#178f80' }} />
      <Sign key={`evo-${lang}`} P={P} lines={[evo]} w={2.2} h={0.26} pos={[6.75, 2.05, -4.5]} ry={-Math.PI / 2} opts={{ fg: '#178f80' }} />
      {/* anatomy hall */}
      <Station id="fr-heart" model="heart" P={P} x={-11.5} z={-6} ry={Math.PI / 2} color={C} />
      <Station id="fr-brain" model="brain" P={P} x={-11.5} z={-10} ry={Math.PI / 2} color={C} />
      <Station id="fr-lungs" model="lungs" P={P} x={-11.5} z={-14} ry={Math.PI / 2} color={C} />
      <AnatomyModel P={P} />
      {/* medical technology */}
      <Station id="fr-mri" model="mriScanner" P={P} x={11.2} z={-7} ry={-Math.PI / 2} plinth="none" color={C} />
      <Station id="fr-surgical-robot" model="surgicalRobot" P={P} x={11} z={-15} ry={-Math.PI / 2} plinth="none" color={C} />
      <EvolutionKiosk P={P} x={6.5} z={-4.5} />
      {/* genetics laboratory */}
      <Station id="fr-microscope" model="microscope" P={P} x={-2.5} z={ZB + 2.6} color={C} />
      <Station id="fr-dna" model="dnaModel" P={P} x={2.5} z={ZB + 2.6} color={C} />
      <Portal key={`hub-${lang}`} id="hub" P={P} pos={[0, 0, ZF - 0.15]} ry={Math.PI} color="#e6c07a" label={t.hall} w={2.4} h={3.2} />
      <Dust count={120} box={[XL + 1, XR - 1, 0.3, H - 0.5, ZB + 1, ZF - 1]} color="#dffaf4" size={2} />
      <PlaceReady place="frontier" />
    </group>
  )
}
