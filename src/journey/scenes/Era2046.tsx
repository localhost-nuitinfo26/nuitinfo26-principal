import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { earthFrag, earthVert, landMask } from '../../atrium/earth'
import { director } from '../../state/director'
import { journeyRuntime as rt, useJourney } from '../../state/journey'
import { useStore } from '../../state/store'
import { JOURNEY_UI } from '../content/strings'
import type { Priority } from '../content/types'
import { journeyFlow } from '../flow'
import { Builder, tube } from '../kit/builder'
import type { Palette } from '../kit/palette'
import { canvasTex, FONT, rand, tileTex } from '../kit/textures'
import { uiTex } from '../models/screens'
import { arcWall, flowMat, leafTex, rippleNormalTex, roundRect, SkyDome, slab, solarTex, Trees, turbine, useTurbines, uvScale } from './common'
import { clickable, noCast, nourSpeaking, PlaceReady, Sign, Station, TimeDoor, useBuilt, usePalette, usePlaceLayout } from './kit'

/**
 * 2046 — The World We Could Build (imagined scenario), the climax of the
 * journey. A golden-hour plaza (≈ 55 × 50 m walkable, inside gardens, pools,
 * skywalks and a dramatic skyline): from the arrival gateway a clear axis
 * leads past the final narrative platform to the Tree of Humanity, whose six
 * branches answer the visitor's priorities. Around it stand four pavilions —
 * future health, global knowledge, future energy and space — and, at the far
 * end, a colonnade of arches holding the portal back to the Grand Atrium.
 */
const TREE = { x: 0, z: -24 }
const PLAT_R = 7.2
const PLAT_H = 0.25
const NARR = { x: 0, z: -11 }
const BACK_Z = -45.6
const HEALTH = { x: -21, z: -13 }
const KNOW = { x: -21, z: -35 }
const POWER = { x: 21, z: -13 }
const VOYAGE = { x: 21, z: -35 }
const SUN = { dir: [-10, 9, -16] as [number, number, number], color: '#ffd59a' }
const deg = (d: number) => (d * Math.PI) / 180
/** The six branches of the Tree, one per priority (angle measured from the arrival axis). */
const BRANCHES: { p: Priority; a: number }[] = [
  { p: 'health', a: deg(-30) },
  { p: 'education', a: deg(30) },
  { p: 'environment', a: deg(90) },
  { p: 'science', a: deg(150) },
  { p: 'peace', a: deg(210) },
  { p: 'accessibility', a: deg(270) },
]
const rbox = (w: number, h: number, d: number, r: number, s = 2) => new RoundedBoxGeometry(w, h, d, s, r)
const since = (name: string) => performance.now() / 1000 - (rt.demos[name] ?? -1e9)
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/* ------------------------------------------------------------------ */
/* materials and textures                                               */

/** Light travelling along a tube (u = along): restrained glow, then a fill that advances. */
function energyMat(P: Palette, color: string) {
  return P.track(
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uFill: { value: -0.1 }, uOn: { value: 0 }, uBase: { value: 0.16 }, uColor: { value: new THREE.Color(color) } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */ `uniform float uTime, uFill, uOn, uBase; uniform vec3 uColor; varying vec2 vUv;
        void main(){
          float lit = 1. - smoothstep(uFill - .05, uFill + .02, vUv.x);
          float d = fract(vUv.x * 9. - uTime * .7);
          float pulse = smoothstep(0., .12, d) * smoothstep(.5, .2, d);
          float k = uBase + lit * uOn * (.6 + pulse * 1.4);
          gl_FragColor = vec4(uColor * k, min(1., k));
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  )
}

function dotTex() {
  return canvasTex(64, 64, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.35, 'rgba(255,255,255,0.5)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
  })
}

/** 4 × 4 symbols of human knowledge for the floating fragments. */
function glyphAtlas() {
  return canvasTex(512, 512, (ctx) => {
    const S = 128
    ctx.clearRect(0, 0, 512, 512)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    const glyphs = ['∑', 'π', 'λ', '∞', 'Ω', 'ع', 'A', '文']
    glyphs.forEach((gl, i) => {
      ctx.font = `600 80px ${FONT.serif}`
      ctx.fillText(gl, (i % 4) * S + S / 2, Math.floor(i / 4) * S + S / 2 + 4)
    })
    const cell = (i: number, draw: (cx: number, cy: number) => void) => {
      const c = i + 8
      ctx.beginPath()
      draw((c % 4) * S + S / 2, Math.floor(c / 4) * S + S / 2)
    }
    cell(0, (x, y) => {
      // double helix
      for (let k = 0; k <= 40; k++) {
        const t = k / 40
        const yy = y - 44 + t * 88
        ctx.lineTo(x + Math.sin(t * Math.PI * 3) * 26, yy)
      }
      ctx.stroke()
      ctx.beginPath()
      for (let k = 0; k <= 40; k++) {
        const t = k / 40
        ctx.lineTo(x - Math.sin(t * Math.PI * 3) * 26, y - 44 + t * 88)
      }
      ctx.stroke()
    })
    cell(1, (x, y) => {
      // atom
      for (const r of [0, Math.PI / 3, -Math.PI / 3]) {
        ctx.beginPath()
        ctx.ellipse(x, y, 46, 16, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(x, y, 9, 0, Math.PI * 2)
      ctx.fill()
    })
    cell(2, (x, y) => {
      // leaf
      ctx.ellipse(x, y, 44, 22, -0.7, 0, Math.PI * 2)
      ctx.fill()
    })
    cell(3, (x, y) => {
      // open book
      ctx.moveTo(x, y - 26)
      ctx.lineTo(x - 46, y - 34)
      ctx.lineTo(x - 46, y + 30)
      ctx.lineTo(x, y + 38)
      ctx.lineTo(x + 46, y + 30)
      ctx.lineTo(x + 46, y - 34)
      ctx.closePath()
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x, y - 26)
      ctx.lineTo(x, y + 38)
      ctx.stroke()
    })
    cell(4, (x, y) => {
      // globe
      ctx.arc(x, y, 42, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(x, y, 18, 42, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x - 42, y)
      ctx.lineTo(x + 42, y)
      ctx.stroke()
    })
    cell(5, (x, y) => {
      // star
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 18 : 46
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      }
      ctx.closePath()
      ctx.fill()
    })
    cell(6, (x, y) => {
      // heart (care)
      ctx.moveTo(x, y + 36)
      ctx.bezierCurveTo(x - 60, y - 6, x - 26, y - 52, x, y - 18)
      ctx.bezierCurveTo(x + 26, y - 52, x + 60, y - 6, x, y + 36)
      ctx.fill()
    })
    cell(7, (x, y) => {
      // hands joined (cooperation): two arcs
      ctx.arc(x - 16, y, 30, -Math.PI / 2, Math.PI / 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x + 16, y, 30, Math.PI / 2, Math.PI * 1.5)
      ctx.stroke()
    })
  })
}

/** Greetings in many languages for the knowledge ring. */
function greetingsTex() {
  return canvasTex(2048, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#ffe6b0'
    ctx.font = `600 54px ${FONT.sans}`
    ctx.textBaseline = 'middle'
    const words = ['Hello', 'Bonjour', 'مرحبا', 'Hola', 'Olá', 'Jambo', 'Merhaba', 'Salam', 'Ciao', 'Hallo', 'Sannu', 'Dia duit']
    let x = 20
    for (const wd of words) {
      ctx.fillText(wd, x, h / 2)
      x += ctx.measureText(wd).width + 36
      ctx.fillText('·', x - 24, h / 2)
    }
  })
}

function starsTex() {
  const r = rand(91)
  return canvasTex(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#060a1e')
    g.addColorStop(1, '#1a2450')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`
      ctx.fillRect(r() * w, r() * h, r() < 0.1 ? 2 : 1, r() < 0.1 ? 2 : 1)
    }
    ctx.fillStyle = '#c96a3c'
    ctx.beginPath()
    ctx.arc(w * 0.78, h * 0.3, 34, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d9d4c8'
    ctx.beginPath()
    ctx.arc(w * 0.2, h * 0.24, 22, 0, Math.PI * 2)
    ctx.fill()
  })
}

function starsMat(P: Palette) {
  const t = P.tex(starsTex())
  return P.std('#202840', 0.9, 0, { map: t, emissiveMap: t, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.1, side: THREE.DoubleSide })
}

type Mats = ReturnType<typeof plazaMats>

