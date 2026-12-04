import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { director } from '../../state/director'
import { journeyRuntime as rt } from '../../state/journey'
import type { Palette } from '../../journey/kit/palette'
import { canvasTex, FONT, rand } from '../../journey/kit/textures'
import { clickable, Dust, PlaceReady, Sign, Station, useBuilt, usePalette } from '../../journey/scenes/kit'
import { knnViz } from '../knn'
import { WORLD_COLOR } from '../places'
import { Portal, useDispose, useThemeLayout, usePortalWalkIn, useTS } from './common'

const XL = -17.5
const XR = 17.5
const ZF = 2
const ZB = -28
const H = 6
const MIND = { x: 0, y: 4.1, z: -13 }
const C = WORLD_COLOR.nexus
const ZONES = {
  en: ['AI LABORATORY', 'ROBOTICS WORKSHOP', 'CYBERSECURITY CENTRE'],
  fr: ['LABORATOIRE IA', 'ATELIER DE ROBOTIQUE', 'CENTRE DE CYBERSÉCURITÉ'],
  ar: ['مختبر الذكاء الاصطناعي', 'ورشة الروبوتات', 'مركز الأمن السيبراني'],
}

function gridTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0b1016'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(63,208,255,0.22)'
    ctx.lineWidth = 2
    ctx.strokeRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(63,208,255,0.07)'
    ctx.lineWidth = 1
    for (let i = 1; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo((i * w) / 4, 0)
      ctx.lineTo((i * w) / 4, h)
      ctx.moveTo(0, (i * h) / 4)
      ctx.lineTo(w, (i * h) / 4)
      ctx.stroke()
    }
  })
}

/* --------------------------------------------- the Artificial Mind */
/**
 * A brain of glowing nodes (one instanced mesh), their weighted links (one line
 * set) and signals travelling through them. It brightens while the visitor
 * trains the classifier, and its signals take the colour of each prediction.
 */
function ArtificialMind({ P }: { P: Palette }) {
  const N = 380
  const { nodes, links, edges, pulses, pulseMat, linkMat, nodeMat } = useMemo(() => {
    const r = rand(21)
    const pts: THREE.Vector3[] = []
    while (pts.length < N) {
      const v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1)
      if (v.length() > 1) continue
      // two hemispheres with a fissure, flattened underneath
      const side = Math.sign(v.x) || 1
      v.x = side * (0.12 + Math.abs(v.x) * 0.88)
      v.multiply(new THREE.Vector3(1.55, v.y < 0 ? 0.85 : 1.1, 2.0))
      pts.push(v)
    }
    const nodeMat = P.glow(C, 1.2)
    const nodes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), nodeMat, N)
    const m = new THREE.Matrix4()
    pts.forEach((p, i) => nodes.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
    const edges: [number, number][] = []
    for (let i = 0; i < N; i++) {
      let c = 0
      for (let j = i + 1; j < N && c < 3; j++) if (pts[i].distanceToSquared(pts[j]) < 0.16) (edges.push([i, j]), c++)
    }
    const pos = new Float32Array(edges.length * 6)
    edges.forEach(([a, b], i) => pos.set([pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z], i * 6))
    const lg = new THREE.BufferGeometry()
    lg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const linkMat = P.track(new THREE.LineBasicMaterial({ color: C, transparent: true, opacity: 0.22, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }))
    const links = new THREE.LineSegments(lg, linkMat)
    const pulseMat = P.glow('#ffffff', 2)
    const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), pulseMat, 90)
    return { nodes, links, edges: edges.map(([a, b]) => [pts[a], pts[b]] as const), pulses, pulseMat, linkMat, nodeMat }
  }, [P])
  useDispose(nodes, links, pulses)
  const seeds = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ e: (i * 53) % edges.length, o: (i * 0.137) % 1, s: 0.5 + ((i * 7) % 10) / 10 })), [edges])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), v: new THREE.Vector3(), a: new THREE.Color(C), b: new THREE.Color('#ffb347'), c: new THREE.Color() }), [])
  const group = useRef<THREE.Group>(null)
  useFrame((s, dt) => {
    const d = Math.min(dt, 0.1)
    const motion = director.reduced ? 0.15 : 1
    const t = s.clock.elapsedTime * motion
    rt.brain = Math.max(0, rt.brain - d * 0.25)
    const k = rt.brain
    if (group.current) group.current.rotation.y += d * 0.06 * motion
    seeds.forEach((sd, i) => {
      const run = t * sd.s * (1 + k * 2) + sd.o
      const e = edges[(sd.e + Math.floor(run) * 17) % edges.length]
      tmp.v.lerpVectors(e[0], e[1], run % 1)
      pulses.setMatrixAt(i, tmp.m.makeTranslation(tmp.v.x, tmp.v.y, tmp.v.z))
    })
    pulses.instanceMatrix.needsUpdate = true
    tmp.c.copy(rt.brainClass ? tmp.b : tmp.a)
    pulseMat.color.copy(tmp.c).lerp(new THREE.Color('#ffffff'), 0.4 - k * 0.3).multiplyScalar(1.4 + k * 1.2)
    linkMat.opacity = (0.16 + k * 0.4) * rt.lights
    nodeMat.color.copy(tmp.a).multiplyScalar((0.9 + k * 1.1 + 0.15 * Math.sin(t * 2)) * (0.3 + 0.7 * rt.lights))
  })
  return (
    <group position={[MIND.x, MIND.y, MIND.z]}>
      <group ref={group} {...clickable('installation')}>
        <primitive object={nodes} />
        <primitive object={links} />
        <primitive object={pulses} />
      </group>
    </group>
  )
}

