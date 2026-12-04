import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { earthFrag, earthVert, landMask } from '../../atrium/earth'
import { director } from '../../state/director'
import { journeyRuntime } from '../../state/journey'
import { useStore } from '../../state/store'
import { ERAS } from '../content'
import { JOURNEY_UI } from '../content/strings'
import { tube } from '../kit/builder'
import type { Palette } from '../kit/palette'
import { canvasTex, FONT, rand } from '../kit/textures'
import { uiTex } from '../models/screens'
import { glassWall, turbine, useTurbines } from './common'
import { clickable, Dust, noCast, PlaceReady, Sign, Station, TimeDoor, useBuilt, usePalette, usePlaceLayout } from './kit'

/**
 * 2026 — The Age of Intelligence. A research centre (≈ 30 × 29 m) in dark
 * titanium, glass and white benches: the Intelligence Core at the centre, and
 * around it robotics, medical, space and energy laboratories, a digital
 * inclusion exhibit and the research terminal (a real, tiny classifier).
 */
const X = 15
const ZF = 3.4
const ZB = -26
const H = 7.5
const CORE = { x: 0, z: -10 }
const ROBOT = { x: 11.2, z: -20.2 }
const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r)
const since = (name: string) => performance.now() / 1000 - (journeyRuntime.demos[name] ?? -1e9)

function panelTex(seed: number, accent: boolean) {
  const r = rand(seed)
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#3a424c'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 2; x++) {
        const v = 92 + Math.floor(r() * 14)
        ctx.fillStyle = `rgb(${v},${v + 6},${v + 14})`
        ctx.fillRect(x * 256 + 4, y * 128 + 4, 248, 120)
        ctx.fillStyle = 'rgba(255,255,255,0.05)'
        ctx.fillRect(x * 256 + 4, y * 128 + 4, 248, 2)
        ctx.fillStyle = 'rgba(0,0,0,0.35)'
        for (const [px, py] of [
          [14, 14],
          [238, 14],
          [14, 110],
          [238, 110],
        ])
          ctx.fillRect(x * 256 + px, y * 128 + py, 4, 4)
      }
    if (accent) {
      ctx.fillStyle = '#5fe3ff'
      ctx.fillRect(0, 254, w, 4)
    }
  })
}

function floorTex() {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2c333b'
    ctx.fillRect(0, 0, w, h)
    const r = rand(3)
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const v = 74 + Math.floor(r() * 9)
        ctx.fillStyle = `rgb(${v},${v + 4},${v + 9})`
        ctx.fillRect(x * 128 + 2, y * 128 + 2, 124, 124)
      }
  })
}

