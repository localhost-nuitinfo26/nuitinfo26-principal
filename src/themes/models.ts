import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Builder, tube } from '../journey/kit/builder'
import type { Palette } from '../journey/kit/palette'

/**
 * Original procedural models of the Part 04 exhibits (no downloaded assets).
 * Same conventions as the journey's models: origin at the base centre, front
 * facing +z, metres; moving parts carry userData.spin / bob (modelAnimator).
 */
type Spin = { spin?: ['x' | 'y' | 'z', number]; bob?: number }
const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r)
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
function spin<T extends THREE.Object3D>(o: T, axis: 'x' | 'y' | 'z', speed: number) {
  ;(o.userData as Spin).spin = [axis, speed]
  return o
}
function bob<T extends THREE.Object3D>(o: T, phase = 0) {
  ;(o.userData as Spin).bob = phase
  return o
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m)
  o.position.set(x, y, z)
  return o
}

/* ---------------------------------------------------------------- Nexus */
function robotArm(P: Palette) {
  const g = new THREE.Group()
  const white = P.std('#e9edf2', 0.35, 0.2)
  const dark = P.std('#2a3038', 0.4, 0.6)
  const accent = P.glow('#3fd0ff', 1.4)
  const b = new Builder()
  b.cyl(dark, 0.2, 0.24, 0.1, 0, 0, 0, 32)
  b.cyl(white, 0.13, 0.15, 0.2, 0, 0.1, 0, 32)
  b.add(new THREE.TorusGeometry(0.15, 0.008, 6, 40), accent, 0, 0.11, 0, 0, Math.PI / 2)
  g.add(b.build())
  const turret = spin(new THREE.Group(), 'y', 0.25)
  turret.position.y = 0.3
  g.add(turret)
  const shoulder = new THREE.Group()
  shoulder.add(mesh(new THREE.SphereGeometry(0.1, 20, 14), white))
  shoulder.rotation.z = -0.5
  turret.add(shoulder)
  const upper = mesh(rbox(0.11, 0.55, 0.11, 0.04), white, 0, 0.3, 0)
  shoulder.add(upper)
  const elbow = new THREE.Group()
  elbow.position.y = 0.58
  elbow.rotation.z = 1.4
  elbow.add(mesh(new THREE.SphereGeometry(0.075, 18, 12), dark))
  shoulder.add(elbow)
  elbow.add(mesh(rbox(0.08, 0.45, 0.08, 0.03), white, 0, 0.24, 0))
  const wrist = new THREE.Group()
  wrist.position.y = 0.48
  wrist.rotation.z = 0.6
  elbow.add(wrist)
  wrist.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 16), dark, 0, 0.03, 0))
  for (const s of [-1, 1]) wrist.add(mesh(new THREE.BoxGeometry(0.018, 0.1, 0.04), dark, s * 0.035, 0.11, 0))
  wrist.add(mesh(new THREE.TorusGeometry(0.048, 0.006, 6, 24), accent, 0, 0.07, 0))
  return g
}

function aiWorkstation(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const desk = P.std('#1d232b', 0.35, 0.5)
  const leg = P.std('#8a96a3', 0.3, 0.9)
  b.block(desk, 1.3, 0.04, 0.6, 0, 0.72, 0)
  for (const s of [-1, 1]) b.block(leg, 0.05, 0.72, 0.5, s * 0.6, 0, 0)
  b.block(P.std('#0e1116', 0.3, 0.4), 0.9, 0.5, 0.03, 0, 0.9, -0.18)
  b.block(leg, 0.06, 0.18, 0.06, 0, 0.76, -0.2)
  b.block(P.std('#2a3038', 0.5, 0.3), 0.44, 0.015, 0.14, 0, 0.76, 0.1)
  g.add(b.build())
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.46), P.glow('#123048', 1))
  scr.position.set(0, 1.15, -0.163)
  g.add(scr)
  // a holographic chart of training loss
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 20; i++) pts.push(V(-0.36 + i * 0.036, 0.95 + 0.32 * Math.exp(-i / 5) + 0.02 * Math.sin(i * 2), -0.158))
  g.add(new THREE.Mesh(tube(pts, 0.004, 40, 4), P.glow('#3fd0ff', 1.6)))
  const holo = spin(new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), P.holo('#7fe9ff', 0.45, { wireframe: true })), 'y', 0.5)
  holo.position.set(0.45, 1.05, 0.12)
  g.add(holo)
  return g
}

