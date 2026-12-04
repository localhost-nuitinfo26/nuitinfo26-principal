import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { ModelId } from '../content/types'
import { Builder, tube } from '../kit/builder'
import type { Palette } from '../kit/palette'
import { uiTex, type UiKind } from './screens'
import { THEME_BUILDERS, THEME_DISPLAY_SCALE } from '../../themes/models'

/**
 * Original procedural models of the journey's artifacts. Each returns a group
 * with its origin at the base centre, front facing +z, in metres. Moving parts
 * carry `userData.spin = [axis, speed]` (see animateModel).
 */
type Spin = { spin?: ['x' | 'y' | 'z', number]; bob?: number; pulse?: number }
const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r)

function screen(P: Palette, kind: UiKind, w: number, h: number, k = 1.15) {
  const t = P.tex(uiTex(kind))
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), P.track(new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false, transparent: kind === 'keypad' || kind === 'pages' })))
}
function spin<T extends THREE.Object3D>(o: T, axis: 'x' | 'y' | 'z', speed: number) {
  ;(o.userData as Spin).spin = [axis, speed]
  return o
}

function phone2006(P: Palette) {
  const g = new THREE.Group()
  const body = P.std('#3a3f46', 0.5, 0.3)
  const b = new Builder()
  b.add(rbox(0.048, 0.108, 0.017, 0.006), body, 0, 0.054, 0)
  b.add(rbox(0.04, 0.03, 0.004, 0.002), P.std('#1c1f24', 0.4, 0.2), 0, 0.083, 0.008)
  // navigation ring + soft keys
  b.add(new THREE.TorusGeometry(0.008, 0.0025, 6, 20), P.std('#9aa3ad', 0.35, 0.8), 0, 0.058, 0.0095)
  for (const s of [-1, 1]) b.block(P.std('#5a626c', 0.45, 0.4), 0.01, 0.005, 0.003, s * 0.016, 0.055, 0.009)
  const keyMat = P.std('#59616b', 0.55, 0.15)
  for (let i = 0; i < 12; i++) b.add(rbox(0.012, 0.0075, 0.003, 0.0012), keyMat, ((i % 3) - 1) * 0.0135, 0.041 - Math.floor(i / 3) * 0.0095, 0.0092)
  g.add(b.build())
  const s = screen(P, 'phone2006', 0.034, 0.026)
  s.position.set(0, 0.083, 0.0102)
  const kp = screen(P, 'keypad', 0.04, 0.038, 1)
  kp.position.set(0, 0.0268, 0.0108)
  g.add(s, kp)
  return g
}

function crt(P: Palette, screenTex?: THREE.Texture) {
  const g = new THREE.Group()
  const beige = P.std('#d9d0bc', 0.6, 0.02)
  const b = new Builder()
  b.add(rbox(0.42, 0.38, 0.07, 0.02), beige, 0, 0.24, 0.12)
  b.add(new THREE.CylinderGeometry(0.15, 0.2, 0.3, 4, 1), beige, 0, 0.23, -0.06, Math.PI / 4, Math.PI / 2)
  b.block(beige, 0.22, 0.03, 0.2, 0, 0, 0.02)
  b.cyl(beige, 0.05, 0.07, 0.05, 0, 0.03, 0.02, 12)
  b.block(P.std('#2a2c2e', 0.5), 0.34, 0.27, 0.01, 0, 0.105, 0.156)
  g.add(b.build())
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.235), P.track(new THREE.MeshBasicMaterial({ map: screenTex ?? null, color: screenTex ? '#ffffff' : '#9fb7c9', toneMapped: false })))
  s.position.set(0, 0.24, 0.162)
  s.name = 'screen'
  g.add(s)
  return g
}

function workstation2006(P: Palette, screenTex?: THREE.Texture) {
  const g = new THREE.Group()
  const beige = P.std('#d9d0bc', 0.6, 0.02)
  const dark = P.std('#2c2e31', 0.5, 0.1)
  const mon = crt(P, screenTex)
  g.add(mon)
  const b = new Builder()
  // tower with drive bays
  b.block(beige, 0.19, 0.43, 0.44, 0.42, 0, -0.02)
  b.block(dark, 0.15, 0.03, 0.005, 0.42, 0.35, 0.2)
  b.block(dark, 0.15, 0.03, 0.005, 0.42, 0.31, 0.2)
  b.block(P.std('#7fbf7f', 0.4, 0, { emissive: '#2a8a2a', emissiveIntensity: 1.5 }), 0.008, 0.008, 0.004, 0.37, 0.2, 0.2)
  // keyboard + mouse + speakers
  b.add(new THREE.BoxGeometry(0.45, 0.022, 0.16), beige, 0, 0.011, 0.36, 0, 0.06)
  b.ball(beige, 0.03, 0.31, 0.018, 0.38, 12, 0.85, 0.55, 1.3)
  b.block(P.std('#3b6ea8', 0.8), 0.22, 0.003, 0.19, 0.31, 0, 0.38)
  for (const s of [-1, 1]) {
    b.block(dark, 0.08, 0.15, 0.09, s * 0.32, 0, 0.12)
    b.cyl(P.std('#1a1b1d', 0.8), 0.025, 0.025, 0.004, s * 0.32, 0.075, 0.166, 16)
  }
  g.add(b.build())
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.15), P.track(new THREE.MeshStandardMaterial({ map: P.tex(uiTex('keyboard')), roughness: 0.7 })))
  kb.rotation.x = -Math.PI / 2 + 0.06
  kb.position.set(0, 0.024, 0.36)
  g.add(kb)
  // CD spindle
  const sp = new Builder()
  sp.cyl(P.glass('#dfe9f0', 0.3), 0.065, 0.065, 0.06, -0.33, 0, 0.36, 24)
  sp.cyl(P.std('#d8dde3', 0.15, 0.9), 0.06, 0.06, 0.04, -0.33, 0.002, 0.36, 24)
  g.add(sp.build())
  const ph = phone2006(P)
  ph.rotation.x = -Math.PI / 2
  ph.position.set(-0.2, 0.01, 0.28)
  g.add(ph)
  return g
}