function plazaMats(P: Palette) {
  const stone = P.tex(tileTex('stone', 12))
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping
  const grass = P.tex(tileTex('grass', 6))
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping
  const ripple = P.tex(rippleNormalTex())
  return {
    stone: noCast(P.std('#d6c8ac', 0.8, 0, { map: stone })),
    axis: noCast(P.std('#e6d9bd', 0.6, 0.05)),
    grass: noCast(P.std('#b9c79a', 0.95, 0, { map: grass })),
    dais: noCast(P.std('#e3d6b8', 0.55, 0.05)),
    basin: noCast(P.std('#2c5a6e', 0.6)),
    ivory: P.std('#eadfca', 0.5, 0.05),
    ivory2: P.std('#eadfca', 0.5, 0.05, { side: THREE.DoubleSide }),
    pearl: P.std('#f2ece0', 0.35, 0.1, { side: THREE.DoubleSide }),
    gold: P.std('#d8b26a', 0.28, 1),
    bronze: P.std('#8c7458', 0.38, 0.85),
    titanium: P.std('#9aa2aa', 0.3, 0.85),
    glass: P.glass('#e8f4f8', 0.18),
    green: P.std('#ffffff', 0.9, 0, { map: P.tex(leafTex(21)) }),
    greenDS: P.std('#ffffff', 0.9, 0, { map: P.tex(leafTex(23)), side: THREE.DoubleSide }),
    solar: P.std('#fff0c8', 0.3, 0.45, { map: P.tex(solarTex()), side: THREE.DoubleSide, emissive: new THREE.Color('#5a4318'), emissiveIntensity: 0.4 }),
    water: P.std('#3f8fae', 0.05, 0.35, { normalMap: ripple, normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 1.5 }),
    soil: P.std('#5a4330', 0.95),
    wood: P.std('#a8774a', 0.6),
    lantern: noCast(P.glow('#ffe2a8', 1.6)),
    cyan: noCast(P.glow('#8ff0ff', 1.5)),
    stars: noCast(starsMat(P)),
    ripple,
  }
}

/* ------------------------------------------------------------------ */
/* the plaza (static, merged per material)                              */

/** A parabolic arch from two tapering halves (centre cx, plane z). */
function parabola(b: Builder, mat: THREE.Material, cx: number, z: number, S: number, Hh: number, r: number, taper = 0.5) {
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 14 }, (_, i) => {
      const x = s * S * (1 - i / 13)
      return V(cx + x, Hh * (1 - (x / S) ** 2), z)
    })
    b.add(tube(pts, r, 36, 12, taper), mat)
  }
}

/** A quarter-ring reflecting pool around (cx, cz) between radii r0..r1 and angles a0..a1. */
function sectorPool(b: Builder, M: Mats, cx: number, cz: number, r0: number, r1: number, a0: number, a1: number) {
  const seg = 20
  const ring = () => new THREE.RingGeometry(r0, r1, seg, 1, a0 - Math.PI / 2, a1 - a0)
  b.add(uvScale(ring(), 4, 4), M.water, cx, 0.24, cz, 0, -Math.PI / 2)
  b.add(ring(), M.basin, cx, 0.02, cz, 0, -Math.PI / 2)
  for (const r of [r0, r1]) b.add(new THREE.CylinderGeometry(r, r, 0.34, seg, 1, true, a0, a1 - a0), M.ivory2, cx, 0.17, cz)
  for (const r of [r0 - 0.09, r1 + 0.09]) b.add(new THREE.RingGeometry(r - 0.09, r + 0.09, seg, 1, a0 - Math.PI / 2, a1 - a0), M.ivory, cx, 0.341, cz, 0, -Math.PI / 2)
  for (const a of [a0, a1]) b.add(new THREE.BoxGeometry(r1 - r0 + 0.2, 0.34, 0.18), M.ivory, cx + Math.sin(a) * (r0 + r1) / 2, 0.17, cz + Math.cos(a) * (r0 + r1) / 2, a - Math.PI / 2)
  const n = 4
  const rm = (r0 + r1) / 2
  for (let k = 0; k < n; k++) {
    const am = a0 + ((a1 - a0) * (k + 0.5)) / n
    b.collideBox(cx + Math.sin(am) * rm, cz + Math.cos(am) * rm, rm * ((a1 - a0) / n) * 1.08, r1 - r0 + 0.35, am)
  }
}

function lantern(b: Builder, M: Mats, x: number, z: number, h = 3.2) {
  b.cyl(M.bronze, 0.04, 0.06, h, x, 0, z, 10)
  b.add(new THREE.TorusGeometry(0.2, 0.02, 6, 20), M.gold, x, h + 0.2, z, 0, Math.PI / 2)
  b.ball(M.lantern, 0.13, x, h + 0.2, z, 12)
  b.collideCircle(x, z, 0.16)
}

function bench(b: Builder, M: Mats, x: number, z: number, yaw: number, len = 2) {
  b.add(rbox(len, 0.1, 0.5, 0.04), M.wood, x, 0.45, z, yaw)
  b.add(slab(roundRect(len * 0.85, 0.42, 0.18), 0.4, 3), M.ivory, x, 0, z, yaw)
  b.collideBox(x, z, len, 0.6, yaw)
}

function arrivalGate(b: Builder, M: Mats) {
  parabola(b, M.ivory, 0, 1.6, 7.6, 16, 0.75, 0.45)
  parabola(b, M.gold, 0, 1.95, 6.0, 13.2, 0.14, 0.7)
  for (const s of [-1, 1]) {
    b.add(slab(roundRect(2.0, 2.0, 0.5), 0.6, 4), M.ivory, s * 7.6, 0, 1.6)
    b.collideCircle(s * 7.6, 1.6, 1.15)
  }
  // a curved, planted wall behind the corridor door
  b.add(new THREE.CylinderGeometry(6.4, 6.4, 5.0, 36, 1, true, Math.PI - 0.64, 1.28), M.ivory, 0, 2.5, 12.0)
  for (const [a0, a1] of [
    [Math.PI - 0.62, Math.PI - 0.24],
    [Math.PI + 0.24, Math.PI + 0.62],
  ])
    b.add(new THREE.CylinderGeometry(6.37, 6.37, 3.6, 16, 1, true, a0, a1 - a0), M.greenDS, 0, 2.3, 12.0)
  b.collideBox(0, 6.1, 8.0, 0.6)
  // the axis: a lighter stone path from the gate to the Tree
  b.add(uvScale(new THREE.PlaneGeometry(4.2, 36), 1, 8), M.axis, 0, 0.006, -12.5, 0, -Math.PI / 2)
}

function treePlatform(b: Builder, M: Mats) {
  const { x, z } = TREE
  b.cyl(M.dais, PLAT_R, PLAT_R + 0.1, PLAT_H, x, 0, z, 96)
  for (const [r0, r1] of [
    [PLAT_R - 0.32, PLAT_R - 0.22],
    [5.4, 5.48],
    [2.3, 2.38],
  ])
    b.add(new THREE.RingGeometry(r0, r1, 96), M.gold, x, PLAT_H + 0.003, z, 0, -Math.PI / 2)
  for (const { a } of BRANCHES) b.add(new THREE.BoxGeometry(0.06, 0.008, 4.4), M.gold, x + Math.sin(a) * 4.6, PLAT_H + 0.004, z + Math.cos(a) * 4.6, a)
  b.collideCircle(x, z, 1.75)
  // the final narrative platform on the axis
  b.cyl(M.dais, 3.0, 3.1, 0.14, NARR.x, 0, NARR.z, 64)
  b.add(new THREE.RingGeometry(2.7, 2.78, 64), M.gold, NARR.x, 0.143, NARR.z, 0, -Math.PI / 2)
  b.add(new THREE.CircleGeometry(0.5, 32), M.gold, NARR.x, 0.143, NARR.z, 0, -Math.PI / 2)
  // the priorities terminal (screen added in the scene)
  b.add(rbox(0.74, 1.0, 0.5, 0.05), M.ivory, 3.2, 0.5, -16.6, -0.35)
  b.add(rbox(0.78, 0.06, 0.52, 0.02), M.bronze, 3.2, 1.03, -16.58, -0.35, -0.6)
  b.collideCircle(3.2, -16.6, 0.5)
}

function pools(b: Builder, M: Mats) {
  for (const s of [-1, 1])
    for (const [a0, a1] of [
      [16, 48],
      [74, 106],
      [132, 164],
    ]) {
      const A0 = s > 0 ? deg(a0) : -deg(a1)
      const A1 = s > 0 ? deg(a1) : -deg(a0)
      sectorPool(b, M, TREE.x, TREE.z, 9.4, 12.4, A0, A1)
    }
}

/** Future health: a lotus of eight petals around a healing garden. */
function healthPavilion(b: Builder, M: Mats) {
  const { x, z } = HEALTH
  b.cyl(M.dais, 5.6, 5.7, 0.14, x, 0, z, 64)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    if (Math.abs(Math.sin(a) - 1) < 0.2) continue // the entrance faces the plaza (+x)
    const px = x + Math.sin(a) * 3.5
    const pz = z + Math.cos(a) * 3.5
    b.add(new THREE.SphereGeometry(1, 20, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2), M.pearl, px, 0.1, pz, a + Math.PI, -0.32, 0, 1.7, 4.6, 2.4)
    b.add(new THREE.TorusGeometry(1.7, 0.03, 4, 24, Math.PI), M.gold, px, 0.12, pz, a + Math.PI / 2, 0, 0, 1, 1, 1)
    b.collideCircle(px, pz, 1.0)
  }
  // healing garden ring and the hologram pedestal
  b.add(new THREE.TorusGeometry(2.0, 0.28, 8, 48), M.green, x, 0.2, z, 0, Math.PI / 2, 0, 1, 1, 0.6)
  b.cyl(M.ivory, 0.75, 0.85, 0.5, x, 0.14, z, 40, true)
  b.add(new THREE.RingGeometry(0.55, 0.62, 40), M.cyan, x, 0.645, z, 0, -Math.PI / 2)
  b.add(rbox(0.8, 1.45, 0.16, 0.05), M.ivory, x + 3.0, 0.8, z - 1.8, Math.PI / 2)
  b.collideCircle(x + 3.0, z - 1.8, 0.5)
}