function gpuChip(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.block(P.std('#1f5a3a', 0.6, 0.1), 0.42, 0.012, 0.3, 0, 0, 0)
  b.block(P.std('#2b2f36', 0.35, 0.6), 0.2, 0.02, 0.2, 0, 0.012, 0)
  b.block(P.std('#b9c2cc', 0.25, 1), 0.12, 0.006, 0.12, 0, 0.032, 0)
  const gold = P.std('#d4b477', 0.3, 1)
  for (let i = 0; i < 12; i++) {
    b.block(gold, 0.006, 0.003, 0.04, -0.17 + i * 0.03, 0.012, 0.13)
    b.block(gold, 0.006, 0.003, 0.04, -0.17 + i * 0.03, 0.012, -0.13)
  }
  for (let i = 0; i < 4; i++) b.block(P.std('#22262c', 0.4, 0.4), 0.04, 0.012, 0.025, -0.16, 0.012, -0.09 + i * 0.06)
  g.add(b.build())
  // floating grid of compute cores
  const cores = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.012, 0.012), P.glow('#3fd0ff', 1.6), 64)
  const m = new THREE.Matrix4()
  for (let i = 0; i < 64; i++) cores.setMatrixAt(i, m.makeTranslation(-0.05 + (i % 8) * 0.0143, 0.1 + Math.floor(i / 8) * 0.0143, 0))
  cores.position.y = 0.02
  g.add(bob(cores, 0.5))
  return g
}

function visionCamera(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const body = P.std('#e8ecf0', 0.35, 0.3)
  const dark = P.std('#1a1e24', 0.3, 0.5)
  b.cyl(dark, 0.03, 0.05, 0.3, 0, 0, 0, 16)
  b.add(rbox(0.16, 0.12, 0.22, 0.03), body, 0, 0.36, 0)
  b.cyl(dark, 0.05, 0.05, 0.06, 0, 0.36, 0.11)
  g.add(b.build())
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 24), P.glow('#3fd0ff', 1.5))
  lens.rotation.x = Math.PI / 2
  lens.position.set(0, 0.36, 0.175)
  g.add(lens)
  // a detection frame floating in front
  const plane = new THREE.PlaneGeometry(0.3, 0.22)
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(plane), P.track(new THREE.LineBasicMaterial({ color: '#7cffb2', transparent: true, opacity: 0.9, toneMapped: false })))
  plane.dispose()
  line.position.set(0, 0.4, 0.45)
  g.add(bob(line, 1))
  return g
}

function serverRack(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.block(P.std('#15191f', 0.4, 0.6), 0.62, 2.0, 0.8, 0, 0, 0)
  const unit = P.std('#262c35', 0.35, 0.6)
  for (let i = 0; i < 14; i++) b.block(unit, 0.56, 0.11, 0.02, 0, 0.12 + i * 0.13, 0.4)
  g.add(b.build())
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.012, 0.004), P.std('#000', 0.5, 0, { emissive: '#3fd0ff', emissiveIntensity: 1 }), 42)
  leds.userData.blink = true
  const m = new THREE.Matrix4()
  for (let i = 0; i < 42; i++) leds.setMatrixAt(i, m.makeTranslation(-0.22 + (i % 3) * 0.02, 0.175 + Math.floor(i / 3) * 0.13, 0.412))
  g.add(leds)
  return g
}