function media2006(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const plastic = P.glass('#e9f1f6', 0.35)
  const disc = P.std('#dfe3ea', 0.12, 1, { envMapIntensity: 1.8 })
  for (let i = 0; i < 4; i++) {
    b.block(plastic, 0.142, 0.125, 0.01, -0.22 + i * 0.012, 0, -0.05 + i * 0.012, 0.15)
    b.cyl(disc, 0.06, 0.06, 0.0015, -0.22 + i * 0.012, 0.0625, -0.04 + i * 0.012, 32)
  }
  // loose disc lying flat, DVD boxes, floppy, USB key, paper stack
  b.cyl(disc, 0.06, 0.06, 0.0012, 0.02, 0, 0.12, 40)
  b.cyl(P.std('#e8e2d6', 0.6), 0.0075, 0.0075, 0.0014, 0.02, 0, 0.12, 16)
  b.block(P.std('#111318', 0.5), 0.135, 0.19, 0.015, 0.16, 0, -0.06, -0.12)
  b.block(P.std('#1d2c55', 0.5), 0.135, 0.19, 0.015, 0.18, 0, -0.04, -0.2)
  b.block(P.std('#2d5fb0', 0.45), 0.09, 0.003, 0.094, -0.1, 0, 0.18, 0.3)
  b.block(P.std('#c4c8cc', 0.25, 0.9), 0.05, 0.0034, 0.03, -0.1, 0, 0.214, 0.3)
  b.block(P.std('#1d1f22', 0.4, 0.2), 0.055, 0.009, 0.018, 0.14, 0, 0.16, -0.5)
  b.block(P.std('#c9ccd1', 0.3, 0.9), 0.012, 0.006, 0.012, 0.164, 0.0015, 0.147, -0.5)
  for (let i = 0; i < 6; i++) b.block(P.std(i % 2 ? '#f4f1ea' : '#ece7dc', 0.85), 0.21, 0.002, 0.297, 0.3, i * 0.002, 0.14, 0.08)
  g.add(b.build())
  return g
}

function books2006(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const cols = ['#7a2e2e', '#2e4a7a', '#3e6b3a', '#a0782c', '#5a3a6e']
  let y = 0
  cols.forEach((c, i) => {
    const h = 0.025 + (i % 2) * 0.01
    b.block(P.std(c, 0.75), 0.2 - i * 0.008, h, 0.27 - i * 0.01, -0.22, y, 0, (i - 2) * 0.04)
    y += h
  })
  // open notebook (two pages) and pencils
  const paper = P.std('#f3efe4', 0.9)
  b.add(new THREE.PlaneGeometry(0.15, 0.21), paper, 0.02, 0.004, 0.05, 0, -Math.PI / 2 + 0.03)
  b.add(new THREE.PlaneGeometry(0.15, 0.21), paper, 0.17, 0.004, 0.05, 0, -Math.PI / 2 - 0.03)
  for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6), P.std(['#e0b43c', '#d24d4d', '#3a7bd5'][i], 0.6), 0.28, 0.004, -0.06 + i * 0.012, 0.2, 0, Math.PI / 2)
  b.block(P.std('#3a3d42', 0.5), 0.08, 0.012, 0.14, 0.31, 0, 0.16, -0.2)
  b.block(P.std('#e4e1d6', 0.4), 0.13, 0.13, 0.012, -0.02, 0, -0.16, 0.25)
  g.add(b.build())
  // lined pages
  const lines = P.tex(
    (() => {
      const c = document.createElement('canvas')
      c.width = 128
      c.height = 180
      const x = c.getContext('2d')!
      x.fillStyle = '#f3efe4'
      x.fillRect(0, 0, 128, 180)
      x.strokeStyle = '#9fb6d6'
      for (let i = 1; i < 14; i++) {
        x.beginPath()
        x.moveTo(6, i * 12.5)
        x.lineTo(122, i * 12.5)
        x.stroke()
      }
      x.strokeStyle = '#2a3b6a'
      x.lineWidth = 1.5
      for (let i = 1; i < 9; i++) {
        x.beginPath()
        x.moveTo(10, i * 12.5 - 3)
        for (let k = 10; k < 100 - (i % 3) * 18; k += 6) x.lineTo(k, i * 12.5 - 3 - Math.sin(k + i) * 2.5)
        x.stroke()
      }
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      return t
    })(),
  )
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.2), P.track(new THREE.MeshStandardMaterial({ map: lines, roughness: 0.9 })))
  page.rotation.x = -Math.PI / 2 + 0.03
  page.position.set(0.02, 0.0055, 0.05)
  g.add(page)
  return g
}