/** The training table: the visitor's examples and tests as holographic points (Train Your AI, in 3D). */
function KnnTable({ P, x, z }: { P: Palette; x: number; z: number }) {
  const MAX = 96
  const { pts, test, lines } = useMemo(() => {
    const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), P.std('#ffffff', 0.4, 0, { emissive: '#ffffff', emissiveIntensity: 0.9 }), MAX)
    pts.count = 0
    pts.frustumCulled = false
    const test = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), P.glow('#ffffff', 1.6))
    test.visible = false
    const lg = new THREE.BufferGeometry()
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 6), 3))
    const lines = new THREE.LineSegments(lg, P.track(new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, toneMapped: false })))
    return { pts, test, lines }
  }, [P])
  useDispose(pts, test, lines)
  const seen = useRef(-1)
  const ca = useMemo(() => new THREE.Color('#3fd0ff'), [])
  const cb = useMemo(() => new THREE.Color('#ffb347'), [])
  const S = 1.5
  const at = (px: number, py: number, h = 0.05) => new THREE.Vector3((px - 0.5) * S, h + py * 0.6, (0.5 - py) * S * 0.6)
  useFrame((s) => {
    if (knnViz.version !== seen.current) {
      seen.current = knnViz.version
      const m = new THREE.Matrix4()
      const list = knnViz.train.slice(0, MAX)
      list.forEach((p, i) => {
        const v = at(p.x, p.y)
        pts.setMatrixAt(i, m.makeTranslation(v.x, v.y, v.z))
        pts.setColorAt(i, p.label ? cb : ca)
      })
      pts.count = list.length
      pts.instanceMatrix.needsUpdate = true
      if (pts.instanceColor) pts.instanceColor.needsUpdate = true
      const tt = knnViz.test
      test.visible = !!tt
      lines.visible = !!tt
      if (tt) {
        const v = at(tt.x, tt.y)
        test.position.copy(v)
        ;(test.material as THREE.MeshBasicMaterial).color.copy(tt.label ? cb : ca).multiplyScalar(1.6)
        const arr = (lines.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array
        arr.fill(0)
        tt.neighbours.slice(0, 9).forEach((i, k) => {
          const p = list[i]
          if (!p) return
          const w = at(p.x, p.y)
          arr.set([v.x, v.y, v.z, w.x, w.y, w.z], k * 6)
        })
        lines.geometry.attributes.position.needsUpdate = true
        lines.geometry.setDrawRange(0, Math.min(9, tt.neighbours.length) * 2)
      }
    }
    test.rotation.y = s.clock.elapsedTime
  })
  const m = useMemo(() => ({ base: P.std('#1a2029', 0.3, 0.7), top: P.holo(C, 0.16), edge: P.glow(C, 1.3), grid: P.holo(C, 0.35, { wireframe: true }) }), [P])
  return (
    <group position={[x, 0, z]} rotation-y={Math.PI / 2} {...clickable('experience')}>
      <mesh material={m.base} position-y={0.45}>
        <cylinderGeometry args={[0.9, 1.0, 0.9, 40]} />
      </mesh>
      <mesh material={m.edge} position-y={0.91} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.92, 0.012, 6, 64]} />
      </mesh>
      <group position-y={0.95}>
        <mesh material={m.grid} position={[0, 0.3, 0]} rotation-x={-0.6}>
          <planeGeometry args={[S, S * 0.75, 6, 4]} />
        </mesh>
        <primitive object={pts} />
        <primitive object={test} />
        <primitive object={lines} />
      </group>
    </group>
  )
}