/** The research terminal's screen, redrawn from the live classifier. */
class TerminalScreen {
  canvas = document.createElement('canvas')
  texture: THREE.CanvasTexture
  private v = -1
  constructor() {
    this.canvas.width = 512
    this.canvas.height = 320
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.draw()
  }
  update() {
    if (journeyRuntime.ml.v !== this.v) this.draw()
  }
  draw() {
    const ml = journeyRuntime.ml
    this.v = ml.v
    const ctx = this.canvas.getContext('2d')!
    const W = 512
    const Hh = 320
    ctx.fillStyle = '#071019'
    ctx.fillRect(0, 0, W, Hh)
    // chart: decision regions of the logistic model (inputs 0 … 1)
    const cx = 20
    const cy = 20
    const cw = 290
    const ch = 280
    for (let i = 0; i < 29; i++)
      for (let j = 0; j < 28; j++) {
        const x = (i + 0.5) / 29
        const y = 1 - (j + 0.5) / 28
        let a = 0.08
        let col = '120,140,160'
        if (ml.w) {
          const p = 1 / (1 + Math.exp(-(ml.w.w1 * x + ml.w.w2 * y + ml.w.b)))
          col = p >= 0.5 ? '242,197,75' : '95,179,90'
          a = 0.1 + Math.abs(p - 0.5) * 0.5
        }
        ctx.fillStyle = `rgba(${col},${a})`
        ctx.fillRect(cx + i * 10, cy + j * 10, 10, 10)
      }
    ctx.strokeStyle = 'rgba(160,200,230,0.4)'
    ctx.strokeRect(cx, cy, cw, ch)
    for (const s of ml.samples) {
      const px = cx + s.x * cw
      const py = cy + (1 - s.y) * ch
      ctx.fillStyle = s.label ? '#ffd34d' : '#3f9a3c'
      if (s.label) {
        ctx.beginPath()
        ctx.arc(px, py, 6, 0, Math.PI * 2)
        ctx.fill()
      } else ctx.fillRect(px - 5, py - 5, 10, 10)
    }
    if (ml.probe) {
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(cx + ml.probe.x * cw, cy + (1 - ml.probe.y) * ch, 10, 0, Math.PI * 2)
      ctx.stroke()
    }
    // the model as a tiny network: two inputs → one output, weights as line widths
    const nx = 360
    const n1 = [nx, 110]
    const n2 = [nx, 210]
    const o = [470, 160]
    const w = ml.w
    for (const [n, wt] of [
      [n1, w?.w1 ?? 0],
      [n2, w?.w2 ?? 0],
    ] as const) {
      ctx.strokeStyle = wt >= 0 ? 'rgba(242,197,75,0.9)' : 'rgba(95,179,90,0.9)'
      ctx.lineWidth = 1 + Math.min(8, Math.abs(wt) * 0.6)
      ctx.beginPath()
      ctx.moveTo(n[0], n[1])
      ctx.lineTo(o[0], o[1])
      ctx.stroke()
    }
    for (const n of [n1, n2]) {
      ctx.fillStyle = '#5fe3ff'
      ctx.beginPath()
      ctx.arc(n[0], n[1], 12, 0, Math.PI * 2)
      ctx.fill()
    }
    const p = ml.probe?.p
    ctx.fillStyle = p === undefined ? '#33414f' : p >= 0.5 ? '#f2c54b' : '#5fb35a'
    ctx.beginPath()
    ctx.arc(o[0], o[1], 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#cfe6ff'
    ctx.font = `bold 15px ${FONT.mono}`
    ctx.fillText('x', n1[0] - 30, n1[1] + 5)
    ctx.fillText('y', n2[0] - 30, n2[1] + 5)
    if (p !== undefined) ctx.fillText(`p=${p.toFixed(2)}`, 430, 210)
    ctx.fillText(`n=${ml.samples.length}`, 340, 290)
    this.texture.needsUpdate = true
  }
  dispose() {
    this.texture.dispose()
  }
}

/** The architecture, laboratories and their furniture. */
function useLab(P: Palette) {
  return useBuilt((b) => {
    const fl = P.tex(floorTex())
    fl.repeat.set(8, 8)
    const floor = noCast(P.std('#ffffff', 0.36, 0.25, { map: fl, envMapIntensity: 1 }))
    const wt = P.tex(panelTex(4, true))
    wt.repeat.set(4, 1.5)
    const wall = noCast(P.std('#d6dce4', 0.45, 0.4, { map: wt, envMapIntensity: 0.8 }))
    const ceil = noCast(P.std('#15191e', 0.9))
    const ti = P.std('#6e7782', 0.32, 0.75, { envMapIntensity: 1.2 })
    const tiDark = P.std('#3a414a', 0.4, 0.6)
    const white = P.std('#eef1f3', 0.35, 0.05)
    const glass = P.glass('#bfe4ff', 0.12)
    const cyan = P.glow('#5fe3ff', 1.7)
    const warm = P.glow('#fff1dc', 1.5)
    const steel = P.std('#7c858f', 0.4, 0.85)
    const perf = P.std('#5a636d', 0.45, 0.85, { map: P.tex(uiTex('cells')), envMapIntensity: 0.6 })
    const yellow = P.std('#e8b931', 0.6, 0.1)
    const black = P.std('#16181b', 0.6)
    const D = ZF - ZB
    const cz = (ZF + ZB) / 2
    b.add(new THREE.PlaneGeometry(X * 2, D), floor, 0, 0, cz, 0, -Math.PI / 2)
    b.add(new THREE.PlaneGeometry(X * 2, D), ceil, 0, H, cz, 0, Math.PI / 2)
    b.add(new THREE.PlaneGeometry(D, H), wall, -X, H / 2, cz, Math.PI / 2)
    b.add(new THREE.PlaneGeometry(D, H), wall, X, H / 2, cz, -Math.PI / 2)
    for (const [z, ry] of [
      [ZB, 0],
      [ZF, Math.PI],
    ] as const) {
      b.add(new THREE.PlaneGeometry(X - 1.4, H), wall, -(X + 1.4) / 2, H / 2, z, ry)
      b.add(new THREE.PlaneGeometry(X - 1.4, H), wall, (X + 1.4) / 2, H / 2, z, ry)
      b.add(new THREE.PlaneGeometry(2.8, H - 3.1), wall, 0, (H + 3.1) / 2, z, ry)
    }
    // titanium wall ribs with cyan seams
    for (let z = ZF - 2; z > ZB; z -= 4) for (const s of [-1, 1]) b.block(ti, 0.25, H, 0.3, s * (X - 0.12), 0, z)
    for (const s of [-1, 1]) b.block(cyan, 0.02, 0.04, D, s * (X - 0.02), 0.25, cz)
    // industrial ceiling: steel trusses, ducts, cable trays, linear lights
    for (let z = ZF - 3; z > ZB; z -= 4.2) {
      b.block(steel, X * 2, 0.08, 0.3, 0, H - 0.9, z)
      b.block(steel, X * 2, 0.08, 0.3, 0, H - 0.3, z)
      for (let x = -X + 1; x < X; x += 1.5) b.add(new THREE.BoxGeometry(0.05, 0.75, 0.05), steel, x, H - 0.6, z, 0, 0, (Math.round(x) % 2 ? 0.6 : -0.6))
    }
    for (const x of [-5, 5]) b.add(new THREE.CylinderGeometry(0.36, 0.36, D, 20), P.std('#a9b0b8', 0.35, 0.8), x, H - 1.4, cz, 0, Math.PI / 2)
    for (const x of [-9.5, 9.5]) b.block(P.std('#c79a2e', 0.5, 0.4), 0.5, 0.06, D, x, H - 1.6, cz)
    for (let z = ZF - 3; z > ZB; z -= 4.2)
      for (const x of [-10.5, -2.6, 2.6, 10.5]) {
        b.block(tiDark, 2.4, 0.08, 0.3, x, H - 2.3, z)
        b.block(warm, 2.3, 0.02, 0.2, x, H - 2.315, z)
      }
    // metallic walkways (perforated) with cyan edge lights
    b.block(perf, 2.4, 0.02, D, 0, 0, cz)
    b.block(perf, X * 2 - 1, 0.02, 2.4, 0, 0, CORE.z)
    for (const s of [-1, 1]) {
      b.block(cyan, 0.03, 0.025, D, s * 1.22, 0, cz)
      b.block(cyan, X * 2 - 1, 0.025, 0.03, 0, 0, CORE.z + s * 1.22)
    }
    // glass laboratory partitions (with openings)
    for (const s of [-1, 1]) {
      const x = s * 6
      glassWall(b, glass, ti, x, -0.6, x, -4.6, 3.4)
      glassWall(b, glass, ti, x, -8.2, x, -12.8, 3.4)
      glassWall(b, glass, ti, x, -13.2, x, -17.2, 3.4)
      glassWall(b, glass, ti, x, -21.4, x, -25.8, 3.4)
      glassWall(b, glass, ti, x, -13.0, s * X, -13.0, 3.4)
      b.block(cyan, 0.04, 0.04, 12.2, x, 3.4, -12.6)
    }

    // ---- Intelligence Core platform and the table of human work
    b.cyl(tiDark, 3.1, 3.25, 0.22, CORE.x, 0, CORE.z, 72)
    b.cyl(P.std('#d4b477', 0.3, 1), 3.12, 3.12, 0.015, CORE.x, 0.22, CORE.z, 72)
    b.add(new THREE.RingGeometry(2.82, 2.95, 72), cyan, CORE.x, 0.232, CORE.z, 0, -Math.PI / 2)
    b.add(new THREE.RingGeometry(1.5, 1.54, 64), cyan, CORE.x, 0.232, CORE.z, 0, -Math.PI / 2)
    b.collideCircle(CORE.x, CORE.z, 3.3)
    b.cyl(white, 1.05, 1.05, 0.05, CORE.x, 0.95, CORE.z, 48)
    b.cyl(ti, 0.18, 0.3, 0.73, CORE.x, 0.22, CORE.z, 20)
    const r = rand(8)
    const books = ['#7a2e2e', '#2e4a7a', '#3e6b3a', '#a0782c', '#5a3a6e', '#c9b48a'].map((c) => P.std(c, 0.75))
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2
      const d = 0.35 + r() * 0.5
      b.block(books[i % 6], 0.17, 0.035 + r() * 0.03, 0.24, CORE.x + Math.sin(a) * d, 1.0, CORE.z + Math.cos(a) * d, a)
    }
    const paper = P.std('#f3efe4', 0.9)
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2
      const d = 0.2 + r() * 0.75
      b.block(paper, 0.21, 0.004, 0.29, CORE.x + Math.sin(a) * d, 1.0, CORE.z + Math.cos(a) * d, a)
    }
    // control terminals around the core
    for (const a of [Math.PI * 0.78, -Math.PI * 0.78]) {
      const x = CORE.x + Math.sin(a) * 3.75
      const z = CORE.z + Math.cos(a) * 3.75
      b.block(tiDark, 0.55, 1.0, 0.4, x, 0, z, a, true)
      b.add(new THREE.PlaneGeometry(0.5, 0.32), P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('assistant')), toneMapped: false })), x + Math.sin(a) * 0.21, 1.1, z + Math.cos(a) * 0.21, a, -0.5)
    }

    // ---- research terminal (the classifier) and the AI artifact
    b.block(white, 1.8, 0.05, 0.8, 4.4, 0.76, -5.2, 0, true)
    for (const s of [-1, 1]) b.block(ti, 0.05, 0.76, 0.7, 4.4 + s * 0.85, 0, -5.2)
    b.block(black, 1.2, 0.72, 0.05, 4.4, 1.02, -5.52)
    b.block(ti, 0.08, 0.26, 0.08, 4.4, 0.8, -5.5)
    b.block(P.std('#30353c', 0.5), 0.5, 0.02, 0.16, 4.4, 0.8, -4.95)
    b.cyl(P.std('#30343a', 0.5), 0.24, 0.24, 0.06, 4.4, 0.46, -4.4, 20)
    b.cyl(steel, 0.03, 0.03, 0.46, 4.4, 0, -4.4, 8)

    // ---- medical lab (front right)
    b.block(white, 2.0, 0.12, 0.75, 9.2, 0.75, -2.4)
    b.block(ti, 0.3, 0.75, 0.3, 9.2, 0, -2.4, 0, true)
    b.block(P.std('#9ec7dd', 0.6), 1.9, 0.1, 0.7, 9.2, 0.87, -2.4)
    b.block(P.std('#9ec7dd', 0.6), 0.5, 0.08, 0.6, 8.45, 0.97, -2.4, 0, false)
    // surgical training system: cart with three articulated arms
    b.block(white, 0.9, 1.1, 0.7, 8.6, 0, -9.6, 0, true)
    for (const [dx, a] of [
      [-0.3, 0.5],
      [0, 0],
      [0.3, -0.5],
    ]) {
      b.add(tube([new THREE.Vector3(8.6 + dx, 1.1, -9.6), new THREE.Vector3(8.6 + dx * 2, 1.7, -9.2 + a * 0.2), new THREE.Vector3(8.6 + dx * 2.6, 1.55, -8.6)], 0.045, 20, 8), white)
      b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8), steel, 8.6 + dx * 2.6, 1.35, -8.6)
    }
    b.block(white, 1.6, 0.06, 0.6, 8.6, 0.78, -7.9)
    b.block(ti, 0.2, 0.78, 0.2, 8.6, 0, -7.9)
    const scan = P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('scan')), toneMapped: false }))
    const health = P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('health')), toneMapped: false }))
    b.block(black, 0.06, 1.1, 1.8, X - 0.35, 1.3, -9.4)
    b.add(new THREE.PlaneGeometry(1.7, 1.0), scan, X - 0.39, 1.85, -9.4, -Math.PI / 2)
    b.block(black, 0.06, 1.0, 1.6, X - 0.35, 1.3, -2.4)
    b.add(new THREE.PlaneGeometry(1.5, 0.9), health, X - 0.39, 1.8, -2.4, -Math.PI / 2)
    // equipment cart with sample racks
    b.block(white, 0.6, 0.9, 0.45, 13.6, 0, -11.6, 0, true)
    for (let i = 0; i < 6; i++) b.cyl(P.glow(['#ff8fa0', '#8fe9ff', '#ffd27a'][i % 3], 1.2), 0.02, 0.02, 0.12, 13.4 + (i % 3) * 0.12, 0.92, -11.6 + Math.floor(i / 3) * 0.12, 8)

    // ---- robotics lab (back right): cell markings, stands, cabinet, console, bench
    const stripe = P.track(new THREE.MeshStandardMaterial({ map: P.tex(hazardTex()), roughness: 0.6 }))
    b.add(new THREE.RingGeometry(1.95, 2.15, 64), stripe, ROBOT.x, 0.012, ROBOT.z, 0, -Math.PI / 2)
    b.collideCircle(ROBOT.x, ROBOT.z, 2.15)
    b.cyl(tiDark, 0.42, 0.5, 0.45, ROBOT.x, 0, ROBOT.z, 24)
    for (const [x, z] of [
      [ROBOT.x - 1.3, ROBOT.z],
      [ROBOT.x + 1.3, ROBOT.z],
    ]) {
      b.block(steel, 0.6, 0.85, 0.6, x, 0, z)
      b.block(white, 0.64, 0.04, 0.64, x, 0.85, z)
    }
    for (const [x, z] of [
      [ROBOT.x - 2.3, ROBOT.z - 1.4],
      [ROBOT.x + 2.3, ROBOT.z - 1.4],
      [ROBOT.x - 2.3, ROBOT.z + 1.6],
      [ROBOT.x + 2.3, ROBOT.z + 1.6],
    ]) {
      b.block(yellow, 0.08, 1.6, 0.08, x, 0, z)
      b.block(black, 0.1, 0.12, 0.1, x, 1.6, z)
    }
    b.block(P.std('#d7dbe0', 0.5, 0.2), 0.8, 1.9, 0.5, 14.4, 0, -16.6, 0, true)
    b.add(new THREE.PlaneGeometry(0.5, 0.32), P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('battery')), toneMapped: false })), 14.4, 1.45, -16.34)
    // operator console with an emergency stop
    b.block(tiDark, 0.8, 1.0, 0.5, 8.2, 0, -16.4, 0.4, true)
    b.add(new THREE.PlaneGeometry(0.62, 0.36), P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('assistant')), toneMapped: false })), 8.2 + Math.sin(0.4) * 0.26, 1.12, -16.4 + Math.cos(0.4) * 0.26, 0.4, -0.55)
    b.cyl(P.std('#d4262b', 0.4), 0.05, 0.05, 0.05, 8.5, 1.0, -16.2, 16)
    b.block(white, 2.4, 0.05, 0.8, 9.0, 0.88, -24.6, 0, true)
    for (const s of [-1, 1]) b.block(steel, 0.05, 0.88, 0.7, 9.0 + s * 1.1, 0, -24.6)
    for (let i = 0; i < 5; i++) b.block(P.std(['#e05a3a', '#3a7fe0', '#e8b931'][i % 3], 0.5, 0.3), 0.12, 0.08, 0.12, 8.2 + i * 0.35, 0.93, -24.5)

    // ---- energy lab (front left): solar frame, grid model, flows
    const cells = P.track(new THREE.MeshStandardMaterial({ map: P.tex(uiTex('cells')), roughness: 0.25, metalness: 0.4 }))
    for (let i = 0; i < 3; i++) {
      b.add(new THREE.BoxGeometry(1.1, 0.04, 1.7), cells, -10.6 + i * 1.25, 1.1, -2.3, 0, 0, 0.45)
      b.block(steel, 0.05, 1.0, 0.05, -10.6 + i * 1.25, 0, -2.0)
    }
    b.collideBox(-9.35, -2.3, 3.9, 1.6)
    b.block(white, 1.8, 0.06, 1.2, -9.4, 0.85, -6.4, 0, true)
    for (const s of [-1, 1]) b.block(ti, 0.06, 0.85, 1.0, -9.4 + s * 0.8, 0, -6.4)
    for (let i = 0; i < 9; i++) b.block(P.std(i % 3 ? '#e8e4da' : '#b7c9d9', 0.6), 0.16, 0.12 + (i % 4) * 0.08, 0.16, -10.0 + (i % 3) * 0.3, 0.91, -6.7 + Math.floor(i / 3) * 0.3)
    const tower = P.std('#eef1f3', 0.4, 0.1)
    const rotors = [
      [-8.6, -10.0, 2.6],
      [-10.4, -10.8, 3.0],
      [-12.2, -10.0, 2.6],
    ].map(([x, z, h]) => {
      b.collideCircle(x, z, 0.3)
      return turbine(b, P, tower, x, z, h, 0)
    })

    // ---- space gallery (back left): orbital display pedestal, mission plaques
    b.cyl(tiDark, 0.6, 0.7, 0.9, -8.6, 0, -23.0, 32, true)
    b.cyl(cyan, 0.62, 0.62, 0.012, -8.6, 0.9, -23.0, 32)
    // ---- inclusion exhibit (near the entrance): captions screen on a stand
    b.block(ti, 0.1, 1.2, 0.1, 4.6, 0, -1.7)
    b.block(black, 1.3, 0.78, 0.05, 4.6, 1.2, -1.72)
    b.add(new THREE.PlaneGeometry(1.2, 0.68), P.track(new THREE.MeshBasicMaterial({ map: P.tex(uiTex('captions')), toneMapped: false })), 4.6, 1.59, -1.69)
    return rotors
  }, [P])
}