function smartphone(P: Palette, era: 2016 | 2026) {
  const g = new THREE.Group()
  const w = era === 2016 ? 0.071 : 0.074
  const h = era === 2016 ? 0.144 : 0.158
  const b = new Builder()
  b.add(rbox(w, h, era === 2016 ? 0.0078 : 0.0082, era === 2016 ? 0.008 : 0.01), P.std(era === 2016 ? '#16181c' : '#28323c', 0.3, 0.6), 0, h / 2, 0)
  const lens = P.std('#0b0d10', 0.1, 0.5)
  const cams = era === 2016 ? [[0.022, h - 0.016]] : [
    [0.02, h - 0.02],
    [0.02, h - 0.038],
    [0.006, h - 0.029],
  ]
  for (const [x, y] of cams) b.add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.0016, 16), lens, x, y, -0.0048, 0, Math.PI / 2)
  g.add(b.build())
  const s = screen(P, era === 2016 ? 'smart2016' : 'smart2026', w - (era === 2016 ? 0.008 : 0.004), h - (era === 2016 ? 0.026 : 0.006))
  s.position.set(0, h / 2, 0.0043)
  g.add(s)
  return g
}

function servers2016(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const frame = P.std('#202329', 0.45, 0.6)
  for (const x of [-0.34, 0.34]) {
    b.block(frame, 0.62, 2.0, 1.0, x, 0, 0)
  }
  g.add(b.build())
  const face = P.tex(uiTex('servers'))
  const m = P.track(new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.5, metalness: 0.4 }))
  for (const x of [-0.34, 0.34]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.9), m)
    p.position.set(x, 1.0, 0.505)
    p.userData.blink = true
    g.add(p)
  }
  // cable bundles
  const cable = P.std('#3b78c4', 0.6)
  for (let i = 0; i < 4; i++) {
    const pts = [new THREE.Vector3(-0.5 + i * 0.05, 2.0, 0.3), new THREE.Vector3(-0.2 + i * 0.05, 2.25, 0.1), new THREE.Vector3(0.3 + i * 0.05, 2.0, 0.3)]
    g.add(new THREE.Mesh(tube(pts, 0.012, 16, 5), cable))
  }
  return g
}

function social2016(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.block(P.std('#e9edf1', 0.4, 0.1), 1.3, 0.06, 0.4, 0, 0, 0)
  b.block(P.std('#cfd6de', 0.4, 0.6), 1.24, 2.0, 0.05, 0, 0.06, 0)
  g.add(b.build())
  const s = screen(P, 'social', 1.16, 1.86, 1.05)
  s.position.set(0, 1.06, 0.027)
  g.add(s)
  // floating bubbles
  const bub = P.holo('#9fd4ff', 0.35)
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.07 + (i % 3) * 0.02, 24), bub)
    m.position.set(-0.55 + i * 0.22, 2.25 + Math.sin(i) * 0.12, 0.15)
    ;(m.userData as Spin).bob = i * 0.7
    g.add(m)
  }
  return g
}

function turbine(P: Palette, h: number, bladeMat?: THREE.Material) {
  const g = new THREE.Group()
  const white = bladeMat ?? P.std('#f2f4f6', 0.4, 0.1)
  const b = new Builder()
  b.cyl(white, h * 0.012, h * 0.022, h, 0, 0, 0, 12)
  b.add(rbox(h * 0.05, h * 0.04, h * 0.11, h * 0.012), white, 0, h, -h * 0.02)
  g.add(b.build())
  const rotor = new THREE.Group()
  rotor.position.set(0, h, h * 0.04)
  for (let i = 0; i < 3; i++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(h * 0.025, h * 0.42, h * 0.006), white)
    bl.geometry.translate(0, h * 0.21, 0)
    bl.rotation.z = (i / 3) * Math.PI * 2
    rotor.add(bl)
  }
  rotor.add(new THREE.Mesh(new THREE.SphereGeometry(h * 0.02, 10, 8), white))
  spin(rotor, 'z', 1.1)
  g.add(rotor)
  return g
}

function solar2016(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const metal = P.std('#a9b1ba', 0.35, 0.8)
  b.block(metal, 0.05, 0.7, 0.05, -0.45, 0, -0.25)
  b.block(metal, 0.05, 0.7, 0.05, 0.45, 0, -0.25)
  b.block(metal, 0.05, 0.25, 0.05, -0.45, 0, 0.35)
  b.block(metal, 0.05, 0.25, 0.05, 0.45, 0, 0.35)
  g.add(b.build())
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.5, 0.035), [metal, metal, metal, metal, P.track(new THREE.MeshStandardMaterial({ map: P.tex(uiTex('cells')), roughness: 0.25, metalness: 0.4 })), metal])
  panel.position.set(0, 0.55, 0.05)
  panel.rotation.x = -1.1
  g.add(panel)
  const t = turbine(P, 1.7)
  t.position.set(0.95, 0, -0.2)
  g.add(t)
  return g
}