/** Global knowledge: a rotunda of columns around a holographic globe and learning stations. */
function knowledgePavilion(b: Builder, M: Mats) {
  const { x, z } = KNOW
  b.cyl(M.dais, 6.0, 6.1, 0.14, x, 0, z, 64)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    if (Math.sin(a) > 0.82) continue
    b.cyl(M.ivory, 0.13, 0.17, 5.2, x + Math.sin(a) * 5.4, 0.14, z + Math.cos(a) * 5.4, 12, true)
  }
  const prof = [
    [4.6, 5.3],
    [5.7, 5.55],
    [6.3, 5.35],
    [6.2, 5.2],
    [5.5, 5.28],
    [4.6, 5.18],
    [4.6, 5.3],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  b.add(new THREE.LatheGeometry(prof, 64), M.ivory2, x, 0, z)
  b.add(new THREE.TorusGeometry(4.6, 0.05, 6, 80), M.gold, x, 5.24, z, 0, Math.PI / 2)
  // globe pedestal and console, three learning desks with stools
  b.cyl(M.titanium, 0.6, 0.75, 0.9, x, 0.14, z, 32, true)
  b.add(new THREE.RingGeometry(0.42, 0.5, 40), M.cyan, x, 1.045, z, 0, -Math.PI / 2)
  b.add(rbox(0.8, 1.45, 0.16, 0.05), M.ivory, x + 2.6, 0.8, z - 1.8, Math.PI / 2)
  b.collideCircle(x + 2.6, z - 1.8, 0.5)
  for (const a of [deg(200), deg(250), deg(300)]) {
    const dx = x + Math.sin(a) * 3.6
    const dz = z + Math.cos(a) * 3.6
    b.add(rbox(1.3, 0.06, 0.6, 0.02), M.wood, dx, 0.8, dz, a)
    b.cyl(M.titanium, 0.04, 0.06, 0.66, dx, 0.14, dz, 10)
    b.add(rbox(0.7, 0.42, 0.03, 0.01), M.bronze, dx + Math.sin(a) * 0.18, 1.06, dz + Math.cos(a) * 0.18, a, -0.25)
    b.cyl(M.ivory, 0.18, 0.15, 0.46, dx - Math.sin(a) * 0.7, 0.14, dz - Math.cos(a) * 0.7, 16)
    b.collideCircle(dx, dz, 0.8)
  }
}

/** Future energy (speculative concepts): solar sails, storage crystals, a ring of light. */
function powerPavilion(b: Builder, M: Mats) {
  const { x, z } = POWER
  b.cyl(M.dais, 5.6, 5.7, 0.14, x, 0, z, 64)
  for (let i = 0; i < 3; i++) {
    const a = deg(40 + i * 120)
    const mx = x + Math.sin(a) * 3.8
    const mz = z + Math.cos(a) * 3.8
    b.cyl(M.ivory, 0.08, 0.13, 6.6, mx, 0.14, mz, 12, true)
    const sail = new THREE.BufferGeometry()
    sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 6.4, 0, 0, 1.8, 0, -3.2, 2.6, 0.6], 3))
    sail.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 1, 0.5, 0, 0, 0.2], 2))
    sail.computeVertexNormals()
    b.add(sail, M.solar, mx, 0.14, mz, a + Math.PI / 2)
    b.add(tube([V(mx, 6.7, mz), V(x, 2.0, z)], 0.008, 4, 4), M.gold)
  }
  b.add(new THREE.RingGeometry(2.3, 2.42, 64), M.gold, x, 0.145, z, 0, -Math.PI / 2)
  b.add(rbox(0.8, 1.45, 0.16, 0.05), M.ivory, x - 3.0, 0.8, z - 1.8, -Math.PI / 2)
  b.collideCircle(x - 3.0, z - 1.8, 0.5)
  b.collideCircle(x, z, 1.4)
}

/** Space: an observation deck under a star mural, with a projector for the spacecraft model. */
function voyagePavilion(b: Builder, M: Mats) {
  const { x, z } = VOYAGE
  b.cyl(M.dais, 6.0, 6.1, 0.14, x, 0, z, 64)
  b.add(new THREE.CylinderGeometry(6.2, 6.2, 5.6, 40, 1, true, deg(20), deg(140)), M.stars, x, 2.94, z)
  b.add(new THREE.CylinderGeometry(6.32, 6.32, 5.8, 40, 1, true, deg(20), deg(140)), M.ivory2, x, 2.9, z)
  b.add(new THREE.TorusGeometry(6.26, 0.06, 6, 40, deg(140)), M.gold, x, 5.8, z, deg(20) - Math.PI / 2, Math.PI / 2)
  arcWall(b, M.ivory2, x, z, 6.32, deg(20), deg(160), 0.01, 0, true)
  b.cyl(M.titanium, 1.1, 1.25, 0.35, x, 0.14, z, 40, true)
  b.add(new THREE.RingGeometry(0.7, 0.85, 48), M.cyan, x, 0.495, z, 0, -Math.PI / 2)
  // a telescope on its mount
  b.cyl(M.titanium, 0.08, 0.14, 1.1, x + 2.6, 0.14, z + 2.4, 12)
  b.add(new THREE.CylinderGeometry(0.16, 0.2, 1.6, 16), M.ivory, x + 2.6, 1.55, z + 2.4, 0.8, 0.9)
  b.collideCircle(x + 2.6, z + 2.4, 0.5)
  b.add(rbox(0.8, 1.45, 0.16, 0.05), M.ivory, x - 2.6, 0.8, z - 1.8, -Math.PI / 2)
  b.collideCircle(x - 2.6, z - 1.8, 0.5)
}

/** Elevated walkways linking the pavilions on each side (seen from the plaza). */
function skywalks(b: Builder, M: Mats) {
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([V(s * 25.5, 4.6, -12), V(s * 30.5, 5.0, -24), V(s * 25.5, 4.6, -36)])
    const n = 14
    for (let i = 0; i < n; i++) {
      const p0 = curve.getPointAt(i / n)
      const p1 = curve.getPointAt((i + 1) / n)
      const mid = p0.clone().add(p1).multiplyScalar(0.5)
      const len = p0.distanceTo(p1)
      const ry = Math.atan2(p1.x - p0.x, p1.z - p0.z)
      b.add(new THREE.BoxGeometry(2.4, 0.28, len + 0.05), M.ivory, mid.x, mid.y, mid.z, ry)
      for (const t of [-1, 1]) b.add(new THREE.BoxGeometry(0.04, 1.0, len), M.glass, mid.x + Math.cos(ry) * t * 1.15, mid.y + 0.6, mid.z - Math.sin(ry) * t * 1.15, ry)
      b.add(new THREE.BoxGeometry(2.3, 0.05, len), M.gold, mid.x, mid.y - 0.16, mid.z, ry)
      if (i % 3 === 1) {
        b.cyl(M.ivory, 0.12, 0.2, mid.y - 0.14, mid.x, 0, mid.z, 12)
        for (const t of [-1, 1]) b.add(tube([V(mid.x, mid.y - 1.6, mid.z), V(mid.x + Math.cos(ry) * t * 1.0, mid.y - 0.15, mid.z - Math.sin(ry) * t * 1.0)], 0.06, 6, 6), M.ivory)
      }
    }
  }
}

/** The colonnade of arches at the far end, with the terrace edge and panorama. */
function colonnade(b: Builder, M: Mats) {
  const arches: [number, number, number][] = [
    [-16, 4.6, 8.5],
    [-8, 5.4, 10.6],
    [0, 6.6, 13.4],
    [8, 5.4, 10.6],
    [16, 4.6, 8.5],
  ]
  for (const [cx, S, H] of arches) {
    parabola(b, M.ivory, cx, BACK_Z - 0.4, S * 0.58, H, 0.36, 0.5)
    parabola(b, M.gold, cx, BACK_Z - 0.1, S * 0.46, H * 0.82, 0.07, 0.7)
    for (const s of [-1, 1]) b.collideCircle(cx + s * S * 0.58, BACK_Z - 0.4, 0.55)
  }
  b.add(new THREE.BoxGeometry(44, 0.9, 0.06), M.glass, 0, 0.45, BACK_Z - 1.6)
  b.add(new THREE.BoxGeometry(44, 0.06, 0.1), M.gold, 0, 0.92, BACK_Z - 1.6)
  b.add(uvScale(new THREE.PlaneGeometry(56, 3), 14, 1), M.stone, 0, 0.003, BACK_Z - 0.4, 0, -Math.PI / 2)
}

