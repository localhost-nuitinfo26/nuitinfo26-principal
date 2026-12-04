import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { director } from '../../state/director'
import { journeyRuntime as rt } from '../../state/journey'
import type { Palette } from '../../journey/kit/palette'
import { canvasTex, FONT, rand } from '../../journey/kit/textures'
import { buildModel } from '../../journey/models'
import { clickable, Dust, PlaceReady, Sign, Station, useBuilt, usePalette } from '../../journey/scenes/kit'
import { WORLD_COLOR } from '../places'
import { cloudTex, earthTex, Portal, useDispose, useThemeLayout, usePortalWalkIn, useTS } from './common'

const CX = 0
const CZ = -22
const R = 24
const EARTH = { x: CX, y: 3.6, z: CZ, r: 2.2 }
const C = WORLD_COLOR.planet
const ZONES = {
  en: ['FOREST', 'SAHARA & SAHEL', 'ENERGY & WATER'],
  fr: ['FORÊT', 'SAHARA & SAHEL', 'ÉNERGIE & EAU'],
  ar: ['الغابة', 'الصحراء والساحل', 'الطاقة والمياه'],
}
const inDome = (x: number, z: number, m = 1.5) => Math.hypot(x - CX, z - CZ) < R - m

/** The ground: forest on the left, Saharan sand on the right, a paved energy garden at the back, a stone path. */
function groundTex() {
  return canvasTex(1024, 1024, (ctx, w, h) => {
    const r = rand(11)
    const X = (x: number) => ((x / R + 1) / 2) * w
    const Z = (z: number) => (((z - CZ) / R + 1) / 2) * h
    ctx.fillStyle = '#d9b77a'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#4f8a3a'
    ctx.fillRect(0, 0, X(-3), h)
    const g = ctx.createLinearGradient(X(-6), 0, X(3), 0)
    g.addColorStop(0, '#4f8a3a')
    g.addColorStop(1, 'rgba(217,183,122,0)')
    ctx.fillStyle = g
    ctx.fillRect(X(-6), 0, X(3) - X(-6), h)
    for (let i = 0; i < 2600; i++) {
      const x = r() * w
      const y = r() * h
      ctx.fillStyle = x < X(-3) ? `rgba(${30 + r() * 40},${90 + r() * 60},${30 + r() * 30},0.5)` : `rgba(${200 + r() * 40},${160 + r() * 40},${100 + r() * 30},0.35)`
      ctx.fillRect(x, y, 3, 3)
    }
    // energy garden paving (back)
    ctx.fillStyle = '#c9cdc6'
    ctx.fillRect(0, 0, w, Z(CZ - 13))
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, Z(CZ - 13))
      ctx.stroke()
    }
    // stone paths: the central axis and a ring around the Earth
    ctx.fillStyle = '#e8e2d4'
    ctx.fillRect(X(-1.3), Z(CZ + 4), X(1.3) - X(-1.3), h - Z(CZ + 4))
    ctx.lineWidth = (2.6 / (2 * R)) * w
    ctx.strokeStyle = '#e8e2d4'
    ctx.beginPath()
    ctx.arc(X(0), Z(CZ), (5 / (2 * R)) * w, 0, Math.PI * 2)
    ctx.stroke()
  })
}

/** A stream through the forest (a flat ribbon). */
function streamGeo() {
  const pts = [new THREE.Vector3(-21, 0, -30), new THREE.Vector3(-15, 0, -24), new THREE.Vector3(-11, 0, -16), new THREE.Vector3(-13, 0, -9), new THREE.Vector3(-9, 0, -4)]
  const curve = new THREE.CatmullRomCurve3(pts)
  const n = 80
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n)
    const t = curve.getTangentAt(i / n)
    const nx = -t.z
    const nz = t.x
    const w = 0.7 + 0.25 * Math.sin(i * 0.4)
    pos.push(p.x + nx * w, 0.03, p.z + nz * w, p.x - nx * w, 0.03, p.z - nz * w)
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return { geo: g, curve }
}