function hazardTex() {
  return canvasTex(512, 32, (ctx, w, h) => {
    ctx.fillStyle = '#e8b931'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#16181b'
    for (let x = -h; x < w; x += 32) {
      ctx.beginPath()
      ctx.moveTo(x, h)
      ctx.lineTo(x + 16, h)
      ctx.lineTo(x + 16 + h, 0)
      ctx.lineTo(x + h, 0)
      ctx.fill()
    }
  })
}

/** The Intelligence Core: layered rings of nodes, links that carry signals upward. */
function IntelligenceCore({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const layers = [
      { y: 2.3, r: 1.0, n: 10 },
      { y: 3.3, r: 1.9, n: 16 },
      { y: 4.3, r: 2.5, n: 20 },
      { y: 5.3, r: 2.1, n: 16 },
      { y: 6.2, r: 1.2, n: 10 },
    ]
    const nodes: THREE.Vector3[][] = layers.map((l, li) => Array.from({ length: l.n }, (_, i) => new THREE.Vector3(Math.sin((i / l.n) * Math.PI * 2 + li * 0.3) * l.r, l.y, Math.cos((i / l.n) * Math.PI * 2 + li * 0.3) * l.r)))
    // source points on the table (human work) feed the first layer
    const src = Array.from({ length: 6 }, (_, i) => new THREE.Vector3(Math.sin(i * 1.05) * 0.6, 1.02, Math.cos(i * 1.05) * 0.6))
    const all = nodes.flat()
    const sph = new THREE.SphereGeometry(0.075, 14, 10)
    const nodeMat = P.track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#7feaff').multiplyScalar(1.8), toneMapped: false }))
    const inst = new THREE.InstancedMesh(sph, nodeMat, all.length)
    const m = new THREE.Matrix4()
    all.forEach((p, i) => inst.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
    inst.computeBoundingSphere()
    const pos: number[] = []
    const prog: number[] = []
    const lay: number[] = []
    const seed: number[] = []
    const r = rand(12)
    const link = (a: THREE.Vector3, c: THREE.Vector3, l: number) => {
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z)
      prog.push(0, 1)
      lay.push(l, l + 1)
      const s = r()
      seed.push(s, s)
    }
    for (const s of src) for (let k = 0; k < 3; k++) link(s, nodes[0][Math.floor(r() * nodes[0].length)], -1)
    for (let l = 0; l < nodes.length - 1; l++)
      for (const a of nodes[l])
        for (const c of nodes[l + 1]) {
          if (r() > 0.42) continue
          link(a, c, l)
        }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aT', new THREE.Float32BufferAttribute(prog, 1))
    g.setAttribute('aLayer', new THREE.Float32BufferAttribute(lay, 1))
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1))
    const linkMat = P.track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uBurst: { value: -100 }, uColor: { value: new THREE.Color('#5fe3ff') }, uGold: { value: new THREE.Color('#ffd27a') } },
        vertexShader: /* glsl */ `attribute float aT; attribute float aLayer; attribute float aSeed; varying float vT; varying float vL; varying float vS;
          void main(){ vT = aT; vL = aLayer; vS = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: /* glsl */ `uniform float uTime, uBurst; uniform vec3 uColor, uGold; varying float vT; varying float vL; varying float vS;
          void main(){
            float p = fract(uTime * .3 + vS);
            float pulse = smoothstep(.1, 0., abs(vT - p));
            // activation: a wave climbing one layer every .55 s
            float wave = (uTime - uBurst) / .55 - 1.;
            float front = smoothstep(1.2, 0., abs(wave - vL - vT)) * step(0., uTime - uBurst) * step(uTime - uBurst, 6.);
            vec3 c = uColor * (.16 + pulse * 1.4) + uGold * front * 2.6;
            gl_FragColor = vec4(c, .3 + pulse + front);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    )
    const lines = new THREE.LineSegments(g, linkMat)
    lines.frustumCulled = false
    // titanium rings holding each layer, suspended from the ceiling
    const ringMat = P.std('#59616c', 0.3, 0.9)
    const rings = layers.map((l) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(l.r, 0.025, 8, 96), ringMat)
      t.rotation.x = Math.PI / 2
      t.position.y = l.y
      return t
    })
    const cp: number[] = []
    for (const l of layers)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4
        cp.push(Math.sin(a) * l.r, l.y, Math.cos(a) * l.r, Math.sin(a) * l.r * 0.6, H - 0.9, Math.cos(a) * l.r * 0.6)
      }
    const cg = new THREE.BufferGeometry()
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3))
    const cables = new THREE.LineSegments(cg, P.track(new THREE.LineBasicMaterial({ color: '#8a949f', transparent: true, opacity: 0.5 })))
    // rising signal particles from the table into the network
    const N = 90
    const rise = new THREE.BufferGeometry()
    const rp = new Float32Array(N * 3)
    rise.setAttribute('position', new THREE.BufferAttribute(rp, 3))
    const riseMat = P.track(new THREE.PointsMaterial({ color: new THREE.Color('#9ff0ff').multiplyScalar(2), size: 0.06, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    const particles = new THREE.Points(rise, riseMat)
    particles.frustumCulled = false
    const seeds = Array.from({ length: N }, () => [r(), r() * Math.PI * 2, 0.3 + r() * 0.9])
    // a seated hologram person at the table, facing the visitor
    const holo = P.holo('#7fe3ff', 0.42)
    const person = new THREE.Group()
    const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0) => {
      const o = new THREE.Mesh(geo, holo)
      o.position.set(x, y, z)
      o.rotation.x = rx
      person.add(o)
    }
    add(new THREE.SphereGeometry(0.11, 16, 12), 0, 1.38, 0)
    add(new THREE.CapsuleGeometry(0.15, 0.36, 4, 12), 0, 1.02, 0)
    add(new THREE.CapsuleGeometry(0.07, 0.38, 4, 8), 0.1, 0.62, 0.2, Math.PI / 2)
    add(new THREE.CapsuleGeometry(0.07, 0.38, 4, 8), -0.1, 0.62, 0.2, Math.PI / 2)
    add(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), 0.2, 1.0, 0.18, Math.PI / 2.4)
    add(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), -0.2, 1.0, 0.18, Math.PI / 2.4)
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), 0, 0.48, 0.05)
    person.position.set(0, 0.22, -1.45)
    return { inst, lines, linkMat, rings, cables, particles, rp, seeds, N, person, geos: [sph, g, cg, rise, ...rings.map((t) => t.geometry)] }
  }, [P])
  useEffect(() => () => built.geos.forEach((g) => g.dispose()), [built])
  const group = useRef<THREE.Group>(null)
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const u = built.linkMat.uniforms
    u.uTime.value = t
    const s = since('core')
    u.uBurst.value = s < 7 ? t - s : -100
    const motion = director.reduced ? 0.15 : 1
    if (group.current) group.current.rotation.y += Math.min(dt, 0.1) * 0.05 * motion
    const boost = s < 7 ? 2.5 : 1
    for (let i = 0; i < built.N; i++) {
      const [ph, a, rad] = built.seeds[i]
      const k = (t * 0.18 * boost * motion + ph) % 1
      built.rp[i * 3] = Math.sin(a + k * 2) * rad * (0.4 + k * 0.8)
      built.rp[i * 3 + 1] = 1.05 + k * 1.3
      built.rp[i * 3 + 2] = Math.cos(a + k * 2) * rad * (0.4 + k * 0.8)
    }
    ;(built.particles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
  })
  return (
    <group position={[CORE.x, 0, CORE.z]}>
      <group ref={group} {...clickable('installation')}>
        <primitive object={built.inst} />
        <primitive object={built.lines} />
        {built.rings.map((r, i) => (
          <primitive key={i} object={r} />
        ))}
        <primitive object={built.cables} />
      </group>
      <primitive object={built.particles} />
      <primitive object={built.person} />
    </group>
  )
}