function biometric(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.cyl(P.std('#2a3038', 0.35, 0.6), 0.05, 0.08, 1.0, 0, 0, 0, 20)
  b.add(rbox(0.3, 0.4, 0.06, 0.03), P.std('#1a1f26', 0.3, 0.5), 0, 1.15, 0)
  g.add(b.build())
  const pad = new THREE.Mesh(new THREE.CircleGeometry(0.07, 32), P.glow('#7cffb2', 1.2))
  pad.position.set(0, 1.08, 0.032)
  g.add(pad)
  for (let i = 1; i <= 4; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(i * 0.013, 0.0018, 4, 32, Math.PI * 1.4), P.glow('#0d3a2a', 1))
    r.position.set(0, 1.08, 0.034)
    r.rotation.z = i * 0.6
    g.add(r)
  }
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.1), P.glow('#3fd0ff', 0.9))
  scr.position.set(0, 1.25, 0.032)
  g.add(scr)
  return g
}

function firewall(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.cyl(P.std('#1d232b', 0.35, 0.6), 0.32, 0.36, 0.06, 0, 0, 0, 40)
  g.add(b.build())
  const shield = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), P.holo('#3fd0ff', 0.22, { wireframe: true }))
  shield.position.y = 0.06
  g.add(spin(shield, 'y', 0.2))
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), P.glow('#ffd27a', 1.4))
  core.position.y = 0.2
  g.add(spin(core, 'y', 0.8))
  // blocked packets, bouncing off the dome
  const pk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), P.glow('#ff6b6b', 1.4), 10)
  const m = new THREE.Matrix4()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    pk.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 0.42, 0.12 + (i % 3) * 0.08, Math.sin(a) * 0.42))
  }
  g.add(spin(pk, 'y', -0.4))
  return g
}

/* ------------------------------------------------------------- Frontier */
function heart(P: Palette) {
  const g = new THREE.Group()
  const red = P.std('#c0394b', 0.45, 0.05, { emissive: '#3a0610', emissiveIntensity: 0.6 })
  const blue = P.std('#3a5fbf', 0.45, 0.05)
  const b = new Builder()
  b.ball(red, 0.13, 0.03, 0.2, 0, 24, 1, 1.15, 0.95)
  b.ball(red, 0.09, -0.07, 0.25, 0.02, 20)
  b.add(tube([V(0.0, 0.3, 0), V(0.02, 0.4, 0), V(0.09, 0.43, 0), V(0.13, 0.36, 0)], 0.03, 20, 10), red)
  b.add(tube([V(-0.06, 0.3, -0.02), V(-0.08, 0.42, -0.02)], 0.025, 8, 10), blue)
  b.add(tube([V(0.06, 0.3, -0.05), V(0.04, 0.42, -0.08)], 0.022, 8, 10), blue)
  const gr = b.build()
  gr.position.y = 0.02
  g.add(gr)
  return g
}

function brain(P: Palette) {
  const g = new THREE.Group()
  const pink = P.std('#e7a3b0', 0.55, 0.02)
  const b = new Builder()
  for (const s of [-1, 1]) {
    const geo = new THREE.SphereGeometry(0.12, 28, 20)
    const pos = geo.attributes.position as THREE.BufferAttribute
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const k = 1 + 0.06 * Math.sin(v.x * 70 + v.y * 40) * Math.sin(v.z * 60)
      pos.setXYZ(i, v.x * k * 0.8, v.y * k * 0.85, v.z * k * 1.25)
    }
    geo.computeVertexNormals()
    b.add(geo, pink, s * 0.052, 0.16, 0)
  }
  b.ball(P.std('#c98896', 0.6, 0), 0.06, 0, 0.08, -0.1, 16, 1.2, 0.7, 1)
  b.cyl(P.std('#d79aa6', 0.6, 0), 0.02, 0.025, 0.1, 0, 0, -0.02, 12)
  g.add(b.build())
  return g
}