function gardens(b: Builder, M: Mats) {
  // raised flower beds along the axis (flowers added in the scene)
  for (const s of [-1, 1]) {
    b.add(slab(roundRect(1.5, 6.4, 0.6), 0.4, 4), M.ivory, s * 3.7, 0, -4.4)
    b.add(slab(roundRect(1.3, 6.2, 0.5), 0.02, 4), M.soil, s * 3.7, 0.4, -4.4)
    b.collideBox(s * 3.7, -4.4, 1.6, 6.5)
  }
  // hedges framing the plaza edges, with openings for the pavilions
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [
      [4.6, -5.4],
      [-20.6, -27.4],
      [-42.6, -44.6],
    ]) {
      const len = Math.abs(z1 - z0)
      b.add(uvScale(new THREE.BoxGeometry(0.9, 1.1, len), 1, len / 2), M.green, s * 27.8, 0.55, (z0 + z1) / 2)
    }
  }
  // terraced beds in the far corners
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) {
      b.add(slab(roundRect(7 - k * 1.6, 3.2 - k * 0.8, 0.8), 0.45, 4), M.ivory, s * (19 + k * 0.4), k * 0.45, -42.2 - k * 0.25)
      b.add(slab(roundRect(6.6 - k * 1.6, 2.9 - k * 0.8, 0.7), 0.05, 4), M.green, s * (19 + k * 0.4), k * 0.45 + 0.42, -42.2 - k * 0.25)
    }
  for (const s of [-1, 1]) b.collideBox(s * 19, -42.2, 7.2, 3.4)
}

function usePlaza(P: Palette) {
  const M = useMemo(() => plazaMats(P), [P])
  const built = useBuilt(
    (b) => {
      b.add(uvScale(new THREE.PlaneGeometry(440, 440), 110, 110), M.grass, 0, -0.03, -20, 0, -Math.PI / 2)
      b.add(uvScale(new THREE.PlaneGeometry(57, 52), 19, 17), M.stone, 0, 0, -20, 0, -Math.PI / 2)
      arrivalGate(b, M)
      treePlatform(b, M)
      pools(b, M)
      healthPavilion(b, M)
      knowledgePavilion(b, M)
      powerPavilion(b, M)
      voyagePavilion(b, M)
      skywalks(b, M)
      colonnade(b, M)
      gardens(b, M)
      for (const s of [-1, 1]) {
        for (const z of [-1.6, -7.4]) lantern(b, M, s * 2.5, z)
        lantern(b, M, s * 8.6, -30.5)
        lantern(b, M, s * 8.6, -17.5)
        lantern(b, M, s * 3.4, -40.8)
        bench(b, M, s * 13.5, -24, s > 0 ? -Math.PI / 2 : Math.PI / 2)
        bench(b, M, s * 5.2, -11, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.8)
      }
    },
    [M],
  )
  return { ...built, M }
}

/* ------------------------------------------------------------------ */
/* skyline, sails, turbines and mountains (far, no shadows cast)         */

function useHorizon(P: Palette) {
  return useBuilt(
    (b) => {
      const ivory = noCast(P.std('#e8dcc4', 0.55, 0.05))
      const glassT = noCast(P.std('#c9d8de', 0.15, 0.6, { envMapIntensity: 1.3 }))
      const gold = noCast(P.std('#d8b26a', 0.3, 1))
      const green = noCast(P.std('#ffffff', 0.9, 0, { map: P.tex(leafTex(31)) }))
      const sail = noCast(P.std('#e8c67a', 0.3, 0.6, { map: P.tex(solarTex()), side: THREE.DoubleSide }))
      const mount = noCast(P.std('#a8a6b4', 1))
      const mount2 = noCast(P.std('#c4b9a8', 1))
      const r = rand(2046)
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + r() * 0.15
        if (Math.cos(a) > 0.93) continue // keep the view back to the gateway open
        const dist = 108 + r() * 38
        const x = Math.sin(a) * dist
        const z = -20 + Math.cos(a) * dist
        const h = 26 + r() * 38
        const rad = 3.2 + r() * 3
        const glassy = i % 3 === 1
        b.add(new THREE.CylinderGeometry(rad * 0.62, rad, h, 16), glassy ? glassT : ivory, x, h / 2, z)
        // cantilevered sky gardens
        for (let y = 9 + r() * 4; y < h - 5; y += 11 + r() * 4) {
          const rr = rad * (1 - (y / h) * 0.38) + 1.4
          b.add(new THREE.CylinderGeometry(rr, rr, 0.5, 16), ivory, x, y, z)
          b.add(new THREE.CylinderGeometry(rr - 0.2, rr - 0.4, 0.7, 16), green, x, y + 0.55, z)
        }
        b.add(new THREE.TorusGeometry(rad * 0.66, 0.35, 6, 20), gold, x, h + 0.2, z, 0, Math.PI / 2)
        b.add(new THREE.CylinderGeometry(0.12, 0.3, rad * 1.6, 6), gold, x, h + rad * 0.8, z)
      }
      // fields of solar sails on the hills
      for (let i = 0; i < 16; i++) {
        const a = deg(-70 + i * 9)
        const dist = 120
        const x = Math.sin(a) * dist
        const z = -20 - Math.cos(a) * dist
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.Float32BufferAttribute([0, 16, 0, 0, 3, 0, -9, 6, 2], 3))
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 1, 0.5, 0, 0, 0.2], 2))
        g.computeVertexNormals()
        b.add(g, sail, x, 0, z, a)
        b.add(new THREE.CylinderGeometry(0.2, 0.3, 17, 6), ivory, x, 8.5, z)
      }
      const rotors: THREE.Object3D[] = []
      for (const [x, z, h, ry] of [
        [-80, -104, 40, 0.5],
        [-64, -118, 34, 0.4],
        [92, -88, 42, -0.7],
        [78, -104, 36, -0.6],
      ])
        rotors.push(turbine(b, P, ivory, x, z, h, ry))
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.2
        b.add(new THREE.SphereGeometry(1, 20, 10), i % 2 ? mount : mount2, Math.sin(a) * 190, -6, -20 + Math.cos(a) * 190, a, 0, 0, 64 + r() * 28, 24 + r() * 20, 34)
      }
      return rotors
    },
    [P],
  )
}

/* ------------------------------------------------------------------ */
/* the Tree of Humanity                                                 */