function useLab(P: Palette) {
  return useBuilt((b) => {
    const g = P.tex(gridTex())
    g.wrapS = g.wrapT = THREE.RepeatWrapping
    g.repeat.set(17, 15)
    const floor = P.std('#ffffff', 0.22, 0.4, { map: g, envMapIntensity: 1.1 })
    const wall = P.std('#1b2129', 0.4, 0.75)
    const panel = P.std('#262e38', 0.35, 0.8)
    const strip = P.glow(C, 1.2)
    const violet = P.glow('#9a7bff', 1.1)
    const ceil = P.std('#0c1015', 0.6, 0.4)
    const W = XR - XL
    const D = ZF - ZB
    const cz = (ZF + ZB) / 2
    b.plane(floor, W, D, 0, 0, cz, 0, -Math.PI / 2)
    b.plane(ceil, W, D, 0, H, cz, 0, Math.PI / 2)
    // walls with vertical titanium panels and light strips
    b.block(wall, W, H, 0.3, 0, 0, ZB - 0.15)
    b.block(wall, W, H, 0.3, 0, 0, ZF + 0.15)
    b.block(wall, 0.3, H, D, XL - 0.15, 0, cz)
    b.block(wall, 0.3, H, D, XR + 0.15, 0, cz)
    for (let i = 0; i < 10; i++) {
      const z = ZB + 1.5 + i * 3
      for (const s of [-1, 1]) {
        b.block(panel, 0.2, H, 1.2, s * (XR - 0.1), 0, z)
        b.block(s < 0 ? strip : violet, 0.02, H - 1, 0.04, s * (XR - 0.21), 0.5, z + 0.7)
      }
    }
    for (let i = 0; i < 6; i++) b.block(strip, 0.04, 0.02, D - 2, -12 + i * 4.8, H - 0.02, cz)
    b.block(strip, W, 0.04, 0.02, 0, 0.05, ZB + 0.01)
    // the Artificial Mind's platform and the beam that feeds it
    b.cyl(panel, 3.1, 3.3, 0.12, MIND.x, 0, MIND.z, 64, true)
    b.add(new THREE.TorusGeometry(3.15, 0.03, 6, 96), strip, MIND.x, 0.13, MIND.z, 0, Math.PI / 2)
    b.add(new THREE.TorusGeometry(3.25, 0.04, 8, 96), P.std('#9aa6b2', 0.3, 0.9), MIND.x, 1.0, MIND.z, 0, Math.PI / 2)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      b.cyl(P.std('#9aa6b2', 0.3, 0.9), 0.025, 0.025, 1.0, MIND.x + Math.cos(a) * 3.25, 0, MIND.z + Math.sin(a) * 3.25, 6)
    }
    // glass partitions between the zones (with openings)
    const glass = P.glass('#9fd8ff', 0.12)
    const frame = P.std('#9aa6b2', 0.3, 0.9)
    for (const s of [-1, 1])
      for (const [z0, z1] of [
        [-4.5, -8.5],
        [-17.5, -21.5],
      ]) {
        const x = s * 5.6
        const len = Math.abs(z1 - z0)
        b.add(new THREE.PlaneGeometry(len, 2.6), glass, x, 1.3, (z0 + z1) / 2, Math.PI / 2)
        b.block(frame, 0.08, 0.08, len, x, 2.6, (z0 + z1) / 2)
        b.block(frame, 0.08, 0.06, len, x, 0, (z0 + z1) / 2)
        b.collideBox(x, (z0 + z1) / 2, 0.1, len)
      }
    // server racks along the cybersecurity wall
    const rack = P.std('#15191f', 0.4, 0.6)
    for (let i = 0; i < 6; i++) b.block(rack, 0.8, 2.2, 0.7, XR - 0.8, 0, -4 - i * 0.75, 0, true)
    // robotics workbench and AI desks
    b.block(P.std('#2a3038', 0.4, 0.6), 3.0, 0.9, 1.0, -11.5, 0, -26.3, 0, true)
    for (let i = 0; i < 3; i++) b.block(P.std('#1d232b', 0.35, 0.5), 1.6, 0.75, 0.8, XL + 1.2, 0, -14 - i * 2, Math.PI / 2, true)
    // the return portal's alcove
    b.block(panel, 5.2, 0.1, 1.2, 0, 0, ZF - 0.5)
  }, [P])
}