function lungs(P: Palette) {
  const g = new THREE.Group()
  const pink = P.std('#e08a96', 0.6, 0.02)
  const b = new Builder()
  for (const s of [-1, 1]) b.ball(pink, 0.11, s * 0.1, 0.17, 0, 22, 0.8, 1.5, 0.75)
  const trachea = P.std('#d9c3c6', 0.5, 0)
  b.cyl(trachea, 0.018, 0.018, 0.14, 0, 0.27, 0, 12)
  for (const s of [-1, 1]) b.add(tube([V(0, 0.28, 0), V(s * 0.04, 0.24, 0), V(s * 0.08, 0.21, 0)], 0.012, 8, 8), trachea)
  g.add(b.build())
  return g
}

function dnaModel(P: Palette) {
  const g = spin(new THREE.Group(), 'y', 0.4)
  const s1 = P.std('#3fb8ff', 0.3, 0.2)
  const s2 = P.std('#ff7aa8', 0.3, 0.2)
  const pairs = [P.std('#ffd27a', 0.4), P.std('#7cffb2', 0.4)]
  const b = new Builder()
  const n = 26
  const a: THREE.Vector3[] = []
  const c: THREE.Vector3[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const ang = t * Math.PI * 4
    a.push(V(Math.cos(ang) * 0.1, 0.05 + t * 0.6, Math.sin(ang) * 0.1))
    c.push(V(Math.cos(ang + Math.PI) * 0.1, 0.05 + t * 0.6, Math.sin(ang + Math.PI) * 0.1))
  }
  b.add(tube(a, 0.012, 80, 6), s1)
  b.add(tube(c, 0.012, 80, 6), s2)
  for (let i = 1; i < n; i += 1) {
    const m = a[i].clone().add(c[i]).multiplyScalar(0.5)
    const len = a[i].distanceTo(c[i])
    const geo = new THREE.CylinderGeometry(0.005, 0.005, len, 6)
    geo.rotateZ(Math.PI / 2)
    const ang = Math.atan2(a[i].z - c[i].z, a[i].x - c[i].x)
    b.add(geo, pairs[i % 2], m.x, m.y, m.z, -ang)
  }
  g.add(b.build())
  return g
}

function mriScanner(P: Palette) {
  const g = new THREE.Group()
  const white = P.std('#f1f3f5', 0.3, 0.1)
  const b = new Builder()
  const ring = new THREE.TorusGeometry(0.75, 0.32, 24, 48)
  b.add(ring, white, 0, 1.05, 0, 0, 0)
  b.block(P.std('#c9d0d8', 0.4, 0.2), 1.5, 0.75, 0.5, 0, 0, 0)
  b.block(P.std('#dfe5ea', 0.4, 0.1), 0.5, 0.08, 2.0, 0, 0.66, 1.0)
  b.block(P.std('#9aa6b2', 0.4, 0.5), 0.3, 0.62, 0.3, 0, 0, 1.6)
  g.add(b.build())
  const glow = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.01, 6, 64), P.glow('#3fd0ff', 1.5))
  glow.position.set(0, 1.05, 0.33)
  g.add(glow)
  return g
}

function microscope(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const body = P.std('#eef1f4', 0.35, 0.2)
  const dark = P.std('#2a2f36', 0.35, 0.6)
  b.block(body, 0.2, 0.03, 0.26, 0, 0, 0)
  b.add(tube([V(0, 0.03, -0.09), V(0, 0.18, -0.1), V(0, 0.3, -0.04)], 0.025, 12, 10), body)
  b.block(dark, 0.12, 0.012, 0.12, 0, 0.11, 0.02)
  b.cyl(dark, 0.022, 0.022, 0.16, 0, 0.2, 0.0)
  b.cyl(dark, 0.014, 0.014, 0.08, 0, 0.33, -0.04)
  for (const s of [-1, 1]) b.cyl(P.std('#b9c2cc', 0.3, 0.9), 0.01, 0.012, 0.04, s * 0.012, 0.16, 0.02)
  g.add(b.build())
  const light = new THREE.Mesh(new THREE.CircleGeometry(0.02, 20), P.glow('#fff2d0', 1.6))
  light.rotation.x = -Math.PI / 2
  light.position.set(0, 0.123, 0.02)
  g.add(light)
  return g
}