/* ------------------------------------------------- the living Earth */
function LivingEarth({ P }: { P: Palette }) {
  const m = useMemo(
    () => ({
      earth: P.std('#ffffff', 0.65, 0, { map: P.tex(earthTex({ w: 1024 })) }),
      cloud: P.track(new THREE.MeshStandardMaterial({ map: P.tex(cloudTex(8)), transparent: true, opacity: 0.55, depthWrite: false, roughness: 1 })),
      atmo: P.holo('#8fd0ff', 0.07, { side: THREE.BackSide }),
      cycle: P.holo('#7fd4ff', 0.55),
      drop: P.glow('#9fe0ff', 1.4),
      base: P.std('#e8e2d4', 0.5, 0.1),
      arcs: [P.glow('#ffd27a', 1), P.glow('#4fb8ff', 1), P.glow('#5fd068', 1), P.glow('#e0a050', 1)],
      leaf: P.std('#4f9a3a', 0.6, 0),
    }),
    [P],
  )
  const drops = useMemo(() => new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), m.drop, 24), [m])
  const plants = useMemo(() => {
    const r = rand(4)
    const geo = new THREE.SphereGeometry(0.35, 10, 8)
    geo.scale(1, 0.75, 1)
    const inst = new THREE.InstancedMesh(geo, m.leaf, 46)
    const o = new THREE.Object3D()
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + r() * 0.2
      const rr = 2.6 + r() * 0.6
      o.position.set(Math.cos(a) * rr, 0.7 + r() * 0.3, Math.sin(a) * rr)
      o.scale.setScalar(0.6 + r() * 0.9)
      o.updateMatrix()
      inst.setMatrixAt(i, o.matrix)
    }
    return inst
  }, [m])
  useDispose(drops, plants)
  const spin = useRef<THREE.Group>(null)
  const clouds = useRef<THREE.Mesh>(null)
  const cycle = useRef<THREE.Group>(null)
  const tmp = useMemo(() => new THREE.Matrix4(), [])
  useFrame((s, dt) => {
    const d = Math.min(dt, 0.1) * (director.reduced ? 0.15 : 1)
    if (spin.current) spin.current.rotation.y += d * 0.12
    if (clouds.current) clouds.current.rotation.y += d * 0.05
    if (cycle.current) cycle.current.rotation.y -= d * 0.3
    const b = rt.balance
    const vals = [b.energy, b.water, b.biodiversity, b.agriculture]
    m.arcs.forEach((mat, i) => {
      const base = ['#ffd27a', '#4fb8ff', '#5fd068', '#e0a050'][i]
      mat.color.set(base).multiplyScalar(0.25 + vals[i] * 1.6)
    })
    const t = s.clock.elapsedTime * (director.reduced ? 0.1 : 1)
    for (let i = 0; i < 24; i++) {
      // evaporation rises on one side, rain falls on the other
      const a = (i / 24) * Math.PI * 2
      const k = (t * 0.15 + i / 24) % 1
      const y = Math.sin(k * Math.PI * 2) * 2.6
      const rr = EARTH.r + 0.9 + 0.3 * Math.cos(k * Math.PI * 2)
      drops.setMatrixAt(i, tmp.makeTranslation(Math.cos(a) * rr, y, Math.sin(a) * rr))
    }
    drops.instanceMatrix.needsUpdate = true
  })
  return (
    <group position={[EARTH.x, 0, EARTH.z]}>
      <mesh material={m.base} position-y={0.4}>
        <cylinderGeometry args={[2.2, 2.6, 0.8, 48]} />
      </mesh>
      {m.arcs.map((mat, i) => (
        <mesh key={i} material={mat} position-y={0.82} rotation-x={-Math.PI / 2} rotation-z={(i / 4) * Math.PI * 2}>
          <ringGeometry args={[1.85, 2.15, 32, 1, 0.1, Math.PI / 2 - 0.2]} />
        </mesh>
      ))}
      <primitive object={plants} />
      <group position-y={EARTH.y} {...clickable('installation')}>
        <group ref={spin} rotation-z={0.41}>
          <mesh material={m.earth}>
            <sphereGeometry args={[EARTH.r, 64, 40]} />
          </mesh>
        </group>
        <mesh ref={clouds} material={m.cloud} scale={1.025}>
          <sphereGeometry args={[EARTH.r, 48, 32]} />
        </mesh>
        <mesh material={m.atmo} scale={1.12}>
          <sphereGeometry args={[EARTH.r, 40, 24]} />
        </mesh>
        <group ref={cycle}>
          <mesh material={m.cycle} rotation-x={Math.PI / 2.3}>
            <torusGeometry args={[EARTH.r + 0.9, 0.015, 4, 96]} />
          </mesh>
          <mesh material={m.cycle} rotation-x={Math.PI / 1.8} rotation-y={0.8}>
            <torusGeometry args={[EARTH.r + 1.2, 0.012, 4, 96]} />
          </mesh>
          <primitive object={drops} />
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------ the biodome's living zones */
/** Trees, Sahel greening, solar field, turbines, reservoir and a fossil plant: they follow the four levers. */
function Ecosystem({ P }: { P: Palette }) {
  const data = useMemo(() => {
    const r = rand(31)
    // forest
    const trees: { x: number; z: number; s: number }[] = []
    while (trees.length < 90) {
      const x = -22 + r() * 18
      const z = -42 + r() * 38
      if (!inDome(x, z, 2) || Math.abs(x) < 2.5 || Math.hypot(x - CX, z - CZ) < 6) continue
      if (Math.hypot(x + 2.6, z + 3) < 3 || (x > -13.5 && x < -9.5 && z > -16 && z < -5)) continue
      trees.push({ x, z, s: 0.7 + r() * 0.8 })
    }
    trees.sort(() => r() - 0.5)
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 6), P.std('#6b4a2e', 0.9, 0), trees.length)
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), P.std('#3f8a34', 0.8, 0, { flatShading: true }), trees.length)
    const o = new THREE.Object3D()
    trees.forEach((t, i) => {
      o.position.set(t.x, 1.1 * t.s, t.z)
      o.scale.set(t.s, 2.2 * t.s, t.s)
      o.rotation.set(0, 0, 0)
      o.updateMatrix()
      trunk.setMatrixAt(i, o.matrix)
      o.position.set(t.x, 2.9 * t.s, t.z)
      o.scale.set(1.2 * t.s, 1.5 * t.s, 1.2 * t.s)
      o.rotation.set(0, r() * 3, 0)
      o.updateMatrix()
      crown.setMatrixAt(i, o.matrix)
      crown.setColorAt(i, new THREE.Color().setHSL(0.27 + r() * 0.08, 0.5, 0.3 + r() * 0.12))
    })
    // Sahel greening: rows of shrubs (a Great Green Wall)
    const shrubPos: [number, number][] = []
    for (let row = 0; row < 5; row++) for (let i = 0; i < 12; i++) {
      const x = 5 + i * 1.4 + (row % 2) * 0.7
      const z = -30 + row * 2.6
      if (inDome(x, z, 2.5) && Math.hypot(x - 9, z + 12) > 2 && Math.hypot(x - 15, z + 12) > 2.5) shrubPos.push([x, z])
    }
    const shrub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 8, 6), P.std('#6aa84a', 0.8, 0), shrubPos.length)
    shrubPos.forEach(([x, z], i) => {
      o.position.set(x, 0.35, z)
      o.scale.set(1, 0.8, 1)
      o.rotation.set(0, 0, 0)
      o.updateMatrix()
      shrub.setMatrixAt(i, o.matrix)
    })
    // solar field
    const solarPos: [number, number][] = []
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) solarPos.push([-15 + i * 1.6, -38.5 + row * 1.8])
    const solar = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.05, 0.9), P.std('#1a3a6e', 0.25, 0.6, { emissive: '#0a1a38', emissiveIntensity: 0.5 }), solarPos.length)
    solarPos.forEach(([x, z], i) => {
      o.position.set(x, 0.8, z)
      o.rotation.set(-0.5, 0, 0)
      o.scale.set(1, 1, 1)
      o.updateMatrix()
      solar.setMatrixAt(i, o.matrix)
    })
    // smoke of the fossil plant
    const smoke = new THREE.InstancedMesh(new THREE.SphereGeometry(0.6, 8, 6), P.track(new THREE.MeshStandardMaterial({ color: '#7a7570', transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 })), 12)
    const stream = streamGeo()
    return { trunk, crown, shrub, solar, smoke, stream, trees: trees.length, shrubs: shrubPos.length, panels: solarPos.length }
  }, [P])
  useDispose(data.trunk, data.crown, data.shrub, data.solar, data.smoke, data.stream.geo)
  const turbines = useMemo(
    () =>
      [
        [3, -41],
        [9, -39],
        [15, -35.5],
      ].map(([x, z]) => {
        const g = buildModel('windTurbine', P)
        g.scale.setScalar(5.5)
        g.position.set(x, 0, z)
        g.rotation.y = 0.3
        const rotor = g.getObjectByName('rotor')!
        rotor.userData.spin = undefined
        return { g, rotor }
      }),
    [P],
  )
  useDispose(...turbines.map((t) => t.g))
  const water = useMemo(() => ({ stream: P.std('#3a8fd8', 0.08, 0.2, { emissive: '#0d3a6a', emissiveIntensity: 0.4, transparent: true, opacity: 0.85 }), res: P.std('#3a8fd8', 0.05, 0.3, { transparent: true, opacity: 0.85 }), tank: P.glass('#cfe6f2', 0.25), drip: P.glow('#7fd4ff', 1), plant: P.std('#8a8680', 0.7, 0.2), stack: P.std('#6a6560', 0.8, 0.1) }), [P])
  const resWater = useRef<THREE.Mesh>(null)
  const drips = useRef<THREE.Group>(null)
  useFrame((s, dt) => {
    const b = rt.balance
    const d = Math.min(dt, 0.1) * (director.reduced ? 0.2 : 1)
    data.crown.count = data.trunk.count = Math.round(data.trees * (0.3 + 0.7 * b.biodiversity))
    data.shrub.count = Math.round(data.shrubs * (0.1 + 0.9 * b.agriculture))
    data.solar.count = Math.round(data.panels * b.energy)
    for (const t of turbines) t.rotor.rotation.z += d * (0.2 + 2.6 * b.energy)
    // fossil smoke fades as renewables grow
    const smokeK = 1 - b.energy
    data.smoke.count = Math.round(12 * smokeK)
    const tt = s.clock.elapsedTime * (director.reduced ? 0.1 : 1)
    const m = new THREE.Matrix4()
    for (let i = 0; i < 12; i++) {
      const k = (tt * 0.12 + i / 12) % 1
      const sc = 0.4 + k * 1.8
      m.makeScale(sc, sc, sc).setPosition(-18 + k * 2, 6.2 + k * 6, -32 - k * 1.5)
      data.smoke.setMatrixAt(i, m)
    }
    data.smoke.instanceMatrix.needsUpdate = true
    ;(data.smoke.material as THREE.MeshStandardMaterial).opacity = 0.15 + 0.4 * smokeK
    // water: the reservoir level and the stream follow conservation
    if (resWater.current) resWater.current.position.y = 0.15 + 1.6 * (0.2 + 0.8 * b.water)
    water.stream.emissiveIntensity = 0.2 + 0.8 * b.water
    water.stream.opacity = 0.45 + 0.5 * b.water
    water.drip.color.set('#7fd4ff').multiplyScalar(0.2 + 1.4 * b.water * b.agriculture)
    if (drips.current) drips.current.visible = b.agriculture > 0.15
  })
  return (
    <group>
      <primitive object={data.trunk} />
      <primitive object={data.crown} />
      <primitive object={data.shrub} />
      <primitive object={data.solar} />
      <primitive object={data.smoke} />
      <mesh geometry={data.stream.geo} material={water.stream} />
      {turbines.map((t, i) => (
        <primitive key={i} object={t.g} />
      ))}
      {/* reservoir and its water level */}
      <group position={[17.5, 0, -25]}>
        <mesh material={water.tank} position-y={1.1}>
          <cylinderGeometry args={[2.3, 2.3, 2.2, 32, 1, true]} />
        </mesh>
        <mesh ref={resWater} material={water.res} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[2.25, 32]} />
        </mesh>
      </group>
      {/* drip lines across the greening rows */}
      <group ref={drips}>
        {[0, 1, 2, 3, 4].map((row) => (
          <mesh key={row} material={water.drip} position={[12.5, 0.06, -30 + row * 2.6 + 0.6]}>
            <boxGeometry args={[16, 0.04, 0.05]} />
          </mesh>
        ))}
      </group>
      {/* a small fossil power plant, fading in relevance */}
      <group position={[-18, 0, -32]}>
        <mesh material={water.plant} position={[1.5, 1.2, 0]}>
          <boxGeometry args={[3, 2.4, 2.2]} />
        </mesh>
        <mesh material={water.stack} position-y={3.1}>
          <cylinderGeometry args={[0.35, 0.5, 6.2, 16]} />
        </mesh>
      </group>
    </group>
  )
}