/** A six-axis industrial robot arm; demonstrates a pick-and-place cycle when started. */
function RobotArm({ P }: { P: Palette }) {
  const parts = useMemo(() => {
    const orange = P.std('#e86a1e', 0.4, 0.25)
    const grey = P.std('#3a4048', 0.45, 0.6)
    const steel = P.std('#9aa3ad', 0.3, 0.9)
    const black = P.std('#1b1d20', 0.6)
    const mk = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(geo, m)
      o.position.set(x, y, z)
      o.castShadow = true
      return o
    }
    const base = new THREE.Group()
    base.add(mk(new THREE.CylinderGeometry(0.34, 0.38, 0.22, 32), grey, 0, 0.11, 0))
    const turret = new THREE.Group()
    turret.position.y = 0.22
    turret.add(mk(new THREE.CylinderGeometry(0.28, 0.3, 0.3, 28), orange, 0, 0.15, 0))
    turret.add(mk(rbox(0.36, 0.34, 0.42, 0.06), orange, 0, 0.42, 0))
    base.add(turret)
    const shoulder = new THREE.Group()
    shoulder.position.set(0, 0.5, 0)
    shoulder.add(mk(new THREE.CylinderGeometry(0.16, 0.16, 0.46, 24).rotateZ(Math.PI / 2), grey))
    const upper = mk(rbox(0.2, 0.95, 0.24, 0.07), orange, 0.0, 0.47, 0)
    shoulder.add(upper)
    // hydraulic counterbalance cylinder
    shoulder.add(mk(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 12), steel, -0.18, 0.3, -0.05))
    turret.add(shoulder)
    const elbow = new THREE.Group()
    elbow.position.set(0, 0.95, 0)
    elbow.add(mk(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 22).rotateZ(Math.PI / 2), grey))
    elbow.add(mk(rbox(0.17, 0.17, 0.85, 0.06), orange, 0, 0, 0.4))
    shoulder.add(elbow)
    const wrist = new THREE.Group()
    wrist.position.set(0, 0, 0.85)
    wrist.add(mk(new THREE.SphereGeometry(0.09, 16, 12), grey))
    const flange = mk(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 18).rotateX(Math.PI / 2), steel, 0, 0, 0.1)
    wrist.add(flange)
    const fingers = [-1, 1].map((s) => {
      const f = mk(new THREE.BoxGeometry(0.025, 0.05, 0.12), black, s * 0.04, 0, 0.21)
      wrist.add(f)
      return f
    })
    elbow.add(wrist)
    // the part it carries
    const part = mk(new THREE.BoxGeometry(0.11, 0.11, 0.11), P.std('#3a7fe0', 0.5, 0.3), 0, 0, 0.27)
    wrist.add(part)
    return { base, turret, shoulder, elbow, wrist, fingers, part }
  }, [P])
  useEffect(() => () => parts.base.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [parts])
  useFrame((state) => {
    const s = since('robot')
    const k = director.reduced ? 0.3 : 1
    // keyframes: [time, turret, shoulder, elbow, wrist, grip(0 open..1 closed), carry]
    const K: number[][] = [
      [0, 0, 0.35, -0.5, 1.1, 0, 0],
      [1.6, Math.PI / 2, 0.8, -0.2, 1.0, 0, 0],
      [2.2, Math.PI / 2, 0.8, -0.2, 1.0, 1, 1],
      [3.4, Math.PI / 2, 0.3, -0.6, 1.1, 1, 1],
      [5.4, -Math.PI / 2, 0.3, -0.6, 1.1, 1, 1],
      [6.4, -Math.PI / 2, 0.8, -0.2, 1.0, 1, 1],
      [7.0, -Math.PI / 2, 0.8, -0.2, 1.0, 0, 0],
      [8.0, -Math.PI / 2, 0.3, -0.6, 1.1, 0, 0],
      [9.6, 0, 0.35, -0.5, 1.1, 0, 0],
    ]
    let pose: number[]
    if (s >= 0 && s < 9.6) {
      let i = 0
      while (i < K.length - 2 && K[i + 1][0] <= s) i++
      const a = K[i]
      const c = K[i + 1]
      const u = THREE.MathUtils.smootherstep(s, a[0], c[0])
      pose = a.map((v, j) => v + (c[j] - v) * u)
      pose[6] = a[6]
    } else {
      const t = state.clock.elapsedTime * k
      pose = [Math.sin(t * 0.3) * 0.15, 0.35 + Math.sin(t * 0.5) * 0.04, -0.5, 1.1, 0, 0]
    }
    parts.turret.rotation.y = pose[1]
    parts.shoulder.rotation.x = pose[2]
    parts.elbow.rotation.x = pose[3]
    parts.wrist.rotation.x = pose[4]
    parts.fingers[0].position.x = -0.04 + pose[5] * 0.012
    parts.fingers[1].position.x = 0.04 - pose[5] * 0.012
    parts.part.visible = s >= 0 && s < 9.6 && pose[6] > 0.5
  })
  return (
    <group position={[ROBOT.x, 0.45, ROBOT.z]} {...clickable('demo:robot')}>
      <primitive object={parts.base} />
    </group>
  )
}