function surgicalRobot(P: Palette) {
  const g = new THREE.Group()
  const white = P.std('#eef1f4', 0.3, 0.15)
  const dark = P.std('#2c333c', 0.35, 0.6)
  const b = new Builder()
  b.add(rbox(0.6, 0.3, 0.6, 0.06), white, 0, 0.15, 0)
  b.cyl(white, 0.08, 0.1, 1.2, 0, 0.3, 0, 20)
  b.block(dark, 0.9, 0.08, 0.12, 0, 1.5, 0)
  g.add(b.build())
  for (let i = 0; i < 3; i++) {
    const x = -0.36 + i * 0.36
    const arm = new THREE.Group()
    arm.position.set(x, 1.5, 0.04)
    arm.rotation.x = 0.5
    const seg = mesh(rbox(0.06, 0.5, 0.06, 0.02), white, 0, -0.25, 0.05)
    arm.add(seg)
    const tool = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8), dark, 0, -0.62, 0.05)
    arm.add(tool)
    arm.add(mesh(new THREE.SphereGeometry(0.018, 10, 8), P.glow('#3fd0ff', 1.4), 0, -0.78, 0.05))
    g.add(bob(arm, i))
  }
  return g
}

function stethoscope(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const tubeM = P.std('#22262b', 0.5, 0.1)
  const metal = P.std('#c9d0d8', 0.2, 1)
  b.add(tube([V(-0.08, 0.32, 0), V(-0.09, 0.2, 0.02), V(-0.02, 0.1, 0.04), V(0, 0.08, 0.04)], 0.008, 24, 6), tubeM)
  b.add(tube([V(0.08, 0.32, 0), V(0.09, 0.2, 0.02), V(0.02, 0.1, 0.04), V(0, 0.08, 0.04)], 0.008, 24, 6), tubeM)
  b.add(tube([V(0, 0.08, 0.04), V(0.06, 0.03, 0.08), V(0.12, 0.03, 0.12)], 0.008, 20, 6), tubeM)
  b.cyl(metal, 0.04, 0.04, 0.02, 0.12, 0.0, 0.12, 24)
  for (const s of [-1, 1]) b.ball(metal, 0.012, s * 0.08, 0.33, 0, 10)
  g.add(b.build())
  return g
}

/* --------------------------------------------------------------- Cosmos */
function hubble(P: Palette) {
  const g = spin(new THREE.Group(), 'y', 0.15)
  const silver = P.std('#cdd3da', 0.25, 0.9)
  const b = new Builder()
  const body = new THREE.CylinderGeometry(0.11, 0.11, 0.5, 24)
  body.rotateZ(Math.PI / 2)
  b.add(body, silver, 0, 0.3, 0)
  const tubeG = new THREE.CylinderGeometry(0.1, 0.1, 0.18, 24)
  tubeG.rotateZ(Math.PI / 2)
  b.add(tubeG, P.std('#2a2f36', 0.5, 0.4), 0.34, 0.3, 0)
  const panel = P.std('#24406e', 0.35, 0.6, { emissive: '#0d1c38', emissiveIntensity: 0.5 })
  for (const s of [-1, 1]) b.block(panel, 0.4, 0.004, 0.14, 0, 0.3, s * 0.24)
  for (const s of [-1, 1]) b.cyl(silver, 0.005, 0.005, 0.12, 0, 0.3, s * 0.12)
  g.add(b.build())
  return g
}

function commSatellite(P: Palette) {
  const g = spin(new THREE.Group(), 'y', 0.2)
  const b = new Builder()
  b.add(rbox(0.18, 0.18, 0.18, 0.02), P.std('#d4b477', 0.35, 0.9), 0, 0.3, 0)
  const panel = P.std('#1f3a6a', 0.35, 0.6, { emissive: '#0b1a33', emissiveIntensity: 0.5 })
  for (const s of [-1, 1]) {
    b.block(P.std('#9aa6b2', 0.3, 0.9), 0.1, 0.01, 0.01, s * 0.14, 0.3, 0)
    b.block(panel, 0.32, 0.005, 0.16, s * 0.35, 0.3, 0)
  }
  const dish = new THREE.SphereGeometry(0.11, 24, 10, 0, Math.PI * 2, 0, Math.PI / 3)
  dish.rotateX(-Math.PI / 2)
  b.add(dish, P.std('#eef1f4', 0.3, 0.2), 0, 0.3, 0.2)
  g.add(b.build())
  return g
}