function useDome(P: Palette) {
  return useBuilt((b) => {
    b.add(new THREE.CircleGeometry(R + 0.4, 96), P.std('#ffffff', 0.85, 0, { map: P.tex(groundTex()) }), CX, 0, CZ, 0, -Math.PI / 2)
    const glass = P.glass('#e9f6ff', 0.1)
    b.add(new THREE.SphereGeometry(R + 0.3, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), glass, CX, 0, CZ)
    const rib = P.std('#f1f4f2', 0.35, 0.3)
    for (let i = 0; i < 12; i++) b.add(new THREE.TorusGeometry(R + 0.25, 0.06, 4, 96, Math.PI), rib, CX, 0, CZ, (i / 12) * Math.PI)
    for (const k of [0.3, 0.6, 0.85]) {
      const a = (k * Math.PI) / 2
      b.add(new THREE.TorusGeometry((R + 0.25) * Math.cos(a), 0.06, 4, 128), rib, CX, (R + 0.25) * Math.sin(a), CZ, 0, Math.PI / 2)
    }
    b.add(new THREE.TorusGeometry(R + 0.2, 0.2, 8, 128), P.std('#d4b477', 0.3, 0.9), CX, 0.1, CZ, 0, Math.PI / 2)
    // dunes
    const sand = P.std('#e0b878', 0.95, 0)
    const r = rand(8)
    for (let i = 0; i < 9; i++) {
      const x = 6 + r() * 14
      const z = -18 + r() * 16
      if (!inDome(x, z, 3) || Math.hypot(x - 9, z + 12) < 2.5 || Math.hypot(x - 15, z + 12) < 3) continue
      b.ball(sand, 1.6 + r() * 1.4, x, -0.6, z, 16, 1.6, 0.45, 1)
    }
    // palms in the Sahara
    for (const [x, z] of [
      [19, -10],
      [5.5, -7],
    ]) {
      b.cyl(P.std('#8a6a44', 0.9, 0), 0.12, 0.18, 4, x, 0, z, 8, true)
      for (let k = 0; k < 6; k++) b.add(new THREE.ConeGeometry(0.25, 2.2, 4), P.std('#5a9a3a', 0.7, 0), x + Math.cos(k) * 0.9, 4, z + Math.sin(k) * 0.9, k, 1.3)
    }
    b.collideCircle(EARTH.x, EARTH.z, 2.75)
    b.collideCircle(17.5, -25, 2.4)
    b.collideBox(-16.5, -32, 3.2, 2.4)
    for (const [x, z] of [
      [3, -41],
      [9, -39],
      [15, -35.5],
    ])
      b.collideCircle(x, z, 0.5)
    b.block(P.std('#e8e2d4', 0.6, 0), 5, 0.1, 1.2, 0, 0, 1.4)
  }, [P])
}