/** A small layered neural network: nodes, links and travelling pulses. */
export function network(P: Palette, layers = [4, 6, 6, 3], size = 0.6, color = '#5fe3ff') {
  const g = new THREE.Group()
  const nodes: THREE.Vector3[][] = layers.map((n, li) =>
    Array.from({ length: n }, (_, i) => new THREE.Vector3((li / (layers.length - 1) - 0.5) * size * 1.6, (i / Math.max(1, n - 1) - 0.5) * size, Math.sin(i * 1.7 + li) * size * 0.15)),
  )
  const nodeMat = P.glow(color, 1.8)
  const sph = new THREE.SphereGeometry(size * 0.035, 12, 8)
  const count = nodes.flat().length
  const inst = new THREE.InstancedMesh(sph, nodeMat, count)
  const m = new THREE.Matrix4()
  nodes.flat().forEach((p, i) => inst.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
  g.add(inst)
  const pos: number[] = []
  const prog: number[] = []
  for (let l = 0; l < nodes.length - 1; l++)
    for (const a of nodes[l])
      for (const c of nodes[l + 1]) {
        pos.push(a.x, a.y, a.z, c.x, c.y, c.z)
        prog.push(0, 1)
      }
  const lg = new THREE.BufferGeometry()
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  lg.setAttribute('aT', new THREE.Float32BufferAttribute(prog, 1))
  const lm = P.track(
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } },
      vertexShader: /* glsl */ `attribute float aT; varying float vT; varying float vSeed; void main(){ vT = aT; vSeed = fract(sin(dot(position.xy, vec2(12.9898,78.233)))*43758.5); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */ `uniform float uTime; uniform vec3 uColor; varying float vT; varying float vSeed; void main(){ float p = fract(uTime*0.35 + vSeed); float pulse = smoothstep(0.08, 0., abs(vT - p)); gl_FragColor = vec4(uColor * (0.18 + pulse * 2.2), 0.35 + pulse); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  )
  const lines = new THREE.LineSegments(lg, lm)
  lines.userData.time = true
  g.add(lines)
  return g
}

function network2026(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.cyl(P.std('#1f262e', 0.3, 0.8), 0.25, 0.3, 0.06, 0, 0, 0, 32)
  b.cyl(P.glow('#5fe3ff', 1.2), 0.252, 0.252, 0.01, 0, 0.06, 0, 32)
  g.add(b.build())
  const n = network(P, [3, 5, 5, 2], 0.5)
  n.position.y = 0.45
  spin(n, 'y', 0.25)
  g.add(n)
  return g
}

function scanner2026(P: Palette) {
  const g = new THREE.Group()
  const white = P.std('#eef1f4', 0.35, 0.05)
  const b = new Builder()
  const ring = new THREE.LatheGeometry(
    [
      [0.38, -0.3],
      [0.62, -0.32],
      [0.66, 0],
      [0.62, 0.32],
      [0.38, 0.3],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    48,
  )
  b.add(ring, white, 0, 0.95, 0, 0, Math.PI / 2)
  b.block(white, 0.5, 0.62, 0.7, 0, 0, 0)
  b.block(P.std('#d7dde3', 0.4), 0.42, 0.06, 2.0, 0, 0.62, 0.95)
  b.block(P.std('#9aa6b1', 0.4, 0.5), 0.3, 0.6, 0.3, 0, 0, 1.6)
  b.block(P.std('#5fb3d9', 0.6), 0.4, 0.04, 1.6, 0, 0.68, 1.0)
  g.add(b.build())
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.008, 6, 64), P.glow('#5fe3ff', 2))
  glowRing.position.set(0, 0.95, 0.31)
  g.add(glowRing)
  const s = screen(P, 'scan', 0.5, 0.5)
  s.position.set(0.95, 1.25, 0.6)
  s.rotation.y = -0.5
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.05), P.std('#c0c7cf', 0.3, 0.8))
  stand.position.set(0.95, 0.5, 0.58)
  g.add(s, stand)
  return g
}

function telescope2026(P: Palette) {
  const g = new THREE.Group()
  const gold = P.std('#e2b24a', 0.18, 1, { envMapIntensity: 1.6 })
  const b = new Builder()
  // 18 hexagonal segments: two rings around an empty centre
  const R = 0.16
  const hex = (q: number, r: number) => {
    const x = R * Math.sqrt(3) * (q + r / 2)
    const y = R * 1.5 * r
    b.add(new THREE.CylinderGeometry(R * 0.96, R * 0.96, 0.03, 6), gold, x, 1.25 + y, 0, 0, Math.PI / 2, Math.PI / 6)
  }
  for (let q = -2; q <= 2; q++)
    for (let r = -2; r <= 2; r++) {
      const s = -q - r
      const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s))
      if (d === 1 || d === 2) hex(q, r)
    }
  const black = P.std('#14161a', 0.5, 0.3)
  b.block(black, 0.06, 1.0, 0.06, 0, 0, -0.1)
  for (const a of [0, 2.1, 4.2]) b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 6), black, Math.sin(a) * 0.35, 1.25 + Math.cos(a) * 0.35, 0.38, 0, -Math.cos(a) * 0.5, Math.sin(a) * 0.5)
  b.ball(gold, 0.06, 0, 1.25, 0.78, 12, 1, 1, 0.4)
  // sunshield layers
  const foil = P.std('#c9c3d6', 0.25, 0.9, { side: THREE.DoubleSide })
  for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.9 - i * 0.02, 0.9 - i * 0.02, 0.004, 4), foil, 0, 0.42 + i * 0.05, -0.1, Math.PI / 4, 0, 0, 1.3, 1, 0.8)
  // small Mars probe (hexagonal body, two solar wings)
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 6), gold, 1.1, 0.5, 0.3)
  b.block(P.std('#22355e', 0.3, 0.5), 0.5, 0.01, 0.16, 1.1, 0.5, 0.3)
  b.cyl(P.std('#9aa3ad', 0.3, 0.8), 0.02, 0.02, 0.42, 1.1, 0, 0.3, 8)
  g.add(b.build())
  return g
}