/** A detailed satellite, suspended in the space gallery. */
function satellite(P: Palette) {
  const g = new THREE.Group()
  const foil = P.std('#c89b3c', 0.32, 1, { envMapIntensity: 1.4 })
  const white = P.std('#e9ecef', 0.45, 0.1)
  const dark = P.std('#2a2f36', 0.5, 0.6)
  const cells = P.track(new THREE.MeshStandardMaterial({ map: P.tex(uiTex('cells')), roughness: 0.25, metalness: 0.5, side: THREE.DoubleSide }))
  const body = new THREE.Mesh(rbox(1.0, 1.2, 1.0, 0.04), foil)
  g.add(body)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.06, 1.04), white)
  deck.position.y = 0.62
  g.add(deck)
  for (const s of [-1, 1]) {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 10).rotateZ(Math.PI / 2), white)
    boom.position.set(s * 0.85, 0, 0)
    g.add(boom)
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 1.1), cells)
      p.position.set(s * (1.7 + i * 0.95), 0, 0)
      g.add(p)
    }
  }
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 12, 0, Math.PI * 2, 0, 0.75), P.std('#f2f2ee', 0.4, 0.1, { side: THREE.DoubleSide }))
  dish.position.set(0, -0.95, 0.15)
  dish.rotation.x = Math.PI
  g.add(dish)
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 8), white)
  feed.position.set(0, -0.85, 0.15)
  g.add(feed)
  for (const [x, z, h] of [
    [0.3, 0.3, 0.35],
    [-0.28, 0.25, 0.25],
    [0.2, -0.3, 0.3],
  ]) {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, h, 16), dark)
    ins.position.set(x, 0.65 + h / 2, z)
    g.add(ins)
  }
  const thr = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 12), dark)
  thr.position.set(0, -0.68, -0.35)
  thr.rotation.x = Math.PI
  g.add(thr)
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true))
  return g
}