function probe(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const dish = new THREE.SphereGeometry(0.22, 32, 12, 0, Math.PI * 2, 0, Math.PI / 3.2)
  b.add(dish, P.std('#f1f3f5', 0.3, 0.2), 0, 0.5, 0, 0, Math.PI)
  b.cyl(P.std('#d4b477', 0.35, 0.9), 0.1, 0.1, 0.16, 0, 0.22, 0, 10)
  b.cyl(P.std('#2a2f36', 0.4, 0.5), 0.01, 0.01, 0.2, 0, 0.02, 0, 6)
  b.add(tube([V(0, 0.3, 0), V(0.25, 0.28, 0), V(0.45, 0.26, 0)], 0.006, 8, 4), P.std('#9aa6b2', 0.3, 0.9))
  b.cyl(P.std('#3a3f46', 0.5, 0.4), 0.04, 0.04, 0.06, 0.45, 0.23, 0, 12)
  g.add(b.build())
  return g
}

function spacesuit(P: Palette) {
  const g = new THREE.Group()
  const white = P.std('#f0f1ef', 0.6, 0.02)
  const b = new Builder()
  for (const s of [-1, 1]) {
    b.cyl(white, 0.08, 0.07, 0.75, s * 0.11, 0, 0, 16)
    b.add(rbox(0.13, 0.08, 0.2, 0.03), P.std('#c9ccd0', 0.5, 0.1), s * 0.11, 0.04, 0.03)
  }
  b.add(rbox(0.42, 0.6, 0.28, 0.1), white, 0, 1.05, 0)
  for (const s of [-1, 1]) b.add(tube([V(s * 0.22, 1.25, 0), V(s * 0.3, 1.05, 0.02), V(s * 0.3, 0.8, 0.06)], 0.065, 12, 12), white)
  b.add(rbox(0.36, 0.5, 0.18, 0.04), P.std('#c9ccd0', 0.5, 0.2), 0, 1.0, -0.2)
  b.block(P.std('#9aa6b2', 0.4, 0.3), 0.2, 0.12, 0.04, 0, 1.0, 0.14)
  b.ball(white, 0.17, 0, 1.52, 0, 24)
  g.add(b.build())
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16, -Math.PI / 2.2, Math.PI / 1.1, Math.PI / 3.5, Math.PI / 2.8), P.std('#d4a54a', 0.05, 1, { envMapIntensity: 2 }))
  visor.position.set(0, 1.52, 0.03)
  g.add(visor)
  return g
}

function lunarRover(P: Palette) {
  const g = new THREE.Group()
  const frame = P.std('#c9cdd2', 0.35, 0.8)
  const b = new Builder()
  b.block(frame, 1.1, 0.06, 0.7, 0, 0.35, 0)
  b.block(P.std('#d4b477', 0.4, 0.9), 0.5, 0.18, 0.5, -0.2, 0.41, 0)
  b.block(P.std('#1f3a6a', 0.35, 0.6), 0.5, 0.02, 0.34, 0.25, 0.6, 0)
  b.cyl(frame, 0.01, 0.01, 0.3, 0.25, 0.41, 0, 6)
  const dish = new THREE.SphereGeometry(0.09, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3)
  b.add(dish, P.std('#eef1f4', 0.3, 0.2), -0.42, 0.8, 0, 0, -0.4)
  b.cyl(frame, 0.008, 0.008, 0.22, -0.42, 0.59, 0, 6)
  g.add(b.build())
  const tyre = P.std('#5a5f66', 0.8, 0.3)
  for (const [x, z] of [[-0.42, 0.38], [0.42, 0.38], [-0.42, -0.38], [0.42, -0.38]] as const) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 18), tyre)
    w.rotation.x = Math.PI / 2
    w.position.set(x, 0.17, z)
    w.name = 'wheel'
    g.add(w)
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), P.glow('#fff2d0', 1.6))
  lamp.position.set(0.56, 0.45, 0)
  g.add(lamp)
  return g
}