function battery2026(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const metal = P.std('#9aa3ad', 0.35, 0.8)
  const cells = P.track(new THREE.MeshStandardMaterial({ map: P.tex(uiTex('cells')), roughness: 0.25, metalness: 0.5 }))
  for (let i = 0; i < 3; i++) {
    b.block(metal, 0.04, 0.6, 0.04, -1.0 + i * 0.75, 0, -0.3)
    b.add(new THREE.BoxGeometry(0.7, 0.03, 1.0), cells, -1.0 + i * 0.75, 0.75, 0, 0, 0.5)
  }
  b.add(rbox(0.7, 1.5, 0.5, 0.04), P.std('#f1f3f5', 0.35, 0.1), 1.2, 0.75, 0)
  g.add(b.build())
  const d = screen(P, 'battery', 0.3, 0.15)
  d.position.set(1.2, 1.15, 0.255)
  g.add(d)
  const cable = P.std('#26292e', 0.6)
  g.add(new THREE.Mesh(tube([new THREE.Vector3(0.5, 0.6, 0), new THREE.Vector3(0.7, 0.1, 0.2), new THREE.Vector3(0.95, 0.3, 0.1)], 0.02, 16, 6), cable))
  return g
}

function braille2026(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const dark = P.std('#2b2f36', 0.4, 0.3)
  b.add(rbox(0.36, 0.022, 0.1, 0.008), dark, 0, 0.011, 0.18)
  b.add(rbox(0.34, 0.012, 0.23, 0.006), P.std('#b9c0c8', 0.35, 0.7), 0, 0.006, -0.06)
  b.add(new THREE.BoxGeometry(0.34, 0.22, 0.008), P.std('#b9c0c8', 0.35, 0.7), 0, 0.12, -0.17, 0, -0.25)
  for (const x of [-0.3, 0.3]) {
    b.cyl(P.std(x < 0 ? '#ffcf3a' : '#3aa0ff', 0.4), 0.05, 0.055, 0.03, x, 0, 0.12, 24)
    b.cyl(P.std('#2b2f36', 0.5), 0.06, 0.06, 0.012, x, 0, 0.12, 24)
  }
  g.add(b.build())
  const pins = screen(P, 'braille', 0.32, 0.04, 0.9)
  pins.rotation.x = -Math.PI / 2
  pins.position.set(0, 0.0225, 0.18)
  const cap = screen(P, 'captions', 0.31, 0.19)
  cap.position.set(0, 0.124, -0.165)
  cap.rotation.x = -0.25
  g.add(pins, cap)
  return g
}

function laptop2026(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const alu = P.std('#b7bfc8', 0.3, 0.85)
  b.add(rbox(0.32, 0.012, 0.22, 0.006), alu, 0, 0.006, 0)
  b.add(new THREE.BoxGeometry(0.32, 0.21, 0.006), alu, 0, 0.11, -0.115, 0, -0.18)
  g.add(b.build())
  const s = screen(P, 'assistant', 0.3, 0.19)
  s.position.set(0, 0.112, -0.109)
  s.rotation.x = -0.18
  g.add(s)
  const cloud = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 6, 32), P.holo('#7fe3ff', 0.6))
  cloud.position.set(0, 0.33, -0.1)
  ;(cloud.userData as Spin).bob = 0.5
  g.add(cloud)
  return g
}

function clinic2036(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const white = P.std('#f4f6f2', 0.35)
  b.cyl(P.std('#cfd8d2', 0.5), 1.0, 1.05, 0.08, 0, 0, 0, 40)
  b.add(new THREE.CylinderGeometry(1.0, 1.0, 0.06, 40, 1, false, -Math.PI * 0.6, Math.PI * 1.2), white, 0, 2.3, 0)
  b.add(new THREE.CylinderGeometry(0.98, 0.98, 2.2, 40, 1, true, Math.PI * 0.55, Math.PI * 0.9), P.std('#eaf2ee', 0.4, 0, { side: THREE.DoubleSide }), 0, 1.18, 0)
  b.add(rbox(0.6, 0.12, 0.55, 0.05), P.std('#7fbfb0', 0.6), 0, 0.5, 0.15)
  b.block(P.std('#c4ccd4', 0.4, 0.6), 0.08, 0.42, 0.08, 0, 0.08, 0.15)
  b.block(P.std('#9fb0c0', 0.3, 0.6), 0.2, 0.12, 0.12, -0.6, 1.0, -0.4)
  g.add(b.build())
  const s = screen(P, 'health', 0.42, 0.52)
  s.position.set(0.55, 1.3, -0.35)
  s.rotation.y = -0.6
  g.add(s)
  return g
}