/** Hologram Earth with orbits and moving satellites. */
function OrbitDisplay({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const { tex } = landMask(512)
    P.tex(tex)
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 48, 32),
      P.track(new THREE.ShaderMaterial({ vertexShader: earthVert, fragmentShader: earthFrag, uniforms: { uLand: { value: tex }, uTime: { value: 0 }, uPower: { value: 1 }, uScan: { value: 0.5 }, uCyan: { value: new THREE.Color('#5fe3ff') }, uIvory: { value: new THREE.Color('#f3ead8') }, uDeep: { value: new THREE.Color('#0a3a66') } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })),
    )
    const orbitMat = P.holo('#9fe7ff', 0.45)
    const dotMat = P.glow('#ffd27a', 2.4)
    const orbits = [0.25, 1.0, -0.6].map((tilt, i) => {
      const o = new THREE.Group()
      o.rotation.set(tilt, i * 0.8, 0)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8 + i * 0.16, 0.004, 6, 96), orbitMat)
      ring.rotation.x = Math.PI / 2
      o.add(ring)
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), dotMat)
      dot.position.x = 0.8 + i * 0.16
      const piv = new THREE.Group()
      piv.add(dot)
      piv.userData.speed = 0.6 - i * 0.15
      o.add(piv)
      return o
    })
    return { earth, orbits }
  }, [P])
  useEffect(() => () => built.earth.geometry.dispose(), [built])
  useFrame((state, dt) => {
    const d = Math.min(dt, 0.1) * (director.reduced ? 0.2 : 1)
    built.earth.rotation.y += d * 0.2
    ;(built.earth.material as THREE.ShaderMaterial).uniforms.uScan.value = (state.clock.elapsedTime * 0.12) % 1
    for (const o of built.orbits) {
      const piv = o.children[1]
      piv.rotation.y += d * piv.userData.speed
    }
  })
  return (
    <group position={[-8.6, 1.75, -23.0]}>
      <primitive object={built.earth} />
      {built.orbits.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  )
}