/** The Digital Trust terminal (secondary activity). */
function TrustTerminal({ P, x, z }: { P: Palette; x: number; z: number }) {
  const m = useMemo(() => ({ body: P.std('#1a2029', 0.35, 0.6), scr: P.glow('#7cffb2', 0.8), ring: P.glow(C, 1.3) }), [P])
  return (
    <group position={[x, 0, z]} rotation-y={-Math.PI / 2} {...clickable('experience2')}>
      <mesh material={m.body} position-y={0.55}>
        <boxGeometry args={[1.2, 1.1, 0.5]} />
      </mesh>
      <mesh material={m.scr} position={[0, 1.4, 0.05]} rotation-x={-0.25}>
        <planeGeometry args={[1.0, 0.6]} />
      </mesh>
      <mesh material={m.ring} position={[0, 1.12, 0.26]}>
        <boxGeometry args={[1.1, 0.02, 0.02]} />
      </mesh>
    </group>
  )
}

export default function Nexus() {
  const P = usePalette()
  const { t, lang } = useTS()
  const lab = useLab(P)
  const zones = ZONES[lang]
  useThemeLayout('nexus', () => ({
    walk: { minX: XL, maxX: XR, minZ: ZB, maxZ: ZF },
    boxes: [...lab.boxes, { x: -12, z: -22, hx: 0.6, hz: 0.6, rot: 0 }, { x: 13, z: -8, hx: 0.5, hz: 0.6, rot: 0 }, { x: 9, z: -15, hx: 0.3, hz: 0.3, rot: 0 }, { x: 8, z: -23.5, hx: 0.4, hz: 0.7, rot: 0 }],
    circles: [...lab.circles, { x: -8, z: -17, r: 1.05 }, { x: -12, z: -11.5, r: 0.5 }, { x: 13, z: -20, r: 0.5 }, { x: -6.5, z: -24.5, r: 0.45 }],
    interactables: [
      { id: 'installation', x: MIND.x, y: 2.2, z: MIND.z, range: 6.8, facing: 0.6, view: 9 },
      { id: 'experience', x: -8, y: 1.2, z: -17, range: 3.2, facing: 0.5, view: 3.4 },
      { id: 'experience2', x: 8, y: 1.3, z: -23.5, range: 3, facing: 0.5, view: 2.4 },
      { id: 'artifact:nx-workstation', x: -13.2, y: 1.1, z: -7, range: 3, facing: 0.5 },
      { id: 'artifact:nx-gpu', x: -12, y: 1.1, z: -11.5, range: 2.8, facing: 0.55 },
      { id: 'artifact:nx-robot-arm', x: -12, y: 1.1, z: -22, range: 3.2, facing: 0.5 },
      { id: 'artifact:nx-vision', x: -6.5, y: 1.1, z: -24.5, range: 2.8, facing: 0.55 },
      { id: 'artifact:nx-server', x: 13, y: 1.1, z: -8, range: 3, facing: 0.5 },
      { id: 'artifact:nx-biometric', x: 9, y: 1.1, z: -15, range: 2.8, facing: 0.55 },
      { id: 'artifact:nx-firewall', x: 13, y: 1.1, z: -20, range: 2.8, facing: 0.55 },
      { id: 'hub', x: 0, y: 1.6, z: ZF - 0.4, range: 3.4, facing: 0.5 },
    ],
  }))
  usePortalWalkIn([{ id: 'hub', x: 0, z: ZF - 0.2, r: 0.75 }])
  const beam = useMemo(() => P.holo(C, 0.12), [P])
  useFrame((s) => {
    beam.opacity = (0.08 + 0.05 * Math.sin(s.clock.elapsedTime * 1.3) + rt.brain * 0.15) * rt.lights
  })

  return (
    <group>
      <primitive object={lab.group} />
      <mesh material={beam} position={[MIND.x, 2, MIND.z]}>
        <cylinderGeometry args={[0.5, 1.4, 4, 32, 1, true]} />
      </mesh>
      <ArtificialMind P={P} />
      <Sign key={`mind-${lang}`} P={P} lines={[t.worlds.nexus.installation.title]} w={3.2} h={0.32} pos={[0, 0.16, MIND.z + 3.5]} rx={-Math.PI / 2} opts={{ fg: C, glow: true, font: FONT.display }} />
      {/* zone signs */}
      <Sign key={`z0-${lang}`} P={P} lines={[zones[0]]} w={4.2} h={0.4} pos={[-11, 4.6, -4.2]} opts={{ fg: C, glow: true, font: FONT.display }} />
      <Sign key={`z1-${lang}`} P={P} lines={[zones[1]]} w={4.6} h={0.4} pos={[-10, 4.6, ZB + 0.2]} opts={{ fg: C, glow: true, font: FONT.display }} />
      <Sign key={`z2-${lang}`} P={P} lines={[zones[2]]} w={4.8} h={0.4} pos={[XR - 0.2, 4.6, -14]} ry={-Math.PI / 2} opts={{ fg: '#b9a6ff', glow: true, font: FONT.display }} />
      <Sign key={`act-${lang}`} P={P} lines={[t.worlds.nexus.activity.title]} w={2.6} h={0.3} pos={[-8, 2.55, -17]} ry={Math.PI / 2} opts={{ fg: C, glow: true }} />
      <Sign key={`trust-${lang}`} P={P} lines={[t.hud.second]} w={2.2} h={0.28} pos={[8.6, 2.2, -23.5]} ry={-Math.PI / 2} opts={{ fg: '#7cffb2', glow: true }} />
      {/* AI laboratory */}
      <Station id="nx-workstation" model="aiWorkstation" P={P} x={-14} z={-7} ry={Math.PI / 2} plinth="none" color={C} />
      <Station id="nx-gpu" model="gpuChip" P={P} x={-12} z={-11.5} ry={Math.PI / 2} color={C} />
      <KnnTable P={P} x={-8} z={-17} />
      {/* robotics workshop */}
      <Station id="nx-robot-arm" model="robotArm" P={P} x={-12} z={-22} ry={Math.PI / 3} plinth="none" scale={1.4} color={C} />
      <Station id="nx-vision" model="visionCamera" P={P} x={-6.5} z={-24.5} color={C} />
      {/* cybersecurity centre */}
      <Station id="nx-server" model="serverRack" P={P} x={13} z={-8} ry={-Math.PI / 2} plinth="none" color="#9a7bff" />
      <Station id="nx-biometric" model="biometric" P={P} x={9} z={-15} ry={-Math.PI / 2} plinth="none" color="#9a7bff" />
      <Station id="nx-firewall" model="firewall" P={P} x={13} z={-20} color="#9a7bff" />
      <TrustTerminal P={P} x={8} z={-23.5} />
      {/* back to the Hall of Knowledge */}
      <Portal key={`hub-${lang}`} id="hub" P={P} pos={[0, 0, ZF - 0.15]} ry={Math.PI} color="#e6c07a" label={t.hall} w={2.4} h={3.2} />
      <Dust count={160} box={[XL + 1, XR - 1, 0.3, H - 0.5, ZB + 1, ZF - 1]} color="#9fe8ff" size={2} />
      <PlaceReady place="nexus" />
    </group>
  )
}