/** Imagined miniature city (also scaled up as the 2036 central installation). */
export function city(P: Palette, R = 0.6, detail = 1) {
  const g = new THREE.Group()
  const b = new Builder()
  b.cyl(P.std('#e9e4d8', 0.6), R, R, 0.04, 0, 0, 0, 48)
  const road = P.std('#7c838a', 0.8)
  b.add(new THREE.RingGeometry(R * 0.55, R * 0.62, 48), road, 0, 0.042, 0, 0, -Math.PI / 2)
  b.block(road, R * 1.8, 0.002, R * 0.06, 0, 0.04, 0)
  b.block(road, R * 0.06, 0.002, R * 1.8, 0, 0.04, 0)
  const facade = P.track(new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.6 }))
  const green = P.std('#5f9c55', 0.8)
  const solarM = P.std('#1d3a6e', 0.3, 0.5)
  const n = Math.round(22 * detail)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2
    const r = R * (i % 2 ? 0.32 : 0.78)
    const x = Math.sin(a) * r
    const z = Math.cos(a) * r
    if (Math.abs(x) < R * 0.08 || Math.abs(z) < R * 0.08) continue
    const h = R * (0.08 + ((i * 37) % 9) * 0.03)
    const w = R * 0.09
    b.block(facade, w, h, w, x, 0.04, z, a)
    b.block(green, w * 0.92, R * 0.012, w * 0.92, x, 0.04 + h, z, a)
    if (i % 3 === 0) b.block(solarM, w * 0.7, R * 0.008, w * 0.5, x, 0.04 + h + R * 0.012, z, a)
  }
  // parks and reservoir
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    b.cyl(green, R * 0.06, R * 0.06, R * 0.01, Math.sin(a) * R * 0.92, 0.04, Math.cos(a) * R * 0.92, 12)
    b.ball(P.std('#4c8a45', 0.8), R * 0.03, Math.sin(a) * R * 0.92, 0.04 + R * 0.05, Math.cos(a) * R * 0.92, 8)
  }
  const water = P.std('#3f8fd0', 0.1, 0.2, { transparent: true, opacity: 0.85 })
  b.cyl(water, R * 0.12, R * 0.12, R * 0.02, -R * 0.2, 0.04, R * 0.22, 24)
  g.add(b.build())
  const water2 = g.children[0]
  water2.name = 'cityStatic'
  // tram on the ring road
  const tram = new THREE.Group()
  const car = new THREE.Mesh(rbox(R * 0.16, R * 0.05, R * 0.05, R * 0.015), P.std('#e04f3b', 0.4, 0.2))
  car.position.set(R * 0.585, 0.07, 0)
  tram.add(car)
  spin(tram, 'y', 0.35)
  tram.name = 'tram'
  g.add(tram)
  // wind turbines + solar farm
  for (let i = 0; i < 3; i++) {
    const t = turbine(P, R * 0.4)
    t.position.set(-R * 0.75 + i * R * 0.12, 0.04, -R * 0.5)
    t.name = 'wind'
    g.add(t)
  }
  return g
}

function tablet2036(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.add(new THREE.BoxGeometry(0.05, 0.02, 0.22), P.std('#c8b28a', 0.6), 0, 0.01, 0)
  b.add(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 8), P.std('#b0b6bc', 0.3, 0.8), 0, 0.1, -0.03, 0, -0.35)
  b.add(rbox(0.34, 0.24, 0.006, 0.01), P.std('#20262c', 0.4, 0.3), 0, 0.24, 0.0, 0, -0.35)
  g.add(b.build())
  const s = screen(P, 'lesson', 0.32, 0.225)
  s.position.set(0, 0.241, 0.0045)
  s.rotation.x = -0.35
  g.add(s)
  return g
}

function robot2036(P: Palette) {
  const g = new THREE.Group()
  const white = P.std('#f3f4f2', 0.35, 0.05)
  const b = new Builder()
  b.add(new THREE.CapsuleGeometry(0.22, 0.55, 6, 20), white, 0, 0.62, 0)
  b.cyl(P.std('#3a3f46', 0.5), 0.25, 0.26, 0.12, 0, 0, 0, 24)
  b.ball(white, 0.17, 0, 1.25, 0, 20)
  b.add(new THREE.CapsuleGeometry(0.045, 0.32, 4, 10), white, 0.27, 0.85, 0.12, 0, -0.9, 0.2)
  b.cyl(P.std('#d8a46a', 0.5), 0.04, 0.035, 0.08, 0.36, 0.72, 0.36, 16)
  g.add(b.build())
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), P.glow('#7fe9d8', 1.4))
  face.position.set(0, 1.27, 0.16)
  const eyes = P.glow('#ffffff', 2)
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.CircleGeometry(0.016, 16), eyes)
    e.position.set(s * 0.04, 1.29, 0.171)
    g.add(e)
  }
  g.add(face)
  return g
}