function TreeOfHumanity({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const g = new THREE.Group()
    g.position.set(TREE.x, 0, TREE.z)
    const bronze = P.std('#8a7258', 0.36, 0.85, { envMapIntensity: 1.3 })
    const core = P.std('#5e4e3e', 0.5, 0.7)
    const gold = P.std('#e0b866', 0.24, 1, { envMapIntensity: 1.5 })
    const geos = { trunk: [] as THREE.BufferGeometry[], roots: [] as THREE.BufferGeometry[], branches: [] as THREE.BufferGeometry[] }
    const veins = { roots: [] as THREE.BufferGeometry[], trunk: [] as THREE.BufferGeometry[] }
    // roots: twelve golden roots spreading over the platform
    const r = rand(46)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.13
      const d = V(Math.sin(a), 0, Math.cos(a))
      const p = V(Math.cos(a), 0, -Math.sin(a))
      const w = (r() - 0.5) * 0.9
      const L = 5.6 + r() * 1.2
      const pts = [
        d.clone().multiplyScalar(0.9).setY(PLAT_H + 0.75),
        d.clone().multiplyScalar(2.1).addScaledVector(p, w * 0.3).setY(PLAT_H + 0.28),
        d.clone().multiplyScalar(3.8).addScaledVector(p, w).setY(PLAT_H + 0.12),
        d.clone().multiplyScalar(L).addScaledVector(p, w * 1.6).setY(PLAT_H + 0.05),
      ]
      geos.roots.push(tube(pts, 0.24, 28, 8, 0.25))
      veins.roots.push(tube(pts.map((v, k) => v.clone().setY(v.y + 0.2 - k * 0.045)), 0.04, 28, 5, 0.6))
    }
    // trunk: six strands spiralling around a core
    const strand = (s: number) =>
      Array.from({ length: 14 }, (_, i) => {
        const t = i / 13
        const a = s * ((Math.PI * 2) / 6) + t * 1.7
        const rad = 1.15 * (1 - t) ** 1.6 + 0.38 + 0.1 * Math.sin(t * Math.PI) + (t > 0.75 ? (t - 0.75) * 2.2 : 0)
        return V(Math.sin(a) * rad, PLAT_H + t * 7.2, Math.cos(a) * rad)
      })
    for (let s = 0; s < 6; s++) {
      const pts = strand(s)
      geos.trunk.push(tube(pts, 0.34, 40, 10, 0.55))
      if (s % 2 === 0) {
        const c = new THREE.CatmullRomCurve3(pts)
        const helix = Array.from({ length: 40 }, (_, i) => {
          const t = i / 39
          const pt = c.getPointAt(t)
          const out = V(pt.x, 0, pt.z).normalize()
          return pt.addScaledVector(out, 0.3 - t * 0.1)
        })
        veins.trunk.push(tube(helix, 0.045, 48, 5, 0.8))
      }
    }
    const coreGeo = new THREE.CylinderGeometry(0.48, 0.9, 7.4, 16)
    coreGeo.translate(0, PLAT_H + 3.7, 0)
    // branches: six main limbs with sub-branches and lit terminals
    const branchVeins: THREE.BufferGeometry[] = []
    const tips: THREE.BufferGeometry[][] = []
    const leafSeeds: THREE.Vector3[] = []
    BRANCHES.forEach(({ a }, i) => {
      const d = V(Math.sin(a), 0, Math.cos(a))
      const p = V(Math.cos(a), 0, -Math.sin(a))
      const y0 = PLAT_H + 6.9
      const k = i % 2 ? 0.92 : 1
      const pts = [
        d.clone().multiplyScalar(0.6).setY(y0),
        d.clone().multiplyScalar(1.8).addScaledVector(p, 0.3).setY(y0 + 1.8 * k),
        d.clone().multiplyScalar(3.3).addScaledVector(p, -0.2).setY(y0 + 3.9 * k),
        d.clone().multiplyScalar(4.7).setY(y0 + 5.9 * k),
        d.clone().multiplyScalar(5.6).setY(y0 + 7.3 * k),
      ]
      const curve = new THREE.CatmullRomCurve3(pts)
      geos.branches.push(tube(pts, 0.38, 40, 10, 0.3))
      // a vein of light spiralling around the limb
      const vein = Array.from({ length: 64 }, (_, j) => {
        const t = j / 63
        const c = curve.getPointAt(t)
        const T = curve.getTangentAt(t)
        const N = new THREE.Vector3().crossVectors(T, V(0, 1, 0)).normalize()
        const B = new THREE.Vector3().crossVectors(T, N).normalize()
        const rr = 0.3 * (1 - t * 0.68) + 0.035
        const ph = t * Math.PI * 7
        return c.addScaledVector(N, Math.cos(ph) * rr).addScaledVector(B, Math.sin(ph) * rr)
      })
      branchVeins.push(tube(vein, 0.04, 96, 5, 0.7))
      const tipList = [new THREE.SphereGeometry(0.3, 16, 12).translate(pts[4].x, pts[4].y + 0.1, pts[4].z)]
      leafSeeds.push(pts[4].clone().add(V(0, 0.2, 0)))
      for (const [j, t] of [0.34, 0.46, 0.58, 0.7, 0.8, 0.9].entries()) {
        const base = curve.getPointAt(t)
        const side = j % 2 ? 1 : -1
        const dir = d.clone().multiplyScalar(0.5).addScaledVector(p, side * 0.9).add(V(0, 0.7, 0)).normalize()
        const L = 1.5 + (1 - t) * 2.0
        const sp = [base, base.clone().addScaledVector(dir, L * 0.5).add(V(0, 0.2, 0)), base.clone().addScaledVector(dir, L)]
        geos.branches.push(tube(sp, 0.15, 14, 6, 0.3))
        // a twig off each sub-branch
        const tw = sp[1].clone().lerp(sp[2], 0.4)
        const tdir = dir.clone().addScaledVector(d, 0.6).add(V(0, 0.5, 0)).normalize()
        geos.branches.push(tube([tw, tw.clone().addScaledVector(tdir, 0.9)], 0.05, 4, 5, 0.4))
        tipList.push(new THREE.SphereGeometry(0.15, 12, 8).translate(sp[2].x, sp[2].y, sp[2].z))
        leafSeeds.push(sp[2], tw.clone().addScaledVector(tdir, 0.9))
      }
      tips.push(tipList)
    })
    const add = (list: THREE.BufferGeometry[], mat: THREE.Material, cast = true) => {
      const m = new THREE.Mesh(mergeGeometries(list), mat)
      list.forEach((x) => x.dispose())
      m.castShadow = cast
      m.receiveShadow = true
      g.add(m)
      return m
    }
    add(geos.roots, gold)
    add(geos.trunk, bronze)
    add(geos.branches, bronze)
    const coreMesh = new THREE.Mesh(coreGeo, core)
    coreMesh.castShadow = true
    g.add(coreMesh)
    const rootMat = energyMat(P, '#8ff0ff')
    const trunkMat = energyMat(P, '#8ff0ff')
    add(veins.roots, rootMat, false)
    add(veins.trunk, trunkMat, false)
    const branchMats = BRANCHES.map(() => energyMat(P, '#9ff4ff'))
    branchVeins.forEach((v, i) => add([v], branchMats[i], false))
    const tipMats = BRANCHES.map(() => P.glow('#bff6ff', 1))
    tips.forEach((list, i) => add(list, tipMats[i], false))
    // a light canopy of metal leaves, gathered around the branch tips
    const leafShape = new THREE.Shape()
    leafShape.moveTo(0, 0)
    leafShape.quadraticCurveTo(0.12, 0.12, 0, 0.34)
    leafShape.quadraticCurveTo(-0.12, 0.12, 0, 0)
    const leafGeo = new THREE.ShapeGeometry(leafShape, 3)
    const PER = 16
    const leaves = new THREE.InstancedMesh(leafGeo, P.std('#ffffff', 0.32, 0.9, { side: THREE.DoubleSide, envMapIntensity: 1.4 }), leafSeeds.length * PER)
    const lm = new THREE.Matrix4()
    const lq = new THREE.Quaternion()
    const le = new THREE.Euler()
    const lc = [new THREE.Color('#e6bf6e'), new THREE.Color('#f4dc9a'), new THREE.Color('#c99a4e'), new THREE.Color('#d6e6b0')]
    let li = 0
    for (const seed of leafSeeds)
      for (let k = 0; k < PER; k++) {
        const u = r() * Math.PI * 2
        const v = Math.acos(2 * r() - 1)
        const rr = 0.25 + r() * 0.85
        const pos = seed.clone().add(V(Math.sin(v) * Math.cos(u) * rr, Math.cos(v) * rr * 0.7, Math.sin(v) * Math.sin(u) * rr))
        le.set(r() * Math.PI, r() * Math.PI * 2, r() * Math.PI)
        lq.setFromEuler(le)
        const sc = 0.8 + r() * 0.7
        lm.compose(pos, lq, V(sc, sc, sc))
        leaves.setMatrixAt(li, lm)
        leaves.setColorAt(li, lc[li % 4])
        li++
      }
    leaves.castShadow = true
    leaves.receiveShadow = true
    leaves.computeBoundingSphere()
    g.add(leaves)
    // floating fragments of knowledge (instanced quads with a glyph atlas)
    const N = 72
    const fragGeo = new THREE.PlaneGeometry(0.42, 0.42)
    const cells = new Float32Array(N * 2)
    for (let i = 0; i < N; i++) {
      const c = i % 16
      cells[i * 2] = c % 4
      cells[i * 2 + 1] = 3 - Math.floor(c / 4)
    }
    fragGeo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2))
    const fragMat = P.track(
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: P.tex(glyphAtlas()) }, uGlow: { value: 0.5 }, uColor: { value: new THREE.Color('#ffe0a0') } },
        vertexShader: /* glsl */ `attribute vec2 aCell; varying vec2 vUv;
          void main(){ vUv = (uv + aCell) / 4.;
            vec4 p = vec4(position, 1.);
            #ifdef USE_INSTANCING
              p = instanceMatrix * p;
            #endif
            gl_Position = projectionMatrix * modelViewMatrix * p; }`,
        fragmentShader: /* glsl */ `uniform sampler2D uMap; uniform float uGlow; uniform vec3 uColor; varying vec2 vUv;
          void main(){ float a = texture2D(uMap, vUv).a; gl_FragColor = vec4(uColor * (.6 + uGlow), a * (.35 + uGlow * .6)); }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    )
    const frags = new THREE.InstancedMesh(fragGeo, fragMat, N)
    frags.frustumCulled = false
    const fragData = Array.from({ length: N }, () => ({ r: 3 + r() * 4.6, y: PLAT_H + 7 + r() * 8.5, a: r() * Math.PI * 2, s: (0.04 + r() * 0.08) * (r() < 0.5 ? -1 : 1), spin: r() * 6, bob: r() * 6 }))
    g.add(frags)
    // rising particles: from the roots, up the trunk, out into the crown
    const PN = 240
    const ppos = new Float32Array(PN * 3)
    const pcol = new Float32Array(PN * 3)
    const pdata = Array.from({ length: PN }, (_, i) => ({ t: r(), a: r() * Math.PI * 2, r0: 2 + r() * 4.5, r1: 2.5 + r() * 4, sp: 0.04 + r() * 0.05, c: i % 3 }))
    const cA = new THREE.Color('#ffd98a')
    const cB = new THREE.Color('#9ff4ff')
    pdata.forEach((d, i) => (d.c ? cA : cB).toArray(pcol, i * 3))
    const pgeo = new THREE.BufferGeometry()
    pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3))
    pgeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3))
    const pmat = P.track(new THREE.PointsMaterial({ size: 0.16, map: P.tex(dotTex()), vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    const points = new THREE.Points(pgeo, pmat)
    points.frustumCulled = false
    g.add(points)
    return { g, rootMat, trunkMat, branchMats, tipMats, frags, fragData, fragMat, points, ppos, pdata, pmat, fragGeo }
  }, [P])
  useEffect(
    () => () => {
      built.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
    },
    [built],
  )
  const on = useRef(BRANCHES.map(() => 0))
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const tipBase = useMemo(() => new THREE.Color('#bff6ff'), [])
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const slow = director.reduced ? 0.2 : 1
    const time = state.clock.elapsedTime * slow
    const f = rt.treeFlow
    const any = rt.tree.size > 0
    const fr = clamp01(f * 3)
    const ft = clamp01(f * 3 - 1)
    const fb = clamp01(f * 3 - 2)
    const map = (x: number) => x * 1.1 - 0.08
    for (const [mat, fill] of [
      [built.rootMat, fr],
      [built.trunkMat, ft],
    ] as const) {
      mat.uniforms.uTime.value = time
      mat.uniforms.uFill.value = map(fill)
      mat.uniforms.uOn.value = any ? 1 : 0
    }
    BRANCHES.forEach(({ p }, i) => {
      const target = rt.tree.has(p) ? 1 : 0
      on.current[i] += (target - on.current[i]) * Math.min(1, dt * 3)
      const mat = built.branchMats[i]
      mat.uniforms.uTime.value = time
      mat.uniforms.uFill.value = map(fb)
      mat.uniforms.uOn.value = on.current[i]
      const lit = on.current[i] * fb
      built.tipMats[i].color.copy(tipBase).multiplyScalar(0.28 + lit * (1.9 + 0.3 * Math.sin(time * 2 + i)))
    })
    // fragments orbit slowly, brighter once the Tree is lit
    built.fragMat.uniforms.uGlow.value = 0.25 + 0.75 * fb * (any ? 1 : 0)
    built.fragData.forEach((d, i) => {
      d.a += d.s * dt * slow
      e.set(Math.sin(time * 0.3 + d.spin) * 0.4, d.a + d.spin, 0)
      q.setFromEuler(e)
      m4.compose(v.set(Math.sin(d.a) * d.r, d.y + Math.sin(time * 0.5 + d.bob) * 0.3, Math.cos(d.a) * d.r), q, one)
      built.frags.setMatrixAt(i, m4)
    })
    built.frags.instanceMatrix.needsUpdate = true
    // particles
    const boost = 0.35 + 0.65 * f
    built.pmat.opacity = 0.3 + 0.5 * boost
    const pp = built.ppos
    built.pdata.forEach((d, i) => {
      d.t = (d.t + dt * d.sp * slow * (0.6 + boost)) % 1
      const t = d.t
      const rad = t < 0.45 ? d.r0 * (1 - t / 0.45) + 0.5 * (t / 0.45) : 0.5 + (d.r1 - 0.5) * ((t - 0.45) / 0.55)
      const a = d.a + t * 1.4
      pp[i * 3] = Math.sin(a) * rad
      pp[i * 3 + 1] = PLAT_H + 0.2 + t * 15.5
      pp[i * 3 + 2] = Math.cos(a) * rad
    })
    built.points.geometry.attributes.position.needsUpdate = true
  })
  return <primitive object={built.g} {...clickable('installation')} />
}

/* ------------------------------------------------------------------ */
/* the pavilions' living exhibits                                        */

/** A hologram figure with a slow scanning ring (imagined care, not established medicine). */
function HealthHologram({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const parts = [
      new THREE.SphereGeometry(0.13, 16, 12).translate(0, 1.66, 0),
      new THREE.CapsuleGeometry(0.17, 0.5, 6, 12).translate(0, 1.2, 0),
      new THREE.CapsuleGeometry(0.06, 0.55, 4, 8).rotateZ(0.12).translate(-0.27, 1.16, 0),
      new THREE.CapsuleGeometry(0.06, 0.55, 4, 8).rotateZ(-0.12).translate(0.27, 1.16, 0),
      new THREE.CapsuleGeometry(0.075, 0.68, 4, 8).translate(-0.1, 0.52, 0),
      new THREE.CapsuleGeometry(0.075, 0.68, 4, 8).translate(0.1, 0.52, 0),
    ]
    const holo = P.holo('#7ff5e0', 0.42)
    const fig = new THREE.Mesh(mergeGeometries(parts), holo)
    parts.forEach((p) => p.dispose())
    const ringMat = P.glow('#9ffff0', 1.8)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 6, 48), ringMat)
    ring.rotation.x = Math.PI / 2
    const g = new THREE.Group()
    g.position.set(HEALTH.x, 0.64, HEALTH.z)
    g.add(fig, ring)
    return { g, fig, ring, holo }
  }, [P])
  useEffect(() => () => built.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [built])
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime * (director.reduced ? 0.2 : 1)
    const boost = since('clinic') < 12 ? 1 : 0
    built.fig.rotation.y += Math.min(dt, 0.1) * (0.3 + boost * 0.8) * (director.reduced ? 0.2 : 1)
    built.ring.position.y = 0.9 + Math.sin(t * (0.8 + boost * 1.6)) * 0.85
    built.holo.opacity = 0.36 + boost * 0.2
  })
  return <primitive object={built.g} {...clickable('demo:clinic')} />
}

/** The holographic globe with orbit rings and a ring of greetings in many languages. */
function KnowledgeGlobe({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const { tex } = landMask(512)
    P.tex(tex)
    const mat = P.track(
      new THREE.ShaderMaterial({
        vertexShader: earthVert,
        fragmentShader: earthFrag,
        uniforms: { uLand: { value: tex }, uTime: { value: 0 }, uPower: { value: 1 }, uScan: { value: 0.5 }, uCyan: { value: new THREE.Color('#ffd98a') }, uIvory: { value: new THREE.Color('#fff4dc') }, uDeep: { value: new THREE.Color('#5a3a10') } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1.25, 48, 32), mat)
    const ringMat = P.holo('#ffe2a8', 0.5)
    const rings = [0.3, -0.5, 1.1].map((tilt, i) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1.7 + i * 0.22, 0.008, 6, 96), ringMat)
      m.rotation.set(Math.PI / 2 + tilt, i * 0.9, 0)
      return m
    })
    const bandMat = P.track(new THREE.MeshBasicMaterial({ map: P.tex(greetingsTex()), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.32, 64, 1, true), bandMat)
    band.position.y = 1.7
    const g = new THREE.Group()
    g.position.set(KNOW.x, 2.35, KNOW.z)
    g.add(earth, band, ...rings)
    return { g, earth, mat, rings, band, ringMat }
  }, [P])
  useEffect(() => () => built.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [built])
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1) * (director.reduced ? 0.2 : 1)
    const boost = since('knowledge') < 12 ? 1 : 0
    built.earth.rotation.y += dt * (0.15 + boost * 0.6)
    built.band.rotation.y -= dt * (0.1 + boost * 0.3)
    built.rings.forEach((r, i) => (r.rotation.z += dt * (0.2 + i * 0.1) * (1 + boost * 2)))
    built.mat.uniforms.uScan.value = (state.clock.elapsedTime * 0.1) % 1
    built.ringMat.opacity = 0.4 + boost * 0.4
  })
  return <primitive object={built.g} {...clickable('demo:knowledge')} />
}

/** Storage crystals and flows under the solar sails (speculative concepts). */
function PowerCrystals({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const g = new THREE.Group()
    g.position.set(POWER.x, 0.14, POWER.z)
    const glow = P.glow('#ffd98a', 1)
    const parts = [0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2
      const h = 1.0 + (i % 3) * 0.45
      return new THREE.CylinderGeometry(0.22, 0.26, h, 6).translate(Math.sin(a) * 0.65, h / 2, Math.cos(a) * 0.65)
    })
    parts.push(new THREE.CylinderGeometry(0.3, 0.36, 2.3, 6).translate(0, 1.15, 0))
    const crystals = new THREE.Mesh(mergeGeometries(parts), glow)
    parts.forEach((p) => p.dispose())
    const flow = flowMat(P, '#ffd98a')
    const paths = [0, 1, 2].map((i) => {
      const a = deg(40 + i * 120)
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(Math.sin(a) * 3.6, 0.05, Math.cos(a) * 3.6), V(Math.sin(a) * 2.0, 0.05, Math.cos(a) * 2.0), V(Math.sin(a) * 0.9, 0.3, Math.cos(a) * 0.9)]), 32, 0.05, 6, false)
    })
    const flows = new THREE.Mesh(mergeGeometries(paths), flow)
    paths.forEach((p) => p.dispose())
    g.add(crystals, flows)
    return { g, glow, flow }
  }, [P])
  useEffect(() => () => built.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [built])
  const base = useMemo(() => new THREE.Color('#ffd98a'), [])
  useFrame((state) => {
    const t = state.clock.elapsedTime * (director.reduced ? 0.2 : 1)
    const boost = since('power') < 12 ? 1 : 0
    built.glow.color.copy(base).multiplyScalar(0.6 + 0.25 * Math.sin(t * 1.5) + boost * 1.2)
    built.flow.uniforms.uTime.value = t
    built.flow.uniforms.uBoost.value += ((boost ? 1 : 0.3) - built.flow.uniforms.uBoost.value) * 0.05
  })
  return <primitive object={built.g} {...clickable('demo:power')} />
}

/** An imagined crewed spacecraft, floating above its projector (clearly labelled as a design). */
function Spacecraft({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const b = new Builder()
    const white = P.std('#eef0f2', 0.35, 0.2)
    const metal = P.std('#a8b0b8', 0.3, 0.85)
    const goldFoil = P.std('#d9a94a', 0.35, 0.9)
    const panels = P.std('#ffffff', 0.25, 0.5, { map: P.tex(solarTex()), side: THREE.DoubleSide })
    const engine = P.glow('#8fd8ff', 1.4)
    // spine along x, command module at +x, engines at −x
    b.add(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 12), metal, 0, 0, 0, 0, 0, Math.PI / 2)
    b.add(new THREE.CapsuleGeometry(0.32, 0.7, 6, 14), white, 2.4, 0, 0, 0, 0, Math.PI / 2)
    b.add(new THREE.ConeGeometry(0.3, 0.4, 14), white, 3.05, 0, 0, 0, 0, -Math.PI / 2)
    b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 16), goldFoil, -1.4, 0, 0, 0, 0, Math.PI / 2)
    for (const [y, z] of [
      [0, 0],
      [0.26, 0.26],
      [-0.26, 0.26],
      [0, -0.36],
    ]) {
      b.add(new THREE.ConeGeometry(0.16, 0.4, 12, 1, true), metal, -2.1, y, z, 0, 0, Math.PI / 2)
      b.add(new THREE.CircleGeometry(0.13, 12), engine, -2.31, y, z, -Math.PI / 2)
    }
    // solar wings on a truss and radiators
    b.add(new THREE.BoxGeometry(0.06, 0.06, 4.6), metal, 0.6, 0, 0)
    for (const s of [-1, 1]) {
      b.add(new THREE.BoxGeometry(0.9, 0.02, 1.7), panels, 0.6, 0, s * 1.5)
      b.add(new THREE.BoxGeometry(0.9, 0.02, 0.6), white, -0.6, 0.35 * s, 0, 0, s * 0.3)
    }
    const shell = b.build({ shadows: true })
    // the rotating habitat ring with spokes
    const rb = new Builder()
    rb.add(new THREE.TorusGeometry(1.3, 0.16, 10, 48), white, 0, 0, 0, Math.PI / 2)
    for (let i = 0; i < 4; i++) rb.add(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 6), metal, 0, 0, 0, 0, (i * Math.PI) / 4, 0)
    const ring = rb.build({ shadows: true })
    ring.position.x = 1.0
    const g = new THREE.Group()
    g.add(shell, ring)
    g.position.set(VOYAGE.x, 3.4, VOYAGE.z)
    g.rotation.y = 0.5
    return { g, ring, engine }
  }, [P])
  useEffect(() => () => built.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [built])
  const base = useMemo(() => new THREE.Color('#8fd8ff'), [])
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1) * (director.reduced ? 0.2 : 1)
    const boost = since('voyage') < 12 ? 1 : 0
    built.ring.rotation.x += dt * (0.25 + boost * 1.2)
    built.g.rotation.y += dt * 0.05
    built.g.position.y = 3.4 + Math.sin(state.clock.elapsedTime * 0.5) * 0.08
    built.engine.color.copy(base).multiplyScalar(1.0 + boost * 1.6)
  })
  return <primitive object={built.g} {...clickable('demo:voyage')} />
}

/** Flowers on the raised beds and the jets in the pools. */
function GardenLife({ P, water }: { P: Palette; water: THREE.MeshStandardMaterial }) {
  const built = useMemo(() => {
    const g = new THREE.Group()
    const r = rand(5)
    const geo = new THREE.IcosahedronGeometry(1, 0)
    const cols = ['#f2c14e', '#e9759a', '#f4ede0', '#c493e0']
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    for (const c of cols) {
      const im = new THREE.InstancedMesh(geo, P.std(c, 0.7, 0, { flatShading: true }), 90)
      for (let i = 0; i < 90; i++) {
        const s = r() < 0.5 ? -1 : 1
        const sz = 0.035 + r() * 0.035
        m.compose(V(s * (3.7 + (r() - 0.5) * 1.0), 0.44 + r() * 0.08, -4.4 + (r() - 0.5) * 5.8), q, V(sz, sz, sz))
        im.setMatrixAt(i, m)
      }
      im.computeBoundingSphere()
      g.add(im)
    }
    const jetM = P.holo('#e6f8ff', 0.55)
    const jets = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.06, 1, 8).translate(0, 0.5, 0), jetM, 12)
    jets.frustumCulled = false
    g.add(jets)
    return { g, jets, geo }
  }, [P])
  useEffect(() => () => built.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [built])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  useFrame((state) => {
    const t = state.clock.elapsedTime * (director.reduced ? 0.15 : 1)
    if (water.normalMap) water.normalMap.offset.set(t * 0.018, t * 0.03)
    for (let i = 0; i < 12; i++) {
      const pool = i >> 1
      const s = pool < 3 ? 1 : -1
      const mid = deg([32, 90, 148][pool % 3] + (i % 2 ? 7 : -7)) * s
      const h = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.3))
      m4.compose(v.set(TREE.x + Math.sin(mid) * 10.9, 0.24, TREE.z + Math.cos(mid) * 10.9), q, sc.set(1, h, 1))
      built.jets.setMatrixAt(i, m4)
    }
    built.jets.instanceMatrix.needsUpdate = true
  })
  return <primitive object={built.g} />
}

/* ------------------------------------------------------------------ */

const GREEN_TREES: [number, number, number][] = [
  [-10.5, 2.5, 1.5],
  [10.5, 2.5, 1.5],
  [-14, -4.5, 1.4],
  [14, -4.5, 1.4],
  [-12.5, -41.5, 1.3],
  [12.5, -41.5, 1.3],
  [-25.5, -2.0, 1.6],
  [25.5, -2.0, 1.6],
  [-25.6, -45.0, 1.5],
  [25.6, -45.0, 1.5],
]
const BLOSSOM_TREES: [number, number, number][] = [
  [-8.2, -2.2, 1.2],
  [8.2, -2.2, 1.2],
  [-14.6, -24.0, 1.25],
  [14.6, -24.0, 1.25],
  [-6.8, -38.4, 1.2],
  [6.8, -38.4, 1.2],
  [-26.0, -24.0, 1.4],
  [26.0, -24.0, 1.4],
]

export default function Era2046() {
  const P = usePalette()
  const lang = useStore((s) => s.lang)
  const t = JOURNEY_UI[lang]
  const g = t.scene.galleries
  const plaza = usePlaza(P)
  const horizon = useHorizon(P)
  useTurbines(horizon.group, () => 0.6)

  // the Tree remembers the priorities already chosen on this device
  useEffect(() => {
    const saved = useJourney.getState().progress.priorities
    rt.tree = new Set(saved)
    rt.treeFlow = saved.length ? 1 : 0
  }, [])
  // NOUR introduces the reflection the first time the visitor approaches the Tree
  const greeted = useRef(false)
  useFrame(() => {
    if (greeted.current) return
    const pl = rt.player
    if (Math.hypot(pl.x - TREE.x, pl.z - TREE.z) > 14.5) return
    if (nourSpeaking() || useJourney.getState().experience !== 'ERA_EXPLORATION') return
    greeted.current = true
    journeyFlow.demo('tree')
  })

  const screens = useMemo(
    () => ({
      lesson: P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('lesson')), toneMapped: false })),
      health: P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('health')), toneMapped: false })),
      battery: P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('battery')), toneMapped: false })),
      pages: P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('pages')), toneMapped: false })),
      assistant: P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('assistant')), toneMapped: false })),
    }),
    [P],
  )

  usePlaceLayout('2046', true, () => ({
    walk: { minX: -27.2, maxX: 27.2, minZ: BACK_Z + 0.5, maxZ: 5.4 },
    boxes: plaza.boxes,
    circles: [
      ...plaza.circles,
      ...[...GREEN_TREES, ...BLOSSOM_TREES].map(([x, z]) => ({ x, z, r: 0.34 })),
      { x: -2.8, z: -10.4, r: 0.55 },
      { x: HEALTH.x + 4.2, z: HEALTH.z + 3.0, r: 0.55 },
      { x: KNOW.x + 4.4, z: KNOW.z + 3.2, r: 0.55 },
      { x: POWER.x - 4.2, z: POWER.z + 3.0, r: 0.55 },
      { x: VOYAGE.x - 4.4, z: VOYAGE.z + 3.2, r: 0.55 },
      { x: KNOW.x, z: KNOW.z, r: 0.9 },
      { x: VOYAGE.x, z: VOYAGE.z, r: 1.35 },
      { x: HEALTH.x, z: HEALTH.z, r: 0.95 },
    ],
    interactables: [
      { id: 'installation', x: TREE.x, y: 3.0, z: TREE.z, range: 9, facing: 0.45, view: 13 },
      { id: 'experience', x: 3.2, y: 1.1, z: -16.6, range: 2.4, facing: 0.55, view: 16, frame: { x: TREE.x - 1.5, y: 7.2, z: TREE.z }, frameYaw: 0.08, framePitch: 0.1 },
      { id: 'artifact:2046-humanity', x: -2.8, y: 1.2, z: -10.4, range: 2.6, facing: 0.5 },
      { id: 'artifact:2046-health', x: HEALTH.x + 4.2, y: 1.2, z: HEALTH.z + 3.0, range: 2.6, facing: 0.5 },
      { id: 'artifact:2046-education', x: KNOW.x + 4.4, y: 1.2, z: KNOW.z + 3.2, range: 2.6, facing: 0.5 },
      { id: 'artifact:2046-energy', x: POWER.x - 4.2, y: 1.2, z: POWER.z + 3.0, range: 2.6, facing: 0.5 },
      { id: 'artifact:2046-space', x: VOYAGE.x - 4.4, y: 1.2, z: VOYAGE.z + 3.2, range: 2.6, facing: 0.5 },
      { id: 'demo:clinic', x: HEALTH.x + 3.0, y: 1.1, z: HEALTH.z - 1.8, range: 2.6, facing: 0.5 },
      { id: 'demo:knowledge', x: KNOW.x + 2.6, y: 1.1, z: KNOW.z - 1.8, range: 2.6, facing: 0.5 },
      { id: 'demo:power', x: POWER.x - 3.0, y: 1.1, z: POWER.z - 1.8, range: 2.6, facing: 0.5 },
      { id: 'demo:voyage', x: VOYAGE.x - 2.6, y: 1.1, z: VOYAGE.z - 1.8, range: 2.6, facing: 0.5 },
      { id: 'atrium', x: 0, y: 1.4, z: BACK_Z + 0.25, range: 3.6, facing: 0.55 },
      { id: 'door', x: 0, y: 1.4, z: 5.3, range: 3.4, facing: 0.55 },
    ],
  }))

  const sign = { bg: '#f6eedc', fg: '#4a3510', weight: '700' }
  const note = { bg: '#3a2a10', fg: '#ffe8b8', weight: '600' }
  const plaque = (a: number, r: number, y: number) => ({ pos: [TREE.x + Math.sin(a) * r, y, TREE.z + Math.cos(a) * r] as [number, number, number], ry: a })
  return (
    <group>
      <SkyDome top="#6a9fd4" horizon="#ffd6a0" bottom="#d9c39a" radius={235} sun={SUN} />
      <primitive object={plaza.group} />
      <primitive object={horizon.group} />
      <Trees P={P} items={GREEN_TREES} canopy="#6f9e4e" canopy2="#8fb35f" />
      <Trees P={P} items={BLOSSOM_TREES} canopy="#e8b3c4" canopy2="#f3d38c" trunk="#6a4a36" />
      <TreeOfHumanity P={P} />
      <HealthHologram P={P} />
      <KnowledgeGlobe P={P} />
      <PowerCrystals P={P} />
      <Spacecraft P={P} />
      <GardenLife P={P} water={plaza.M.water} />
      {/* screens */}
      <mesh material={screens.assistant} position={[3.2 + Math.sin(-0.35) * 0.02, 1.08, -16.58 + Math.cos(-0.35) * 0.02]} rotation={[-0.6, -0.35, 0, 'YXZ']} {...clickable('experience')}>
        <planeGeometry args={[0.66, 0.42]} />
      </mesh>
      <mesh material={screens.health} position={[HEALTH.x + 3.09, 1.15, HEALTH.z - 1.8]} rotation-y={Math.PI / 2} {...clickable('demo:clinic')}>
        <planeGeometry args={[0.68, 0.42]} />
      </mesh>
      <mesh material={screens.pages} position={[KNOW.x + 2.69, 1.15, KNOW.z - 1.8]} rotation-y={Math.PI / 2} {...clickable('demo:knowledge')}>
        <planeGeometry args={[0.68, 0.42]} />
      </mesh>
      <mesh material={screens.battery} position={[POWER.x - 3.09, 1.15, POWER.z - 1.8]} rotation-y={-Math.PI / 2} {...clickable('demo:power')}>
        <planeGeometry args={[0.68, 0.42]} />
      </mesh>
      <mesh material={screens.lesson} position={[VOYAGE.x - 2.69, 1.15, VOYAGE.z - 1.8]} rotation-y={-Math.PI / 2} {...clickable('demo:voyage')}>
        <planeGeometry args={[0.68, 0.42]} />
      </mesh>
      {/* artifacts */}
      <Station id="2046-humanity" model="humanity2046" P={P} x={-2.8} z={-10.4} y={0.14} color="#ffd27a" plinthColor="#e6dac2" />
      <Station id="2046-health" model="health2046" P={P} x={HEALTH.x + 4.2} z={HEALTH.z + 3.0} y={0.14} color="#ffd27a" plinthColor="#e6dac2" />
      <Station id="2046-education" model="education2046" P={P} x={KNOW.x + 4.4} z={KNOW.z + 3.2} y={0.14} color="#ffd27a" plinthColor="#e6dac2" />
      <Station id="2046-energy" model="energy2046" P={P} x={POWER.x - 4.2} z={POWER.z + 3.0} y={0.14} color="#ffd27a" plinthColor="#e6dac2" />
      <Station id="2046-space" model="space2046" P={P} x={VOYAGE.x - 4.4} z={VOYAGE.z + 3.2} y={0.14} color="#ffd27a" plinthColor="#e6dac2" />
      {/* the six branches, named on the platform */}
      {BRANCHES.map(({ p, a }) => (
        <Sign key={`br-${p}-${lang}`} P={P} lines={[t.priorities.options[p]]} w={1.9} h={0.3} {...plaque(a, PLAT_R - 0.75, PLAT_H + 0.2)} rx={-1.1} opts={{ bg: '#3a2a10', fg: '#ffe2a8', weight: '700' }} />
      ))}
      {/* signage */}
      <Sign key={`tree-${lang}`} P={P} lines={[g.tree]} w={3.4} h={0.44} pos={[NARR.x, 0.55, NARR.z - 2.95]} rx={-0.5} ry={Math.PI} opts={sign} />
      <Sign key={`tree2-${lang}`} P={P} lines={[g.tree]} w={3.4} h={0.44} pos={[NARR.x, 0.55, NARR.z + 2.95]} rx={-0.5} opts={sign} />
      <Sign key={`hint-${lang}`} P={P} lines={[t.scene.treeHint]} w={2.6} h={0.2} pos={[3.2 + Math.sin(-0.35) * 0.27, 0.86, -16.6 + Math.cos(-0.35) * 0.27]} ry={-0.35} opts={note} />
      <Sign key={`he-${lang}`} P={P} lines={[g.health]} w={3.0} h={0.4} pos={[HEALTH.x + 5.9, 2.2, HEALTH.z]} ry={Math.PI / 2} opts={sign} />
      <Sign key={`hen-${lang}`} P={P} lines={[t.scene.healthNote]} w={4.2} h={0.24} pos={[HEALTH.x + 5.9, 1.8, HEALTH.z]} ry={Math.PI / 2} opts={note} />
      <Sign key={`kn-${lang}`} P={P} lines={[g.knowledge]} w={3.0} h={0.4} pos={[KNOW.x + 6.3, 2.2, KNOW.z]} ry={Math.PI / 2} opts={sign} />
      <Sign key={`kni-${lang}`} P={P} lines={[t.speculative]} w={4.2} h={0.24} pos={[KNOW.x + 6.3, 1.8, KNOW.z]} ry={Math.PI / 2} opts={note} />
      <Sign key={`po-${lang}`} P={P} lines={[g.power]} w={3.0} h={0.4} pos={[POWER.x - 5.9, 2.2, POWER.z]} ry={-Math.PI / 2} opts={sign} />
      <Sign key={`pon-${lang}`} P={P} lines={[t.scene.energyNote]} w={4.2} h={0.24} pos={[POWER.x - 5.9, 1.8, POWER.z]} ry={-Math.PI / 2} opts={note} />
      <Sign key={`vo-${lang}`} P={P} lines={[g.voyage]} w={3.0} h={0.4} pos={[VOYAGE.x - 6.3, 2.2, VOYAGE.z]} ry={-Math.PI / 2} opts={sign} />
      <Sign key={`von-${lang}`} P={P} lines={[t.scene.imagined]} w={4.2} h={0.24} pos={[VOYAGE.x - 6.3, 1.8, VOYAGE.z]} ry={-Math.PI / 2} opts={note} />
      <Sign key={`spec-${lang}`} P={P} lines={[t.speculative]} w={4.2} h={0.26} pos={[0, 3.9, 6.0]} ry={Math.PI} opts={note} />
      {/* portals */}
      <TimeDoor id="atrium" P={P} pos={[0, 0, BACK_Z]} color="#ffd27a" label={t.hud.atrium} w={2.6} h={3.3} />
      <TimeDoor id="door" P={P} pos={[0, 0, 5.45]} ry={Math.PI} color="#d4b477" label={t.hud.corridor} w={2.4} h={2.95} />
      <PlaceReady place="2046" />
    </group>
  )
}