/** The Balance the Planet console. */
function BalanceConsole({ P, x, z }: { P: Palette; x: number; z: number }) {
  const m = useMemo(() => ({ b: P.std('#f1f4f2', 0.3, 0.1), s: P.glow('#7fdc6a', 0.9), r: P.glow(C, 1.2) }), [P])
  return (
    <group position={[x, 0, z]} {...clickable('experience')}>
      <mesh material={m.b} position-y={0.5}>
        <cylinderGeometry args={[0.6, 0.7, 1, 32]} />
      </mesh>
      <mesh material={m.s} position-y={1.02} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.55, 32]} />
      </mesh>
      <mesh material={m.r} position-y={1.04} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.6, 0.015, 6, 48]} />
      </mesh>
    </group>
  )
}

export default function Planet() {
  const P = usePalette()
  const { t, lang } = useTS()
  const dome = useDome(P)
  const zones = ZONES[lang]
  const S = {
    solar: { x: -6, z: -33.5 },
    wind: { x: 0, z: -35.5 },
    battery: { x: 6, z: -33.5 },
    water: { x: 14.5, z: -20 },
    drip: { x: 9, z: -12 },
    green: { x: 15, z: -12 },
    console: { x: 0, z: -15.6 },
  }
  useThemeLayout(
    'planet',
    () => ({
      walk: { minX: CX - R, maxX: CX + R, minZ: CZ - R, maxZ: CZ + R },
      boxes: [...dome.boxes, { x: S.green.x, z: S.green.z, hx: 1.1, hz: 0.8, rot: 0 }],
      circles: [...dome.circles, ...[S.solar, S.wind, S.battery, S.water, S.drip].map((p) => ({ x: p.x, z: p.z, r: 0.5 })), { x: S.console.x, z: S.console.z, r: 0.75 }],
      interactables: [
        { id: 'installation', x: EARTH.x, y: EARTH.y, z: EARTH.z, range: 7.5, facing: 0.6, view: 9 },
        { id: 'experience', x: S.console.x, y: 2.8, z: S.console.z, range: 3.2, facing: 0.5, view: 10, viewYaw: 0 },
        { id: 'artifact:pl-solar', x: S.solar.x, y: 1.1, z: S.solar.z, range: 2.8, facing: 0.55 },
        { id: 'artifact:pl-wind', x: S.wind.x, y: 1.1, z: S.wind.z, range: 2.8, facing: 0.55 },
        { id: 'artifact:pl-battery', x: S.battery.x, y: 1.1, z: S.battery.z, range: 2.8, facing: 0.55 },
        { id: 'artifact:pl-water', x: S.water.x, y: 1.1, z: S.water.z, range: 2.8, facing: 0.55 },
        { id: 'artifact:pl-drip', x: S.drip.x, y: 1.1, z: S.drip.z, range: 2.8, facing: 0.55 },
        { id: 'artifact:pl-greenhouse', x: S.green.x, y: 0.8, z: S.green.z, range: 3.2, facing: 0.5 },
        { id: 'hub', x: 0, y: 1.6, z: 1.1, range: 3.4, facing: 0.5 },
      ],
    }),
    { round: { x: CX, z: CZ, r: R - 0.5 } },
  )
  usePortalWalkIn([{ id: 'hub', x: 0, z: 1.45, r: 0.8 }])
  return (
    <group>
      <primitive object={dome.group} />
      <Ecosystem P={P} />
      <LivingEarth P={P} />
      <BalanceConsole P={P} x={S.console.x} z={S.console.z} />
      <Sign key={`act-${lang}`} P={P} lines={[t.worlds.planet.activity.title]} w={2.6} h={0.3} pos={[S.console.x, 1.75, S.console.z]} opts={{ fg: '#2f7a2a', font: FONT.display }} />
      <Sign key={`ill-${lang}`} P={P} lines={[t.balance.illustrative]} w={6.4} h={0.22} pos={[0, 0.02, -12.6]} rx={-Math.PI / 2} opts={{ fg: '#3a5a2a' }} />
      <Sign key={`z0-${lang}`} P={P} lines={[zones[0]]} w={3} h={0.4} pos={[-8, 0.02, -6]} rx={-Math.PI / 2} opts={{ fg: '#f4f1e6', font: FONT.display }} />
      <Sign key={`z1-${lang}`} P={P} lines={[zones[1]]} w={3.6} h={0.4} pos={[7.5, 0.02, -6]} rx={-Math.PI / 2} opts={{ fg: '#6a4a1a', font: FONT.display }} />
      <Sign key={`z2-${lang}`} P={P} lines={[zones[2]]} w={3.6} h={0.4} pos={[0, 0.02, -31]} rx={-Math.PI / 2} opts={{ fg: '#3a4a3a', font: FONT.display }} />
      <Station id="pl-solar" model="solarPanel" P={P} x={S.solar.x} z={S.solar.z} color={C} />
      <Station id="pl-wind" model="windTurbine" P={P} x={S.wind.x} z={S.wind.z} color={C} />
      <Station id="pl-battery" model="batteryStorage" P={P} x={S.battery.x} z={S.battery.z} color={C} />
      <Station id="pl-water" model="waterFilter" P={P} x={S.water.x} z={S.water.z} ry={-Math.PI / 2} color={C} />
      <Station id="pl-drip" model="dripIrrigation" P={P} x={S.drip.x} z={S.drip.z} ry={-0.4} color={C} />
      <Station id="pl-greenhouse" model="saharaGreenhouse" P={P} x={S.green.x} z={S.green.z} ry={-Math.PI / 2} plinth="none" scale={1.8} color="#7fe9ff" />
      <Portal key={`hub-${lang}`} id="hub" P={P} pos={[0, 0, 1.75]} ry={Math.PI} color="#e6c07a" label={t.hall} w={2.4} h={3.2} />
      <Dust count={160} box={[-16, 16, 0.3, 8, -38, -4]} color="#fff8dc" size={2.5} />
      <PlaceReady place="planet" />
    </group>
  )
}