function water2036(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  const white = P.std('#eef1f2', 0.4, 0.1)
  b.block(white, 1.4, 0.9, 0.8, 0, 0, 0)
  const cells = P.track(new THREE.MeshStandardMaterial({ map: P.tex(uiTex('cells')), roughness: 0.25, metalness: 0.5 }))
  b.add(new THREE.BoxGeometry(1.5, 0.03, 0.9), cells, 0, 1.0, 0, 0, 0.15)
  const glass = P.glass('#d8f0ff', 0.25)
  const water = P.std('#2f8fd8', 0.1, 0.1, { transparent: true, opacity: 0.8 })
  for (const x of [-0.95, -0.65]) {
    b.cyl(glass, 0.13, 0.13, 0.9, x, 0, 0.1, 24)
    b.cyl(water, 0.12, 0.12, 0.6, x, 0.01, 0.1, 24)
  }
  b.add(new THREE.TorusGeometry(0.3, 0.025, 8, 24, Math.PI), P.std('#9aa6b1', 0.3, 0.8), 0.5, 0.9, 0.42)
  b.block(P.std('#7a8794', 0.3, 0.7), 0.03, 1.4, 0.03, 0.95, 0, -0.3)
  b.block(P.std('#7a8794', 0.3, 0.7), 0.03, 1.4, 0.03, 1.55, 0, -0.3)
  g.add(b.build())
  // fog net (fine mesh)
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.9),
    P.track(
      new THREE.MeshStandardMaterial({
        map: P.tex(
          (() => {
            const c = document.createElement('canvas')
            c.width = c.height = 128
            const x = c.getContext('2d')!
            x.strokeStyle = 'rgba(40,60,70,0.9)'
            for (let i = 0; i < 128; i += 8) {
              x.beginPath()
              x.moveTo(i, 0)
              x.lineTo(i, 128)
              x.moveTo(0, i)
              x.lineTo(128, i)
              x.stroke()
            }
            return new THREE.CanvasTexture(c)
          })(),
        ),
        transparent: true,
        alphaTest: 0.3,
        side: THREE.DoubleSide,
      }),
    ),
  )
  net.position.set(1.25, 0.95, -0.3)
  g.add(net)
  return g
}

function pavilion(P: Palette, color: string) {
  const b = new Builder()
  b.cyl(P.std('#f3efe6', 0.4), 0.55, 0.6, 0.12, 0, 0, 0, 40)
  b.cyl(P.std('#d4b477', 0.25, 1), 0.555, 0.555, 0.02, 0, 0.12, 0, 40)
  b.add(new THREE.TorusGeometry(0.5, 0.01, 6, 48), P.glow(color, 1.8), 0, 0.14, 0, 0, Math.PI / 2)
  return b.build()
}

function health2046(P: Palette) {
  const g = new THREE.Group()
  g.add(pavilion(P, '#ff8fa0'))
  const helix = new THREE.Group()
  const a = P.glow('#ff9fb0', 1.6)
  const c = P.glow('#8fe9ff', 1.6)
  const s = new THREE.SphereGeometry(0.025, 10, 8)
  for (let i = 0; i < 26; i++) {
    const t = i * 0.42
    const y = i * 0.04
    const p1 = new THREE.Mesh(s, a)
    p1.position.set(Math.cos(t) * 0.18, y, Math.sin(t) * 0.18)
    const p2 = new THREE.Mesh(s, c)
    p2.position.set(-Math.cos(t) * 0.18, y, -Math.sin(t) * 0.18)
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.36, 4), P.holo('#ffffff', 0.35))
    bar.position.set(0, y, 0)
    bar.rotation.set(0, -t, Math.PI / 2)
    helix.add(p1, p2, bar)
  }
  helix.position.y = 0.45
  spin(helix, 'y', 0.4)
  g.add(helix)
  return g
}

function education2046(P: Palette) {
  const g = new THREE.Group()
  g.add(pavilion(P, '#9fe0ff'))
  const pageMat = P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('pages')), transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }))
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), pageMat)
    const a = -0.9 + i * 0.3
    p.position.set(Math.sin(a) * 0.35, 0.75 + Math.abs(i - 3) * 0.03, Math.cos(a) * 0.1 - 0.1)
    p.rotation.y = -a * 0.8
    ;(p.userData as Spin).bob = i * 0.6
    g.add(p)
  }
  return g
}

function energy2046(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.add(new THREE.CylinderGeometry(0.7, 0.72, 0.06, 40, 1, false, 0, Math.PI), P.std('#e3c48c', 0.85), 0, 0.03, 0)
  b.add(new THREE.CylinderGeometry(0.7, 0.72, 0.05, 40, 1, false, Math.PI, Math.PI), P.std('#3f7fb8', 0.15, 0.2), 0, 0.025, 0)
  const sail = P.std('#f6f2e8', 0.3, 0.3, { side: THREE.DoubleSide })
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.CylinderGeometry(0.18, 0.18, 0.28, 16, 1, true, 0, Math.PI * 0.5)
    b.add(geo, sail, -0.45 + (i % 3) * 0.18, 0.2, 0.15 + Math.floor(i / 3) * 0.2, 0.6)
  }
  for (let i = 0; i < 3; i++) b.block(P.std('#f1ece2', 0.5), 0.06, 0.12 + i * 0.05, 0.06, 0.25 + i * 0.08, 0.06, 0.25)
  g.add(b.build())
  for (let i = 0; i < 3; i++) {
    const t = turbine(P, 0.32)
    t.position.set(-0.3 + i * 0.25, 0.05, -0.45)
    g.add(t)
  }
  const line = new THREE.Mesh(tube([new THREE.Vector3(-0.4, 0.08, 0.2), new THREE.Vector3(0, 0.12, 0.1), new THREE.Vector3(0.3, 0.1, 0.25)], 0.006, 20, 4), P.glow('#7fe9ff', 2))
  g.add(line)
  return g
}