function spectrometer(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.add(rbox(0.34, 0.2, 0.24, 0.03), P.std('#2a3038', 0.35, 0.6), 0, 0.1, 0)
  b.cyl(P.std('#9aa6b2', 0.3, 0.9), 0.03, 0.04, 0.12, -0.08, 0.2, 0, 16)
  g.add(b.build())
  const cols = ['#ff4d4d', '#ffa24d', '#ffe14d', '#5cff7a', '#4dc3ff', '#7a5cff']
  cols.forEach((c, i) => {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.18), P.holo(c, 0.75))
    bar.position.set(-0.12 + i * 0.05, 0.42, 0)
    g.add(bar)
  })
  const prism = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 3), P.glass('#cfe6f2', 0.5))
  prism.position.set(0.09, 0.25, 0)
  g.add(spin(prism, 'y', 0.6))
  return g
}

/* --------------------------------------------------------------- Planet */
function solarPanel(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.cyl(P.std('#9aa6b2', 0.3, 0.9), 0.03, 0.04, 0.6, 0, 0, 0, 12)
  b.add(new THREE.BoxGeometry(0.9, 0.03, 0.6), P.std('#1a3a6e', 0.25, 0.6, { emissive: '#0a1a38', emissiveIntensity: 0.5 }), 0, 0.68, 0, 0, -0.5)
  const grid = P.std('#c9d0d8', 0.3, 0.9)
  for (let i = -2; i <= 2; i++) b.add(new THREE.BoxGeometry(0.005, 0.034, 0.6), grid, i * 0.18, 0.68, 0, 0, -0.5)
  g.add(b.build())
  return g
}

function windTurbine(P: Palette) {
  const g = new THREE.Group()
  const white = P.std('#f1f3f5', 0.35, 0.1)
  const b = new Builder()
  b.cyl(white, 0.025, 0.05, 1.3, 0, 0, 0, 16)
  b.add(rbox(0.08, 0.07, 0.18, 0.02), white, 0, 1.33, -0.02)
  g.add(b.build())
  const rotor = spin(new THREE.Group(), 'z', 1.2)
  rotor.position.set(0, 1.33, 0.08)
  rotor.name = 'rotor'
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.01), white)
    blade.geometry.translate(0, 0.3, 0)
    blade.rotation.z = (i / 3) * Math.PI * 2
    rotor.add(blade)
  }
  rotor.add(mesh(new THREE.SphereGeometry(0.03, 12, 8), white))
  g.add(rotor)
  return g
}

function batteryStorage(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  for (let i = 0; i < 3; i++) b.add(rbox(0.22, 0.5, 0.3, 0.03), P.std('#e9edf2', 0.35, 0.2), -0.25 + i * 0.25, 0.25, 0)
  g.add(b.build())
  for (let i = 0; i < 3; i++) {
    const lvl = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.3 * (0.5 + i * 0.25)), P.glow('#7cffb2', 1.4))
    lvl.position.set(-0.25 + i * 0.25, 0.1 + (0.3 * (0.5 + i * 0.25)) / 2, 0.152)
    g.add(lvl)
  }
  return g
}