/** Energy flows (illustrative): solar and wind → battery → grid model. */
function EnergyFlows({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const mat = P.track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uBoost: { value: 0 }, uColor: { value: new THREE.Color('#7fffb0') } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: /* glsl */ `uniform float uTime, uBoost; uniform vec3 uColor; varying vec2 vUv;
          void main(){ float d = fract(vUv.x * 14. - uTime * (.6 + uBoost * 1.6)); float dash = smoothstep(.0, .2, d) * smoothstep(.55, .3, d);
            gl_FragColor = vec4(uColor * (.25 + dash * (1.2 + uBoost * 1.5)), .6); }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    )
    const paths = [
      [new THREE.Vector3(-9.4, 1.4, -2.5), new THREE.Vector3(-10.8, 0.25, -4.0), new THREE.Vector3(-12.4, 0.25, -5.4), new THREE.Vector3(-12.9, 0.9, -6.0)],
      [new THREE.Vector3(-10.4, 0.2, -10.4), new THREE.Vector3(-11.8, 0.2, -8.6), new THREE.Vector3(-12.9, 0.9, -7.0)],
      [new THREE.Vector3(-12.7, 1.2, -6.6), new THREE.Vector3(-11.4, 0.95, -6.5), new THREE.Vector3(-10.0, 1.05, -6.5)],
    ].map((p) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 48, 0.035, 8, false), mat))
    return { mat, paths }
  }, [P])
  useEffect(() => () => built.paths.forEach((m) => m.geometry.dispose()), [built])
  useFrame((state) => {
    built.mat.uniforms.uTime.value = state.clock.elapsedTime * (director.reduced ? 0.2 : 1)
    built.mat.uniforms.uBoost.value = since('energy') < 10 ? 1 : 0
  })
  return (
    <group>
      {built.paths.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  )
}

export default function Era2026() {
  const P = usePalette()
  const lang = useStore((s) => s.lang)
  const t = JOURNEY_UI[lang]
  const g = t.scene.galleries
  const lab = useLab(P)
  useTurbines(lab.group, () => (since('energy') < 10 ? 2.5 : 1))
  const sat = useMemo(() => satellite(P), [P])
  useEffect(() => () => sat.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [sat])
  const screen = useMemo(() => new TerminalScreen(), [])
  useEffect(() => () => screen.dispose(), [screen])
  const screenMat = useMemo(() => P.track(new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false })), [P, screen])
  useFrame((state, dt) => {
    screen.update()
    sat.rotation.y += Math.min(dt, 0.1) * 0.08 * (director.reduced ? 0.2 : 1)
    sat.position.y = 4.7 + Math.sin(state.clock.elapsedTime * 0.4) * 0.05
  })

  usePlaceLayout('2026', true, () => ({
    walk: { minX: -X + 0.5, maxX: X - 0.5, minZ: ZB + 0.4, maxZ: ZF - 0.4 },
    boxes: [...lab.boxes, { x: 12.2, z: -5.6, hx: 1.15, hz: 0.5, rot: 0 }, { x: -13.0, z: -6.3, hx: 0.5, hz: 1.4, rot: 0 }, { x: -11.4, z: -19.0, hx: 0.9, hz: 1.4, rot: 0 }],
    circles: [...lab.circles, { x: -4.4, z: -5.2, r: 0.55 }, { x: 4.6, z: -0.4, r: 0.45 }],
    interactables: [
      { id: 'installation', x: CORE.x, y: 2.4, z: CORE.z, range: 6.5, facing: 0.5, view: 9 },
      { id: 'demo:core', x: CORE.x + Math.sin(Math.PI * 0.78) * 3.75, y: 1.1, z: CORE.z + Math.cos(Math.PI * 0.78) * 3.75, range: 2.2, facing: 0.55 },
      { id: 'experience', x: 4.4, y: 1.2, z: -5.2, range: 2.4, facing: 0.55, view: 1.75, frame: { x: 4.78, y: 1.36, z: -5.5 }, frameYaw: 0 },
      { id: 'artifact:2026-ai', x: -4.4, y: 1.4, z: -5.2, range: 2.6, facing: 0.55 },
      { id: 'artifact:2026-medical', x: 12.2, y: 1.0, z: -5.6, range: 3.0, facing: 0.5 },
      { id: 'artifact:2026-space', x: -11.4, y: 1.4, z: -19.0, range: 3.2, facing: 0.5 },
      { id: 'artifact:2026-energy', x: -13.0, y: 1.0, z: -6.3, range: 3.0, facing: 0.5 },
      { id: 'artifact:2026-inclusion', x: 4.6, y: 1.1, z: -0.4, range: 2.4, facing: 0.55 },
      { id: 'demo:robot', x: 8.2, y: 1.1, z: -16.4, range: 2.6, facing: 0.5 },
      { id: 'demo:energy', x: -9.4, y: 1.0, z: -6.4, range: 2.4, facing: 0.5 },
      { id: 'next', x: 0, y: 1.4, z: ZB + 0.2, range: 3.4, facing: 0.55 },
      { id: 'door', x: 0, y: 1.4, z: ZF - 0.2, range: 3.4, facing: 0.55 },
    ],
  }))

  const sign = { bg: '#11171e', fg: '#9fefff', font: FONT.sans, weight: '700' }
  return (
    <group>
      <primitive object={lab.group} />
      <IntelligenceCore P={P} />
      <RobotArm P={P} />
      <OrbitDisplay P={P} />
      <EnergyFlows P={P} />
      <primitive object={sat} position={[-9.8, 4.7, -16.6]} scale={0.8} />
      {/* the research terminal's live screen */}
      <mesh material={screenMat} position={[4.4, 1.38, -5.49]} {...clickable('experience')}>
        <planeGeometry args={[1.12, 0.66]} />
      </mesh>
      {/* artifacts */}
      <Station id="2026-ai" model="network2026" P={P} x={-4.4} z={-5.2} color="#3fd0ff" />
      <Station id="2026-medical" model="scanner2026" P={P} x={13.2} z={-5.6} ry={-Math.PI / 2} plinth="none" color="#3fd0ff" />
      <Station id="2026-space" model="telescope2026" P={P} x={-11.4} z={-19.0} ry={Math.PI / 2} plinth="none" color="#3fd0ff" />
      <Station id="2026-energy" model="battery2026" P={P} x={-13.0} z={-6.0} ry={Math.PI / 2} plinth="none" color="#3fd0ff" />
      <Station id="2026-inclusion" model="braille2026" P={P} x={4.6} z={-0.4} color="#3fd0ff" />
      {/* signage */}
      <Sign key={`core-${lang}`} P={P} lines={[g.core]} w={3.4} h={0.42} pos={[0, 0.62, CORE.z + 3.32]} rx={-0.4} opts={{ ...sign, fg: '#ffd27a', font: FONT.display }} />
      <Sign key={`ill-${lang}`} P={P} lines={[t.scene.illustrative]} w={2.4} h={0.16} pos={[0, 0.26, CORE.z + 3.27]} rx={-Math.PI / 2 + 0.3} opts={{ bg: '#0b1016', fg: '#9fefff', font: FONT.sans }} />
      <Sign key={`med-${lang}`} P={P} lines={[g.medical]} w={3.2} h={0.42} pos={[6.06, 3.0, -6.4]} ry={Math.PI / 2} opts={sign} />
      <Sign key={`rob-${lang}`} P={P} lines={[g.robotics]} w={3.2} h={0.42} pos={[6.06, 3.0, -19.3]} ry={Math.PI / 2} opts={sign} />
      <Sign key={`spa-${lang}`} P={P} lines={[g.space]} w={3.2} h={0.42} pos={[-6.06, 3.0, -19.3]} ry={-Math.PI / 2} opts={sign} />
      <Sign key={`ene-${lang}`} P={P} lines={[g.energy]} w={3.2} h={0.42} pos={[-6.06, 3.0, -6.4]} ry={-Math.PI / 2} opts={sign} />
      <Sign key={`inc-${lang}`} P={P} lines={[g.inclusion]} w={1.4} h={0.18} pos={[4.6, 2.12, -1.69]} opts={sign} />
      <Sign key={`ter-${lang}`} P={P} lines={[g.terminal]} w={1.2} h={0.16} pos={[4.4, 1.82, -5.5]} opts={sign} />
      {/* the threshold notice above the portal to 2036 */}
      <Sign key={`bey-${lang}`} P={P} lines={[t.scene.beyond]} w={4.6} h={0.42} pos={[0, 4.35, ZB + 0.06]} opts={{ bg: '#9fe7c4', fg: '#041510', font: FONT.sans, weight: '700' }} />
      <Sign key={`spec-${lang}`} P={P} lines={[t.speculative]} w={4.6} h={0.26} pos={[0, 3.9, ZB + 0.06]} opts={{ bg: '#0b1016', fg: '#9fe7c4', font: FONT.sans, weight: '700' }} />
      <TimeDoor id="next" P={P} pos={[0, 0, ZB + 0.08]} color="#7fdc9a" label={`2036 — ${ERAS['2036'].text[lang].title}`} w={2.4} h={2.95} />
      <TimeDoor id="door" P={P} pos={[0, 0, ZF - 0.08]} ry={Math.PI} color="#d4b477" label={t.hud.corridor} w={2.4} h={2.95} />
      <Dust count={160} box={[-X + 0.5, X - 0.5, 0.3, 5.5, ZB + 0.5, ZF - 0.5]} color="#bff4ff" size={2.2} />
      <PlaceReady place="2026" />
    </group>
  )
}