function space2046(P: Palette) {
  const g = new THREE.Group()
  const b = new Builder()
  b.cyl(P.std('#8d8f93', 0.95), 0.65, 0.7, 0.08, 0, 0, 0, 40)
  const dome = P.std('#f1f2f4', 0.35, 0.2)
  for (const [x, z, r] of [
    [0, 0, 0.18],
    [0.28, 0.12, 0.11],
    [-0.25, 0.15, 0.12],
  ])
    b.add(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), dome, x, 0.08, z)
  b.block(P.std('#1d3a6e', 0.3, 0.5), 0.3, 0.01, 0.12, 0.2, 0.2, -0.32, 0.3)
  b.block(P.std('#c9ccd0', 0.4, 0.7), 0.12, 0.05, 0.08, -0.3, 0.08, -0.2)
  g.add(b.build())
  const mars = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), P.holo('#ff8a5c', 0.55))
  mars.position.set(0, 0.85, 0)
  spin(mars, 'y', 0.3)
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.004, 4, 64), P.holo('#ffd2b0', 0.6))
  orbit.position.copy(mars.position)
  orbit.rotation.x = Math.PI / 2.3
  g.add(mars, orbit)
  return g
}

function humanity2046(P: Palette) {
  const g = new THREE.Group()
  g.add(pavilion(P, '#ffd27a'))
  const earth = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), P.holo('#7fd4ff', 0.75))
  earth.position.y = 0.4
  spin(earth, 'y', 0.3)
  g.add(earth)
  const cols = ['#ffb37a', '#7fd4ff', '#b9f27a', '#ff8fb0', '#d9b0ff', '#ffe27a', '#7affd9', '#ffa07a']
  cols.forEach((c, i) => {
    const a = (i / cols.length) * Math.PI * 2
    const m = P.holo(c, 0.75)
    const fig = new THREE.Group()
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.22, 4, 8), m)
    body.position.y = 0.27
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), m)
    head.position.y = 0.45
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 4), m)
    arm.position.y = 0.33
    arm.rotation.z = Math.PI / 2
    fig.add(body, head, arm)
    fig.position.set(Math.sin(a) * 0.38, 0.12, Math.cos(a) * 0.38)
    fig.rotation.y = a + Math.PI / 2
    g.add(fig)
  })
  return g
}

const BUILDERS: Record<ModelId, (P: Palette) => THREE.Group> = {
  phone2006,
  workstation2006: (P) => workstation2006(P),
  media2006,
  books2006,
  smartphone2016: (P) => smartphone(P, 2016),
  servers2016,
  social2016,
  solar2016,
  network2026,
  scanner2026,
  telescope2026,
  battery2026,
  braille2026,
  smartphone2026: (P) => smartphone(P, 2026),
  laptop2026,
  clinic2036,
  city2036: (P) => city(P, 0.6, 1),
  tablet2036,
  robot2036,
  water2036,
  health2046,
  education2046,
  energy2046,
  space2046,
  humanity2046,
  ...THEME_BUILDERS,
}

/** How large to show a model on a plinth or comparison stage (small objects are enlarged). */
export const DISPLAY_SCALE: Partial<Record<ModelId, number>> = {
  phone2006: 3.2,
  smartphone2016: 2.6,
  smartphone2026: 2.5,
  media2006: 1.6,
  books2006: 1.4,
  braille2026: 1.6,
  laptop2026: 1.7,
  tablet2036: 1.6,
  network2026: 1,
  health2046: 1,
  education2046: 1,
  humanity2046: 1,
  energy2046: 1,
  space2046: 1,
  city2036: 1,
  ...THEME_DISPLAY_SCALE,
}

export function buildModel(id: ModelId, P: Palette, opts: { screen?: THREE.Texture } = {}) {
  if (id === 'workstation2006') return workstation2006(P, opts.screen)
  return BUILDERS[id](P)
}

/** Collect animated nodes once, then call the returned function every frame. */
export function modelAnimator(root: THREE.Object3D) {
  const spins: { o: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }[] = []
  const bobs: { o: THREE.Object3D; phase: number; y: number }[] = []
  const timed: THREE.ShaderMaterial[] = []
  const blink: THREE.MeshStandardMaterial[] = []
  root.traverse((o) => {
    const u = o.userData as Spin & { time?: boolean; blink?: boolean }
    if (u.spin) spins.push({ o, axis: u.spin[0], speed: u.spin[1] })
    if (u.bob !== undefined) bobs.push({ o, phase: u.bob, y: o.position.y })
    if (u.time) timed.push((o as THREE.Mesh).material as THREE.ShaderMaterial)
    if (u.blink) blink.push((o as THREE.Mesh).material as THREE.MeshStandardMaterial)
  })
  return (t: number, d: number, motion = 1) => {
    for (const s of spins) s.o.rotation[s.axis] += s.speed * d * motion
    for (const b of bobs) b.o.position.y = b.y + Math.sin(t * 0.8 + b.phase) * 0.03 * motion
    for (const m of timed) m.uniforms.uTime.value = t
    for (const m of blink) m.emissiveIntensity = 0.75 + 0.25 * Math.sin(t * 7.3) * Math.sin(t * 3.1)
  }
}