function waterFilter(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.cyl(P.glass('#bfe6ff', 0.35), 0.13, 0.13, 0.55, -0.15, 0, 0, 24)
  b.cyl(P.std('#3a7bd5', 0.2, 0.1, { transparent: true, opacity: 0.6 }), 0.12, 0.12, 0.35, -0.15, 0.02, 0, 24)
  b.cyl(P.glass('#bfe6ff', 0.35), 0.1, 0.1, 0.45, 0.17, 0, 0, 24)
  const layers = ['#d9c49a', '#8a7a5a', '#2a2a2a']
  layers.forEach((c, i) => b.cyl(P.std(c, 0.9, 0), 0.09, 0.09, 0.08, 0.17, 0.05 + i * 0.09, 0, 20))
  b.add(tube([V(-0.15, 0.55, 0), V(0, 0.62, 0), V(0.17, 0.47, 0)], 0.015, 16, 8), P.std('#9aa6b2', 0.3, 0.9))
  g.add(b.build())
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), P.holo('#7fd4ff', 0.9))
  drop.position.set(0.17, 0.55, 0)
  g.add(bob(drop))
  return g
}

function dripIrrigation(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.block(P.std('#c79a5b', 0.95, 0), 0.8, 0.06, 0.5, 0, 0, 0)
  const pipe = P.std('#2a2f36', 0.5, 0.2)
  for (const z of [-0.12, 0.12]) {
    const p = new THREE.CylinderGeometry(0.01, 0.01, 0.76, 8)
    p.rotateZ(Math.PI / 2)
    b.add(p, pipe, 0, 0.075, z)
  }
  const leaf = P.std('#4fa04a', 0.6, 0)
  for (let i = 0; i < 5; i++)
    for (const z of [-0.12, 0.12]) {
      const x = -0.3 + i * 0.15
      b.cyl(P.std('#6b8a3a', 0.7, 0), 0.006, 0.008, 0.1, x, 0.06, z + 0.04, 6)
      b.ball(leaf, 0.04, x, 0.18, z + 0.04, 10, 1, 0.8, 1)
    }
  g.add(b.build())
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 6, 4), P.holo('#7fd4ff', 0.9), 10)
  const m = new THREE.Matrix4()
  for (let i = 0; i < 10; i++) drops.setMatrixAt(i, m.makeTranslation(-0.3 + (i % 5) * 0.15, 0.065, i < 5 ? -0.09 : 0.15))
  g.add(bob(drops, 2))
  return g
}

function saharaGreenhouse(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.block(P.std('#e0b878', 0.95, 0), 1.2, 0.04, 0.8, 0, 0, 0)
  const half = new THREE.CylinderGeometry(0.32, 0.32, 0.9, 24, 1, true, -Math.PI / 2, Math.PI)
  half.rotateZ(Math.PI / 2)
  b.add(half, P.glass('#dff6ff', 0.3), 0, 0.04, 0)
  const leaf = P.std('#58b04e', 0.6, 0)
  for (let i = 0; i < 4; i++) for (const z of [-0.12, 0.12]) b.ball(leaf, 0.05, -0.3 + i * 0.2, 0.09, z, 10)
  b.cyl(P.std('#3a7bd5', 0.2, 0.2), 0.09, 0.09, 0.3, 0.52, 0.04, -0.22, 16)
  b.block(P.std('#1a3a6e', 0.25, 0.6), 0.3, 0.02, 0.22, 0.48, 0.32, 0.22)
  g.add(b.build())
  return g
}

export const THEME_BUILDERS = {
  robotArm,
  aiWorkstation,
  gpuChip,
  visionCamera,
  serverRack,
  biometric,
  firewall,
  heart,
  brain,
  lungs,
  dnaModel,
  mriScanner,
  microscope,
  surgicalRobot,
  stethoscope,
  hubble,
  commSatellite,
  probe,
  spacesuit,
  lunarRover,
  spectrometer,
  solarPanel,
  windTurbine,
  batteryStorage,
  waterFilter,
  dripIrrigation,
  saharaGreenhouse,
} satisfies Record<string, (P: Palette) => THREE.Group>

export const THEME_DISPLAY_SCALE = {
  gpuChip: 1.4,
  heart: 1.6,
  brain: 1.6,
  lungs: 1.5,
  dnaModel: 1,
  microscope: 1.8,
  stethoscope: 1.8,
  hubble: 1.2,
  commSatellite: 1.2,
  spectrometer: 1.3,
  visionCamera: 1.2,
} as const
