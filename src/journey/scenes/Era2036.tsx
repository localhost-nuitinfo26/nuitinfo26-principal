import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { landMask } from '../../atrium/earth'
import { director } from '../../state/director'
import { journeyRuntime as rt } from '../../state/journey'
import { useStore } from '../../state/store'
import { ERAS } from '../content'
import { JOURNEY_UI } from '../content/strings'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Builder, tube } from '../kit/builder'
import type { Palette } from '../kit/palette'
import { canvasTex, rand, rr, tileTex } from '../kit/textures'
import { uiTex } from '../models/screens'
import { simulate } from '../sim'
import { arcWall, at, flowMat, glassWall, leafTex, rippleNormalTex, roundRect, SkyDome, slab, solarTex, Trees, turbine, useTurbines, uvScale } from './common'
import { clickable, noCast, PlaceReady, Sign, Station, TimeDoor, useBuilt, usePalette, usePlaceLayout } from './kit'

/**
 * 2036 — The Great Transition (imagined scenario). An open-air city district
 * (≈ 48 × 50 m walkable, inside a ring of terraced residences and a distant
 * skyline): a pedestrian plaza around the Sustainable City model, a transit
 * station with a level-boarding shuttle, a smart-agriculture greenhouse, a
 * water-security pavilion, an assistive-technology pavilion and, at the end
 * of the plaza, the monumental gateway to 2046. Everything is procedural.
 */
const TRACK_X = 21.4
const STOP_Z = -10
const CITY = { x: 0, z: -16 }
const TABLE_Y = 0.95
const GATE_Z = -42.2
const SUN = { dir: [-14, 12, 6] as [number, number, number], color: '#fff2d0' }
const rbox = (w: number, h: number, d: number, r: number, s = 3) => new RoundedBoxGeometry(w, h, d, s, r)
const since = (name: string) => performance.now() / 1000 - (rt.demos[name] ?? -1e9)
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const _up = new THREE.Vector3(0, 1, 0)

/* ------------------------------------------------------------------ */
/* geometry helpers                                                     */

/** A wedge (ramp) rising along +z over `len`, `width` wide toward −x. */
function wedge(len: number, h: number, width: number) {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.lineTo(len, 0)
  s.lineTo(len, h)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false }).rotateY(-Math.PI / 2)
}

/** A flat ribbon following a curve (for the model's river). */
function ribbon(curve: THREE.Curve<THREE.Vector3>, width: number, n = 64) {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const p = new THREE.Vector3()
  const t = new THREE.Vector3()
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, p)
    curve.getTangentAt(i / n, t)
    const nx = -t.z
    const nz = t.x
    const l = Math.hypot(nx, nz) || 1
    pos.push(p.x + (nx / l) * width, p.y, p.z + (nz / l) * width, p.x - (nx / l) * width, p.y, p.z - (nz / l) * width)
    uv.push(0, i / 8, 1, i / 8)
    if (i < n) {
      const a = i * 2
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/* ------------------------------------------------------------------ */
/* textures (all drawn here, no images)                                 */

/** One storey of a residential facade, 6 m wide: glass bays, curtains, plants. */
function facadeTex(seed: number, tint = '#9cc3d8') {
  const r = rand(seed)
  const t = canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ece8de'
    ctx.fillRect(0, 0, w, h)
    const bw = w / 4
    for (let i = 0; i < 4; i++) {
      const x = i * bw + 6
      const gw = bw - 12
      const g = ctx.createLinearGradient(0, 16, 0, h - 8)
      g.addColorStop(0, '#dcebf3')
      g.addColorStop(0.45, tint)
      g.addColorStop(1, '#4d6f80')
      ctx.fillStyle = g
      ctx.fillRect(x, 16, gw, h - 24)
      const k = r()
      if (k < 0.3) {
        ctx.fillStyle = 'rgba(240,226,200,0.6)'
        ctx.fillRect(x + gw * 0.6, 16, gw * 0.4, h - 24)
      } else if (k < 0.5) {
        ctx.fillStyle = 'rgba(255,214,160,0.35)'
        ctx.fillRect(x + 4, h * 0.45, gw - 8, h * 0.4)
      }
      if (r() < 0.45) {
        ctx.fillStyle = '#4f8a46'
        for (let j = 0; j < 6; j++) {
          ctx.beginPath()
          ctx.arc(x + 10 + r() * (gw - 20), h - 34 + r() * 10, 7 + r() * 8, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.fillStyle = '#d9d4c8'
      ctx.fillRect(x + gw / 2 - 2, 16, 4, h - 24)
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.fillRect(x, h - 58, gw, 3)
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  // extruded side walls map u = metres along the wall, v = 1 − height: one tile = 6 m × one storey
  t.repeat.set(1 / 6, -1 / 2.9)
  t.offset.set(0, 0.345)
  return t
}

/** Concentric stone paving with a brass inlay (the plaza). */
function plazaTex() {
  const r = rand(17)
  return canvasTex(1024, 1024, (ctx, w) => {
    ctx.fillStyle = '#d9d2c3'
    ctx.fillRect(0, 0, w, w)
    const c = w / 2
    const rings = 14
    ctx.lineWidth = 2
    for (let i = rings; i >= 1; i--) {
      const R = (i / rings) * c
      const tone = 196 + Math.floor(r() * 24) - (i % 3 === 0 ? 20 : 0)
      ctx.fillStyle = `rgb(${tone + 8},${tone + 2},${tone - 10})`
      ctx.beginPath()
      ctx.arc(c, c, R, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(90,80,64,0.35)'
      ctx.stroke()
      const n = 8 + i * 4
      const r0 = ((i - 1) / rings) * c
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + i * 0.13
        ctx.beginPath()
        ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0)
        ctx.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R)
        ctx.stroke()
      }
    }
    ctx.strokeStyle = '#b8955a'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(c, c, w * 0.43, 0, Math.PI * 2)
    ctx.stroke()
  })
}

function tactileTex() {
  return canvasTex(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#e2b62e'
      ctx.fillRect(0, 0, w, h)
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = '#c4961a'
          ctx.beginPath()
          ctx.arc(16 + x * 32, 16 + y * 32, 9, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = 'rgba(255,255,255,0.35)'
          ctx.beginPath()
          ctx.arc(13 + x * 32, 13 + y * 32, 3, 0, Math.PI * 2)
          ctx.fill()
        }
    },
    { repeat: [1, 1] },
  )
}

/* pictograms for maps and screens (no text: language-neutral) */
function picto(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s / 20, s / 20)
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.beginPath()
  if (kind === 'drop') {
    ctx.moveTo(0, -10)
    ctx.bezierCurveTo(6, -2, 8, 2, 8, 4)
    ctx.arc(0, 4, 8, 0, Math.PI)
    ctx.bezierCurveTo(-8, 2, -6, -2, 0, -10)
    ctx.fill()
  } else if (kind === 'leaf') {
    ctx.ellipse(0, 0, 10, 5.5, -0.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.beginPath()
    ctx.moveTo(-7, 5)
    ctx.lineTo(7, -5)
    ctx.stroke()
  } else if (kind === 'tram') {
    rr(ctx, -10, -9, 20, 15, 4)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.fillRect(-7, -6, 14, 5)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(-5, 9, 2.6, 0, Math.PI * 2)
    ctx.arc(5, 9, 2.6, 0, Math.PI * 2)
    ctx.fill()
  } else if (kind === 'access') {
    ctx.arc(-1, -8, 2.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-2, -4)
    ctx.lineTo(-2, 3)
    ctx.lineTo(6, 3)
    ctx.lineTo(8, 9)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(-2, 5, 7, 0.4, Math.PI * 1.6)
    ctx.stroke()
  } else if (kind === 'book') {
    ctx.moveTo(0, -6)
    ctx.lineTo(-10, -8)
    ctx.lineTo(-10, 7)
    ctx.lineTo(0, 9)
    ctx.lineTo(10, 7)
    ctx.lineTo(10, -8)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'
    ctx.beginPath()
    ctx.moveTo(0, -6)
    ctx.lineTo(0, 9)
    ctx.stroke()
  } else if (kind === 'arch') {
    ctx.lineWidth = 3.4
    ctx.moveTo(-9, 10)
    ctx.quadraticCurveTo(0, -22, 9, 10)
    ctx.stroke()
  } else if (kind === 'city') {
    ctx.fillRect(-10, -2, 6, 12)
    ctx.fillRect(-3, -9, 6, 19)
    ctx.fillRect(4, -5, 6, 15)
  } else if (kind === 'bike') {
    ctx.arc(-6, 4, 5, 0, Math.PI * 2)
    ctx.moveTo(11, 4)
    ctx.arc(6, 4, 5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-6, 4)
    ctx.lineTo(-1, -4)
    ctx.lineTo(5, -4)
    ctx.lineTo(6, 4)
    ctx.moveTo(-1, -4)
    ctx.lineTo(1, 4)
    ctx.stroke()
  } else if (kind === 'sun') {
    ctx.arc(0, 0, 5, 0, Math.PI * 2)
    ctx.fill()
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8)
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11)
      ctx.stroke()
    }
  } else if (kind === 'person') {
    ctx.arc(0, -7, 3.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-6, 10)
    ctx.quadraticCurveTo(0, -6, 6, 10)
    ctx.fill()
  } else if (kind === 'coin') {
    ctx.arc(0, 0, 9, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, 4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** The district plan for the wayfinding totem and the tactile map (forward = up). */
function districtMapTex() {
  return canvasTex(512, 512, (ctx, w) => {
    const k = w / 52
    const X = (x: number) => (x + 26) * k
    const Y = (z: number) => (z + 46) * k
    ctx.fillStyle = '#c9d8b8'
    ctx.fillRect(0, 0, w, w)
    ctx.fillStyle = '#ece6d8'
    ctx.fillRect(X(-23), Y(-44), 43 * k, 50 * k)
    ctx.fillStyle = '#e0d4bc'
    ctx.beginPath()
    ctx.arc(X(0), Y(-16), 10 * k, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#b8955a'
    ctx.lineWidth = 3
    ctx.stroke()
    const area = (x0: number, z0: number, x1: number, z1: number, c: string) => {
      ctx.fillStyle = c
      rr(ctx, X(x0), Y(z0), (x1 - x0) * k, (z1 - z0) * k, 6)
      ctx.fill()
    }
    area(-21.8, -13.6, -12.8, -6.4, '#7fb069')
    area(-21, -33, -11, -22, '#5fa8d3')
    area(9.5, -33, 19, -22, '#9a86c9')
    area(17.4, -16.5, 20, -3.5, '#4fb3a1')
    area(-10, -6, -5, -1.5, '#e0b25a')
    area(-4.1, -38.5, -2.7, -27, '#7cc4e4')
    area(2.7, -38.5, 4.1, -27, '#7cc4e4')
    ctx.strokeStyle = '#6f7a84'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(X(TRACK_X), 0)
    ctx.lineTo(X(TRACK_X), w)
    ctx.stroke()
    ctx.fillStyle = '#f4f1e8'
    ctx.beginPath()
    ctx.arc(X(0), Y(-16), 2.8 * k, 0, Math.PI * 2)
    ctx.fill()
    picto(ctx, 'city', X(0), Y(-16), 26, '#3a4a5a')
    picto(ctx, 'leaf', X(-17.3), Y(-10), 30, '#ffffff')
    picto(ctx, 'drop', X(-16), Y(-27.5), 30, '#ffffff')
    picto(ctx, 'access', X(14.2), Y(-27.5), 30, '#ffffff')
    picto(ctx, 'tram', X(18.7), Y(-10), 24, '#ffffff')
    picto(ctx, 'book', X(-7.5), Y(-3.8), 22, '#ffffff')
    picto(ctx, 'arch', X(0), Y(-42.5), 30, '#b8955a')
    ctx.fillStyle = '#d64545'
    ctx.beginPath()
    ctx.arc(X(0), Y(2), 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#d64545'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(X(0), Y(2), 16, 0, Math.PI * 2)
    ctx.stroke()
  })
}

/** West Africa (Natural Earth land mask): the Sahel band highlighted, Nouakchott marked. */
function sahelTex() {
  const { isLand, tex } = landMask(1024)
  tex.dispose()
  return canvasTex(512, 300, (ctx, w, h) => {
    const img = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const lon = -20 + (x / w) * 45
        const lat = 30 - (y / h) * 26
        const land = isLand(lon, lat)
        const sahel = land && lat > 12 && lat < 18
        const i = (y * w + x) * 4
        const c = !land ? [16, 44, 70] : sahel ? ((x + y) % 7 < 2 ? [170, 160, 80] : [196, 182, 104]) : [214, 196, 150]
        img.data[i] = c[0]
        img.data[i + 1] = c[1]
        img.data[i + 2] = c[2]
        img.data[i + 3] = 255
      }
    ctx.putImageData(img, 0, 0)
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'
    for (let lon = -20; lon <= 25; lon += 5) {
      const x = ((lon + 20) / 45) * w
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    const px = ((-15.98 + 20) / 45) * w
    const py = ((30 - 18.09) / 26) * h
    ctx.fillStyle = '#ff6a3d'
    ctx.beginPath()
    ctx.arc(px, py, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ff6a3d'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(px, py, 12, 0, Math.PI * 2)
    ctx.stroke()
    picto(ctx, 'drop', w - 40, 36, 30, '#7fd0ff')
  })
}

function moistureTex() {
  return canvasTex(512, 288, (ctx, w, h) => {
    ctx.fillStyle = '#0f1d17'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    for (let x = 40; x < w; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 30)
      ctx.lineTo(x, h - 24)
      ctx.stroke()
    }
    ctx.setLineDash([8, 6])
    ctx.strokeStyle = '#e8c547'
    ctx.beginPath()
    ctx.moveTo(30, 160)
    ctx.lineTo(w - 20, 160)
    ctx.stroke()
    ctx.setLineDash([])
    for (const [col, ph] of [
      ['#7fdc9a', 0],
      ['#7fd0ff', 1.7],
    ] as const) {
      ctx.strokeStyle = col
      ctx.lineWidth = 3
      ctx.beginPath()
      for (let x = 30; x < w - 20; x += 4) {
        const t = (x - 30) / 90 + ph
        const saw = 1 - (t % 1)
        const y = 110 + saw * 70 + Math.sin(t * 3) * 6
        if (x === 30) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    picto(ctx, 'leaf', 40, 22, 24, '#7fdc9a')
    picto(ctx, 'drop', 80, 22, 22, '#7fd0ff')
    picto(ctx, 'sun', w - 34, 24, 26, '#ffd27a')
  })
}

function stationScreenTex() {
  return canvasTex(512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#0d1b24'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#4fb3a1'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(40, 110)
    ctx.lineTo(w - 40, 110)
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const x = 40 + (i * (w - 80)) / 5
      ctx.fillStyle = i === 2 ? '#ffd27a' : '#e8f4f2'
      ctx.beginPath()
      ctx.arc(x, 110, i === 2 ? 13 : 8, 0, Math.PI * 2)
      ctx.fill()
    }
    picto(ctx, 'tram', 150, 62, 34, '#4fb3a1')
    picto(ctx, 'access', w - 110, 160, 26, '#e8f4f2')
    picto(ctx, 'bike', w - 60, 160, 26, '#e8f4f2')
    picto(ctx, 'leaf', 50, 160, 22, '#7fdc9a')
  })
}

function destTex() {
  return canvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0b0f12'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffbf5a'
    ctx.beginPath()
    ctx.arc(34, h / 2, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0b0f12'
    ctx.font = '700 32px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('2', 34, h / 2 + 2)
    ctx.strokeStyle = '#ffbf5a'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(74, h / 2)
    ctx.lineTo(176, h / 2)
    ctx.lineTo(160, h / 2 - 12)
    ctx.moveTo(176, h / 2)
    ctx.lineTo(160, h / 2 + 12)
    ctx.stroke()
    picto(ctx, 'leaf', 214, h / 2, 30, '#7fdc9a')
  })
}

/** The city terminal's screen: the four results of the simulation, redrawn live. */
class SimScreen {
  canvas = document.createElement('canvas')
  texture: THREE.CanvasTexture
  private key = ''
  constructor() {
    this.canvas.width = 512
    this.canvas.height = 320
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.update()
  }
  update() {
    const c = rt.city
    const key = `${c.energy}|${c.transport}|${c.water}`
    if (key === this.key) return
    this.key = key
    const out = simulate(c)
    const ctx = this.canvas.getContext('2d')!
    const w = this.canvas.width
    const h = this.canvas.height
    ctx.fillStyle = '#0e1a16'
    ctx.fillRect(0, 0, w, h)
    const rows: [string, number, string][] = [
      ['leaf', out.air, '#7fdc9a'],
      ['drop', out.reserves, '#7fd0ff'],
      ['person', out.access, '#ffd27a'],
      ['coin', out.cost, '#ff8a6a'],
    ]
    rows.forEach(([icon, v, col], i) => {
      const y = 46 + i * 68
      picto(ctx, icon, 40, y, 30, col)
      ctx.fillStyle = 'rgba(255,255,255,0.1)'
      ctx.fillRect(80, y - 14, 340, 28)
      ctx.fillStyle = col
      ctx.fillRect(80, y - 14, 3.4 * v, 28)
      ctx.fillStyle = '#e8f4ef'
      ctx.font = '700 30px sans-serif'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(v), 436, y + 1)
    })
    this.texture.needsUpdate = true
  }
  dispose() {
    this.texture.dispose()
  }
}

/* ------------------------------------------------------------------ */
/* the district (static, merged per material)                           */

type Mats = ReturnType<typeof districtMats>

function districtMats(P: Palette) {
  const stone = P.tex(tileTex('stone', 7))
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping
  const grass = P.tex(tileTex('grass', 3))
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping
  const deck = P.tex(tileTex('deck', 4))
  deck.wrapS = deck.wrapT = THREE.RepeatWrapping
  const ripple = P.tex(rippleNormalTex())
  return {
    stone: noCast(P.std('#c4bcad', 0.85, 0, { map: stone })),
    plaza: noCast(P.std('#cfc6b6', 0.78, 0, { map: P.tex(plazaTex()) })),
    grass: noCast(P.std('#c9d4b4', 0.95, 0, { map: grass })),
    dais: noCast(P.std('#d3cbb9', 0.7)),
    ivory: P.std('#e2dbcc', 0.55, 0.02),
    ivory2: P.std('#e2dbcc', 0.55, 0.02, { side: THREE.DoubleSide }),
    wood: P.std('#ffffff', 0.72, 0, { map: deck }),
    woodDS: P.std('#ffffff', 0.72, 0, { map: deck, side: THREE.DoubleSide }),
    timber: P.std('#a8774a', 0.65),
    steel: P.std('#a3abb3', 0.35, 0.85),
    darkSteel: P.std('#4a5056', 0.45, 0.7),
    glass: P.glass('#cfe7f2', 0.2),
    gold: P.std('#d4b477', 0.3, 1),
    green: P.std('#ffffff', 0.9, 0, { map: P.tex(leafTex(5)) }),
    greenDS: P.std('#ffffff', 0.9, 0, { map: P.tex(leafTex(9)), side: THREE.DoubleSide }),
    shrub: P.std('#5b9447', 0.85, 0, { flatShading: true }),
    shrub2: P.std('#7aa85a', 0.85, 0, { flatShading: true }),
    solar: P.std('#ffffff', 0.25, 0.5, { map: P.tex(solarTex()) }),
    soil: P.std('#5a4330', 0.95),
    water: P.std('#3d86a8', 0.05, 0.3, { normalMap: ripple, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.4 }),
    tactile: noCast(P.std('#ffffff', 0.7, 0, { map: P.tex(tactileTex()) })),
    rail: P.std('#b8bec4', 0.3, 0.9),
    white: P.std('#e4e4df', 0.4, 0.05),
    teal: P.std('#2f8f7a', 0.5, 0.1),
    tank: P.std('#d9d5c9', 0.5, 0.05),
    black: P.std('#22262b', 0.5, 0.3),
    concrete: P.std('#b5afa2', 0.85),
    rubber: P.std('#24272b', 0.8),
    upholstery: P.std('#2f6f78', 0.8),
    warm: noCast(P.glow('#fff1d6', 1.4)),
    cyan: noCast(P.glow('#7fe8ff', 1.5)),
    uv: noCast(P.glow('#b48cff', 1.6)),
    paint: noCast(P.std('#f4f4ef', 0.6)),
    red: P.std('#c9473a', 0.5),
    blue: P.std('#3a6fb0', 0.5),
    yellow: P.std('#e2b62e', 0.5),
    ripple,
  }
}

function ground(b: Builder, M: Mats) {
  b.add(uvScale(new THREE.PlaneGeometry(420, 420), 105, 105), M.grass, 0, -0.03, -20, 0, -Math.PI / 2)
  b.add(uvScale(new THREE.PlaneGeometry(49, 54), 16, 18), M.stone, 0, 0, -19, 0, -Math.PI / 2)
  b.add(new THREE.CircleGeometry(10, 96), M.plaza, CITY.x, 0.006, CITY.z, 0, -Math.PI / 2)
  // lawns
  for (const [x0, z0, x1, z1] of [
    [-22.5, -15.2, -11.5, -20.6],
    [-22.5, -35.5, -11.5, -41.5],
    [9.5, -35.5, 19.5, -41.5],
    [-22.5, -1.4, -11.5, 5.5],
  ]) {
    const w = x1 - x0
    const d = Math.abs(z1 - z0)
    b.add(uvScale(new THREE.PlaneGeometry(w, d), w / 4, d / 4), M.grass, (x0 + x1) / 2, 0.004, (z0 + z1) / 2, 0, -Math.PI / 2)
  }
  // tactile guidance lines from the arrival to the plaza and the pavilions
  for (const [x, z, w, d] of [
    [0.9, -3.2, 0.3, 10.4],
    [6.9, -27.5, 5.2, 0.3],
    [-8.6, -27.5, 4.6, 0.3],
  ]) b.add(uvScale(new THREE.PlaneGeometry(w, d), w / 0.3, d / 0.3), M.tactile, x, 0.008, z, 0, -Math.PI / 2)
  // the transit line: a grass bed with two rails
  b.add(uvScale(new THREE.PlaneGeometry(2.8, 180), 0.7, 45), M.grass, TRACK_X, 0.01, -40, 0, -Math.PI / 2)
  for (const s of [-1, 1]) b.block(M.rail, 0.08, 0.1, 180, TRACK_X + s * 0.72, 0, -40)
  // a zebra crossing over the line, with a crossing signal
  for (let i = 0; i < 4; i++) b.block(M.paint, 0.45, 0.012, 2.6, 20.2 + i * 0.9, 0.01, -19.6)
  b.cyl(M.darkSteel, 0.05, 0.05, 2.6, 23.6, 0, -18.2, 10)
  b.block(M.black, 0.26, 0.5, 0.18, 23.6, 2.2, -18.2)
  b.block(noCast(new THREE.MeshBasicMaterial({ color: new THREE.Color('#6dffa0').multiplyScalar(1.6), toneMapped: false })), 0.16, 0.16, 0.02, 23.6, 2.45, -18.1)
}

function arrival(b: Builder, M: Mats) {
  // a curved wall behind the corridor door, planted on both sides
  b.add(new THREE.CylinderGeometry(6, 6, 4.6, 36, 1, true, Math.PI - 0.62, 1.24), M.ivory, 0, 2.3, 11.6)
  for (const [a0, a1] of [
    [Math.PI - 0.6, Math.PI - 0.24],
    [Math.PI + 0.24, Math.PI + 0.6],
  ])
    b.add(new THREE.CylinderGeometry(5.97, 5.97, 3.2, 16, 1, true, a0, a1 - a0), M.greenDS, 0, 2.1, 11.6)
  b.collideBox(0, 6.0, 7.4, 0.6)
  // a lens-shaped canopy over the arrival
  const lens = new THREE.Shape()
  lens.absellipse(0, 0, 5.4, 3.3, 0, Math.PI * 2, false, 0)
  b.add(slab(lens, 0.22, 48), M.ivory, 0, 3.9, 3.0)
  b.add(new THREE.ShapeGeometry(lens, 48), M.wood, 0, 3.895, 3.0, 0, Math.PI / 2)
  for (const s of [-1, 1]) b.cyl(M.white, 0.08, 0.13, 3.9, s * 4.1, 0, 1.4, 14, true)
  // wayfinding totem (map + speculative banner added in the scene)
  b.add(rbox(1.0, 2.3, 0.16, 0.06, 2), M.ivory, 3.6, 1.15, -0.6, -0.25)
  b.collideCircle(3.6, -0.6, 0.55)
  // recycling bins
  for (const [i, m] of [M.teal, M.blue, M.yellow].entries()) {
    b.cyl(m, 0.22, 0.2, 0.86, -4.9 + i * 0.52, 0, 3.6, 16)
    b.cyl(M.darkSteel, 0.23, 0.23, 0.05, -4.9 + i * 0.52, 0.86, 3.6, 16)
  }
  b.collideBox(-4.38, 3.6, 1.6, 0.5)
}

function cityPavilion(b: Builder, M: Mats) {
  const { x, z } = CITY
  b.cyl(M.dais, 5.8, 5.85, 0.1, x, 0, z, 96)
  b.add(new THREE.RingGeometry(5.55, 5.65, 96), M.gold, x, 0.104, z, 0, -Math.PI / 2)
  // the model table
  b.cyl(M.white, 2.75, 2.45, 0.85, x, 0.1, z, 72)
  b.add(new THREE.TorusGeometry(2.75, 0.05, 8, 96), M.timber, x, TABLE_Y, z, 0, Math.PI / 2)
  b.add(new THREE.RingGeometry(2.56, 2.66, 96), M.cyan, x, TABLE_Y + 0.003, z, 0, -Math.PI / 2)
  b.collideCircle(x, z, 3.0)
  // six slender columns and a lens-shaped ring canopy (lathe)
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3
    b.cyl(M.white, 0.1, 0.17, 4.6, x + Math.sin(a) * 5.3, 0.1, z + Math.cos(a) * 5.3, 14, true)
  }
  const prof = [
    [3.4, 4.78],
    [4.5, 4.98],
    [5.7, 4.9],
    [6.5, 4.6],
    [6.45, 4.5],
    [5.7, 4.66],
    [4.5, 4.66],
    [3.4, 4.6],
    [3.4, 4.78],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  b.add(new THREE.LatheGeometry(prof, 64), M.ivory2, x, 0, z)
  b.add(new THREE.TorusGeometry(3.42, 0.035, 6, 96), M.warm, x, 4.62, z, 0, Math.PI / 2)
  // the city terminal (screen added in the scene) — a lectern facing the arrival
  b.add(rbox(0.72, 0.95, 0.5, 0.05, 2), M.ivory, 2.9, 0.1 + 0.475, -12.2, 0.2)
  b.add(rbox(0.76, 0.06, 0.52, 0.02), M.darkSteel, 2.9, 1.06, -12.18, 0.2, -0.6)
  b.collideCircle(2.9, -12.2, 0.5)
}

function station(b: Builder, M: Mats) {
  const px = 18.7
  b.block(M.concrete, 2.6, 0.32, 13, px, 0, STOP_Z)
  b.add(wedge(3.84, 0.32, 2.6), M.concrete, 20.0, 0, -20.34)
  b.add(wedge(3.84, 0.32, 2.6).rotateY(Math.PI), M.concrete, 17.4, 0, 0.34)
  b.add(uvScale(new THREE.PlaneGeometry(0.4, 13), 1.3, 43), M.tactile, 19.5, 0.324, STOP_Z, 0, -Math.PI / 2)
  b.block(M.paint, 0.08, 0.006, 13, 19.93, 0.32, STOP_Z)
  // tree-like columns carrying a wavy solar canopy over platform and track
  for (const cx of [16.7, 23.4])
    for (const cz of [-4.5, -10, -15.5]) {
      b.cyl(M.white, 0.12, 0.16, 2.7, cx, 0, cz, 14, cx < 20)
      for (const [dx, dz] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ])
        b.add(tube([new THREE.Vector3(cx, 2.6, cz), new THREE.Vector3(cx + dx * 0.45, 3.4, cz + dz * 0.5), new THREE.Vector3(cx + dx * 1.1, 4.0, cz + dz * 1.3)], 0.06, 10, 6, 0.6), M.white)
    }
  const roof = (down: boolean) => {
    const g = new THREE.PlaneGeometry(7.8, 15.4, 16, 32)
    g.rotateX(down ? Math.PI / 2 : -Math.PI / 2)
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i)
      const vz = p.getZ(i)
      p.setY(i, 4.12 + 0.26 * Math.sin(vz * 0.55) + 0.1 * Math.cos(vx * 0.9) - (down ? 0.07 : 0))
    }
    g.computeVertexNormals()
    return down ? uvScale(g, 3, 6) : uvScale(g, 7.8 / 1.6, 15.4)
  }
  b.add(roof(false), M.solar, 20.05, 0, STOP_Z)
  b.add(roof(true), M.wood, 20.05, 0, STOP_Z)
  // hanging information screen, benches, the shuttle info totem (screen added in the scene)
  b.block(M.black, 0.08, 0.7, 1.8, 18.3, 2.7, -8.0)
  for (const s of [-1, 1]) b.cyl(M.darkSteel, 0.012, 0.012, 0.75, 18.3, 3.4, -8.0 + s * 0.8, 6)
  b.add(rbox(0.8, 2.1, 0.16, 0.05, 2), M.ivory, 16.0, 1.05, -7.0, Math.PI / 2)
  b.collideCircle(16.0, -7.0, 0.5)
  bench(b, M, 17.95, -6.0, -Math.PI / 2, 1.8, 0.32)
  bench(b, M, 17.95, -14.0, -Math.PI / 2, 1.8, 0.32)
  // bicycles parked by the north ramp
  b.block(M.darkSteel, 4.0, 0.05, 0.06, 14.6, 0.35, 1.2)
  for (let i = 0; i < 5; i++) bike(b, M, 12.9 + i * 0.85, 1.2, 0, i)
  b.collideBox(14.6, 1.2, 4.6, 1.6)
}

function bench(b: Builder, M: Mats, x: number, z: number, yaw: number, len = 1.8, y = 0) {
  const L = at(b, x, z, yaw)
  for (let i = 0; i < 4; i++) L.block(M.wood, len, 0.045, 0.1, 0, y + 0.43, -0.17 + i * 0.115)
  for (const k of [0, 1]) L.add(new THREE.BoxGeometry(len, 0.1, 0.035), M.wood, 0, y + 0.62 + k * 0.15, -0.27, 0, -0.18)
  for (const s of [-1, 1]) L.block(M.concrete, 0.09, 0.43, 0.48, s * (len / 2 - 0.2), y, 0)
  for (const s of [-1, 1]) L.rod(M.darkSteel, [s * (len / 2 - 0.2), y + 0.43, -0.24], [s * (len / 2 - 0.2), y + 0.82, -0.3], 0.02)
  L.box(0, 0, len, 0.6)
}

function bike(b: Builder, M: Mats, x: number, z: number, yaw: number, seed: number) {
  const L = at(b, x, z, yaw)
  const frame = [M.teal, M.red, M.blue, M.yellow, M.white][seed % 5]
  for (const wz of [-0.52, 0.52]) {
    L.add(new THREE.TorusGeometry(0.33, 0.022, 4, 22), M.rubber, 0, 0.35, wz, Math.PI / 2)
    L.add(new THREE.TorusGeometry(0.12, 0.012, 3, 10), M.steel, 0, 0.35, wz, Math.PI / 2)
  }
  const P = {
    rear: [0, 0.35, -0.52] as [number, number, number],
    front: [0, 0.35, 0.52] as [number, number, number],
    bb: [0, 0.32, -0.06] as [number, number, number],
    seat: [0, 0.86, -0.24] as [number, number, number],
    head: [0, 0.86, 0.36] as [number, number, number],
    bar: [0, 1.0, 0.42] as [number, number, number],
  }
  for (const [a, e] of [
    [P.rear, P.bb],
    [P.rear, P.seat],
    [P.bb, P.seat],
    [P.bb, P.head],
    [P.seat, P.head],
    [P.head, P.front],
    [P.head, P.bar],
  ] as const)
    L.rod(frame, a, e, 0.022)
  L.add(rbox(0.12, 0.05, 0.24, 0.02), M.black, 0, 0.9, -0.26)
  L.add(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 6), M.black, 0, 1.0, 0.42, 0, 0, Math.PI / 2)
  L.add(rbox(0.26, 0.12, 0.18, 0.02), M.timber, 0, 0.82, 0.62)
}

function streetlight(b: Builder, M: Mats, x: number, z: number, yaw: number) {
  const L = at(b, x, z, yaw)
  L.add(new THREE.CylinderGeometry(0.05, 0.075, 4.6, 10), M.darkSteel, 0, 2.3, 0)
  const p = (lx: number, ly: number, lz: number) => {
    const c = Math.cos(yaw)
    const s = Math.sin(yaw)
    return new THREE.Vector3(x + lx * c + lz * s, ly, z - lx * s + lz * c)
  }
  b.add(tube([p(0, 4.5, 0), p(0, 4.86, 0.32), p(0, 4.82, 0.85)], 0.04, 12, 6), M.darkSteel)
  L.add(rbox(0.26, 0.08, 0.5, 0.03), M.darkSteel, 0, 4.76, 0.9)
  L.add(new THREE.PlaneGeometry(0.2, 0.42), M.warm, 0, 4.715, 0.9, 0, Math.PI / 2)
  b.collideCircle(x, z, 0.16)
}

function planter(b: Builder, M: Mats, x: number, z: number, r = 0.75) {
  b.cyl(M.concrete, r, r * 0.86, 0.5, x, 0, z, 24, true)
  b.cyl(M.soil, r * 0.92, r * 0.92, 0.02, x, 0.48, z, 24)
  b.ball(M.shrub, r * 0.55, x - r * 0.2, 0.75, z, 8, 1, 0.8, 1)
  b.ball(M.shrub2, r * 0.45, x + r * 0.3, 0.72, z + r * 0.15, 8, 1, 0.8, 1)
  b.ball(M.shrub, r * 0.4, x + r * 0.05, 0.7, z - r * 0.35, 8, 1, 0.8, 1)
}

function pergola(b: Builder, M: Mats, x0: number, z0: number, x1: number, z1: number, h: number, posts: [number, number][]) {
  for (const [x, z] of posts) b.cyl(M.timber, 0.08, 0.08, h, x, 0, z, 8, true)
  const along = Math.abs(x1 - x0) < Math.abs(z1 - z0)
  if (along) {
    for (const x of [x0, x1]) b.block(M.timber, 0.12, 0.22, Math.abs(z1 - z0) + 0.4, x, h, (z0 + z1) / 2)
    for (let z = Math.min(z0, z1); z <= Math.max(z0, z1) + 0.01; z += 0.45) b.block(M.timber, Math.abs(x1 - x0) + 0.6, 0.12, 0.07, (x0 + x1) / 2, h + 0.22, z)
  } else {
    for (const z of [z0, z1]) b.block(M.timber, Math.abs(x1 - x0) + 0.4, 0.22, 0.12, (x0 + x1) / 2, h, z)
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1) + 0.01; x += 0.45) b.block(M.timber, 0.07, 0.12, Math.abs(z1 - z0) + 0.6, x, h + 0.22, (z0 + z1) / 2)
  }
  // climbing plants on the slats
  const r = rand(Math.round(x0 * 7 + z0 * 13))
  const n = Math.round((Math.abs(x1 - x0) + Math.abs(z1 - z0)) * 0.9)
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * r()
    const z = z0 + (z1 - z0) * r()
    b.ball(r() < 0.5 ? M.shrub : M.shrub2, 0.35 + r() * 0.35, x, h + 0.38, z, 7, 1.4, 0.45, 1.2)
  }
}

function greenhouse(b: Builder, M: Mats) {
  const X0 = -21.8
  const X1 = -12.8
  const ZC = -10
  const R = 3.6
  const len = X1 - X0
  const cx = (X0 + X1) / 2
  // low concrete base, glass side walls, glass vault
  for (const s of [-1, 1]) {
    b.block(M.concrete, len, 0.3, 0.2, cx, 0, ZC + s * R)
    b.add(new THREE.PlaneGeometry(len, 0.6), M.glass, cx, 0.6, ZC + s * R)
    b.collideBox(cx, ZC + s * R, len, 0.25)
  }
  b.add(new THREE.CylinderGeometry(R, R, len, 28, 1, true, 0, Math.PI), M.glass, cx, 0.9, ZC, 0, 0, Math.PI / 2)
  // end walls: closed to the west, a doorway to the east
  const endShape = (door: boolean) => {
    const s = new THREE.Shape()
    s.moveTo(-R, 0)
    if (door) {
      s.lineTo(-1.1, 0)
      s.lineTo(-1.1, 2.4)
      s.lineTo(1.1, 2.4)
      s.lineTo(1.1, 0)
    }
    s.lineTo(R, 0)
    s.lineTo(R, 0.9)
    s.absarc(0, 0.9, R, 0, Math.PI, false)
    s.lineTo(-R, 0)
    return new THREE.ShapeGeometry(s, 24)
  }
  b.add(endShape(false), M.glass, X0, 0, ZC, Math.PI / 2)
  b.add(endShape(true), M.glass, X1, 0, ZC, Math.PI / 2)
  b.collideBox(X0, ZC, 0.25, R * 2)
  for (const s of [-1, 1]) b.collideBox(X1, ZC + s * 2.35, 0.25, 2.5)
  // white steel ribs, posts and ridge
  for (let i = 0; i <= 8; i++) {
    const x = X0 + (len * i) / 8
    b.add(new THREE.TorusGeometry(R, 0.045, 4, 22, Math.PI), M.white, x, 0.9, ZC, Math.PI / 2)
    for (const s of [-1, 1]) b.block(M.white, 0.08, 0.9, 0.08, x, 0, ZC + s * R)
  }
  b.block(M.white, len, 0.1, 0.1, cx, 0.9 + R - 0.05, ZC)
  b.block(M.white, 0.1, 2.4, 0.1, X1, 0, ZC - 1.15)
  b.block(M.white, 0.1, 2.4, 0.1, X1, 0, ZC + 1.15)
  b.block(M.white, 0.1, 0.1, 2.3, X1, 2.35, ZC)
  // raised beds with soil, drip lines and stakes
  for (const bz of [-8.3, -11.7]) {
    b.block(M.wood, 6.6, 0.6, 1.2, -17.4, 0, bz)
    b.block(M.soil, 6.4, 0.02, 1.0, -17.4, 0.6, bz)
    b.collideBox(-17.4, bz, 6.7, 1.3)
    for (const dz of [-0.25, 0.25]) b.add(new THREE.CylinderGeometry(0.012, 0.012, 6.3, 6), M.black, -17.4, 0.64, bz + dz, 0, 0, Math.PI / 2)
  }
  for (let i = 0; i < 8; i++) {
    const x = -20.3 + i * 0.82
    b.cyl(M.timber, 0.015, 0.015, 1.5, x, 0.6, -11.7, 5)
  }
  // a header pipe from the rain tank, and the soil sensors (LEDs added in the scene)
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 7.2, 8), M.darkSteel, -17.4, 0.64, -10.0, 0, 0, Math.PI / 2)
  for (const [sx, sz] of [
    [-19.8, -8.3],
    [-15.6, -8.3],
    [-19.0, -11.7],
    [-15.0, -11.7],
  ]) {
    b.cyl(M.steel, 0.012, 0.012, 0.42, sx, 0.6, sz + 0.42, 5)
    b.block(M.white, 0.08, 0.06, 0.05, sx, 1.0, sz + 0.42)
  }
  // solar pump, battery and rain tank outside the north wall
  b.cyl(M.darkSteel, 0.05, 0.05, 2.0, -13.6, 0, -15.0, 8)
  b.add(new THREE.BoxGeometry(1.5, 0.04, 1.0), M.solar, -13.6, 2.05, -15.0, 0, -0.55)
  b.block(M.white, 0.4, 0.5, 0.3, -13.6, 0.4, -14.7)
  b.cyl(M.tank, 0.6, 0.6, 1.6, -15.2, 0, -15.0, 20, true)
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), M.darkSteel, -15.2, 0.3, -14.0, 0, Math.PI / 2)
  b.collideCircle(-13.6, -15.0, 0.4)
  // the farm terminal outside the doorway (screen added in the scene)
  b.add(rbox(0.7, 1.5, 0.14, 0.05, 2), M.ivory, -11.9, 0.75, -7.2, Math.PI / 2 - 0.3)
  b.collideCircle(-11.9, -7.2, 0.45)
}

function waterPavilion(b: Builder, M: Mats) {
  // deck, four columns, a rounded roof carrying solar panels
  b.block(M.concrete, 10.4, 0.08, 11.4, -16, 0, -27.5)
  for (const [x, z] of [
    [-20.6, -22.3],
    [-11.4, -22.3],
    [-20.6, -32.7],
    [-11.4, -32.7],
  ])
    b.cyl(M.white, 0.14, 0.18, 4.2, x, 0, z, 14, true)
  b.add(slab(roundRect(10.8, 11.8, 2.2), 0.34, 8), M.ivory, -16, 4.2, -27.5)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) b.add(new THREE.BoxGeometry(2.0, 0.05, 1.2), M.solar, -19.2 + i * 2.15, 4.7, -24.2 - j * 3.2, 0, -0.3)
  // a planted back wall
  b.block(M.ivory, 0.3, 2.6, 10.6, -21.1, 0, -27.5)
  b.add(new THREE.PlaneGeometry(10.2, 2.3), M.green, -20.94, 1.35, -27.5, Math.PI / 2)
  b.collideBox(-21.1, -27.5, 0.4, 10.6)
  // three storage tanks (rain, used water, treated) with sight glasses
  for (const tz of [-24.6, -27.5, -30.4]) {
    b.cyl(M.tank, 0.88, 0.88, 3.0, -19.3, 0.08, tz, 32, true)
    b.add(new THREE.SphereGeometry(0.88, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.tank, -19.3, 3.08, tz, 0, 0, 0, 1, 0.35, 1)
    for (const y of [0.6, 1.6, 2.6]) b.add(new THREE.TorusGeometry(0.89, 0.025, 4, 32), M.steel, -19.3, y, tz, 0, Math.PI / 2)
    b.block(M.glass, 0.04, 2.5, 0.16, -18.4, 0.35, tz)
    b.block(M.darkSteel, 0.06, 2.6, 0.22, -18.43, 0.3, tz)
    // outlet pipe to the manifold
    b.add(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 10), M.steel, -17.7, 0.55, tz, 0, 0, Math.PI / 2)
    b.add(new THREE.SphereGeometry(0.11, 10, 8), M.darkSteel, -17.7, 0.55, tz)
  }
  b.add(new THREE.CylinderGeometry(0.09, 0.09, 6.0, 12), M.steel, -16.95, 0.55, -27.5, 0, Math.PI / 2)
  // rain downpipe from the roof into the first tank
  b.cyl(M.steel, 0.06, 0.06, 1.0, -20.4, 3.2, -24.0, 8)
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), M.steel, -19.8, 3.2, -24.3, 0, 0, Math.PI / 2 - 0.4)
  // filtration skid: three filters, a UV unit, a pump
  b.block(M.darkSteel, 1.1, 0.08, 3.0, -15.6, 0.08, -27.5)
  for (const y of [0.55, 1.15, 1.75]) {
    b.add(new THREE.CylinderGeometry(0.27, 0.27, 2.4, 20), M.white, -15.6, y, -27.5, 0, Math.PI / 2)
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.27, 16, 8), M.white, -15.6, y, -27.5 + s * 1.2, 0, 0, 0, 1, 1, 0.4)
  }
  for (const s of [-1, 1]) b.block(M.darkSteel, 0.06, 2.1, 0.06, -15.6 + s * 0.42, 0.08, -26.1)
  b.cyl(M.steel, 0.12, 0.12, 0.9, -15.6, 0.1, -29.5, 14)
  b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 10), M.uv, -15.6, 0.55, -29.5)
  b.block(M.teal, 0.5, 0.42, 0.42, -15.2, 0.08, -30.3)
  b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 14), M.darkSteel, -14.82, 0.3, -30.3, 0, 0, Math.PI / 2)
  b.collideBox(-15.6, -27.9, 1.4, 3.9)
  for (const tz of [-24.6, -27.5, -30.4]) b.collideCircle(-19.3, tz, 1.0)
  // treated-water line to a drinking fountain outside
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 10), M.steel, -13.3, 0.2, -31.4, 0, 0, Math.PI / 2)
  b.cyl(M.ivory, 0.22, 0.28, 0.85, -11.3, 0, -31.4, 18, true)
  b.add(new THREE.SphereGeometry(0.3, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.steel, -11.3, 0.85, -31.4, 0, Math.PI, 0, 1, 0.4, 1)
  // monitoring: a wall screen with the tank levels and the scenario terminal (screens added in the scene)
  b.block(M.black, 1.7, 1.0, 0.08, -14.2, 1.4, -22.6)
  b.add(rbox(0.8, 1.55, 0.16, 0.05, 2), M.ivory, -12.4, 0.78, -29.6, Math.PI / 2)
  b.collideCircle(-12.4, -29.6, 0.5)
}

function wheelchair(b: Builder, M: Mats, x: number, z: number, yaw: number) {
  const L = at(b, x, z, yaw)
  L.add(rbox(0.46, 0.07, 0.44, 0.02), M.upholstery, 0, 0.58, 0)
  L.add(rbox(0.46, 0.44, 0.06, 0.02), M.upholstery, 0, 0.86, -0.23, 0, -0.12)
  for (const s of [-1, 1]) {
    L.add(new THREE.TorusGeometry(0.3, 0.025, 8, 36), M.rubber, s * 0.3, 0.39, -0.08, Math.PI / 2)
    L.add(new THREE.TorusGeometry(0.27, 0.009, 4, 36), M.steel, s * 0.34, 0.39, -0.08, Math.PI / 2)
    L.add(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 10), M.steel, s * 0.3, 0.39, -0.08, 0, 0, Math.PI / 2)
    L.add(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14), M.rubber, s * 0.2, 0.17, 0.3, 0, 0, Math.PI / 2)
    L.rod(M.steel, [s * 0.22, 0.56, 0.2], [s * 0.2, 0.22, 0.3], 0.014)
    L.rod(M.steel, [s * 0.22, 0.56, -0.2], [s * 0.22, 1.08, -0.27], 0.014)
    L.rod(M.steel, [s * 0.22, 0.55, 0.2], [s * 0.16, 0.2, 0.42], 0.012)
  }
  L.add(rbox(0.34, 0.03, 0.16, 0.01), M.darkSteel, 0, 0.19, 0.44)
}

function assistPavilion(b: Builder, M: Mats) {
  const cx = 14.25
  const cz = -27.5
  b.block(M.wood, 9.6, 0.1, 11.2, cx, 0, cz)
  for (const [x, z] of [
    [9.8, -22.2],
    [18.7, -22.2],
    [9.8, -32.8],
    [18.7, -32.8],
    [cx, -22.2],
    [cx, -32.8],
  ])
    b.cyl(M.white, 0.12, 0.15, 4.3, x, 0, z, 12, true)
  // a timber wave roof planted on top
  const roof = (down: boolean) => {
    const g = new THREE.PlaneGeometry(10.6, 12.2, 20, 20)
    g.rotateX(down ? Math.PI / 2 : -Math.PI / 2)
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) p.setY(i, 4.25 + 0.35 * Math.sin(p.getX(i) * 0.45 + 0.6) - (down ? 0.08 : 0))
    g.computeVertexNormals()
    return uvScale(g, 4, 4)
  }
  b.add(roof(false), M.green, cx, 0, cz)
  b.add(roof(true), M.wood, cx, 0, cz)
  // glass walls north and south, a solid east wall with the caption screen
  glassWall(b, M.glass, M.white, 9.9, -22.2, 18.8, -22.2, 3.4)
  glassWall(b, M.glass, M.white, 9.9, -32.8, 18.8, -32.8, 3.4)
  b.block(M.ivory, 0.3, 3.6, 10.6, 18.95, 0, cz)
  b.collideBox(18.95, cz, 0.4, 10.6)
  // a gentle entrance ramp on the west side (level change shown, 1:12)
  b.add(wedge(1.2, 0.1, 6.0).rotateY(-Math.PI / 2), M.wood, 8.3, 0, cz + 3.0)
  // exhibits: a wheelchair on a turntable, a tactile map table, seating with armrests
  b.cyl(M.dais, 0.95, 1.0, 0.12, 16.4, 0.1, -24.8, 40, true)
  wheelchair(b, M, 16.4, -24.8, -2.4)
  b.add(rbox(1.6, 0.08, 1.0, 0.03), M.ivory, 16.4, 0.95, -30.2, -Math.PI / 2, -0.35)
  b.block(M.ivory, 1.2, 0.8, 0.6, 16.4, 0.1, -30.2, Math.PI / 2)
  b.collideBox(16.4, -30.2, 1.2, 1.7)
  bench(b, M, 16.6, -22.9, Math.PI, 2.0, 0.1)
  bench(b, M, 16.6, -32.1, 0, 2.0, 0.1)
  // the assist kiosk at the entrance (screen added in the scene)
  b.add(rbox(0.8, 1.45, 0.16, 0.05, 2), M.ivory, 10.9, 0.82, -27.5, -Math.PI / 2)
  b.collideCircle(10.9, -27.5, 0.5)
}

function gateway(b: Builder, M: Mats) {
  const z = GATE_Z - 0.4
  // the main parabolic arch (two tapering halves) and a golden inner arch
  const half = (S: number, Hh: number, s: number) =>
    Array.from({ length: 14 }, (_, i) => {
      const x = s * S * (1 - i / 13)
      return new THREE.Vector3(x, Hh * (1 - (x / S) ** 2), z)
    })
  for (const s of [-1, 1]) {
    b.add(tube(half(5.9, 11.6, s), 0.6, 40, 14, 0.5), M.ivory)
    b.add(tube(half(4.5, 9.3, s).map((v) => v.setZ(z + 0.35)), 0.12, 32, 8, 0.7), M.gold)
    b.block(M.concrete, 1.6, 0.5, 1.6, s * 5.9, 0, z)
    b.collideBox(s * 5.9, z, 1.8, 1.8)
  }
  b.add(new THREE.TorusGeometry(0.75, 0.08, 8, 40), M.gold, 0, 9.0, z + 0.35)
  // curved, planted wing walls embracing the end of the plaza
  arcWall(b, M.ivory2, 0, -30, 13, 1.82, 2.6, 2.4)
  arcWall(b, M.ivory2, 0, -30, 13, Math.PI * 2 - 2.6, Math.PI * 2 - 1.82, 2.4)
  b.add(new THREE.CylinderGeometry(12.94, 12.94, 1.7, 20, 1, true, 1.84, 0.74), M.greenDS, 0, 1.25, -30)
  b.add(new THREE.CylinderGeometry(12.94, 12.94, 1.7, 20, 1, true, Math.PI * 2 - 2.58, 0.74), M.greenDS, 0, 1.25, -30)
  // the threshold inlay and a balustrade beyond the gate
  b.add(new THREE.RingGeometry(1.9, 2.0, 64), M.gold, 0, 0.008, GATE_Z + 1.6, 0, -Math.PI / 2)
  b.block(M.glass, 11, 1.0, 0.04, 0, 0, GATE_Z - 3)
  b.block(M.white, 11, 0.06, 0.08, 0, 1.0, GATE_Z - 3)
}

function pools(b: Builder, M: Mats) {
  for (const s of [-1, 1]) {
    const x = s * 3.4
    b.add(uvScale(new THREE.PlaneGeometry(1.4, 11.4), 0.7, 5.7), M.water, x, 0.2, -32.7, 0, -Math.PI / 2)
    b.block(M.concrete, 1.4, 0.12, 11.4, x, 0, -32.7)
    for (const t of [-1, 1]) b.block(M.ivory, 0.18, 0.32, 11.8, x + t * 0.79, 0, -32.7)
    for (const t of [-1, 1]) b.block(M.ivory, 1.76, 0.32, 0.18, x, 0, -32.7 + t * 5.8)
    b.collideBox(x, -32.7, 1.9, 11.9)
  }
}

function useDistrict(P: Palette) {
  const M = useMemo(() => districtMats(P), [P])
  const built = useBuilt(
    (b) => {
      ground(b, M)
      arrival(b, M)
      cityPavilion(b, M)
      station(b, M)
      greenhouse(b, M)
      waterPavilion(b, M)
      assistPavilion(b, M)
      gateway(b, M)
      pools(b, M)
      // the learning pergola and the shaded walks along the pools
      pergola(b, M, -9.6, -1.6, -5.4, -6.0, 3.0, [
        [-9.6, -1.6],
        [-5.4, -1.6],
        [-9.6, -3.8],
        [-5.4, -3.8],
        [-9.6, -6.0],
        [-5.4, -6.0],
      ])
      bench(b, M, -7.5, -5.4, 0, 1.8)
      for (const s of [-1, 1]) {
        const posts: [number, number][] = []
        for (let z = -28.5; z >= -39.6; z -= 2.75) posts.push([s * 5.4, z], [s * 7.4, z])
        pergola(b, M, s * 5.4, -28.5, s * 7.4, -39.5, 3.1, posts)
        bench(b, M, s * 6.4, -31.2, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.8)
        bench(b, M, s * 6.4, -36.6, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.8)
      }
      // benches facing the city model, planters, street lights
      for (const a of [70, 110, 250, 290]) {
        const r = (a * Math.PI) / 180
        bench(b, M, CITY.x + Math.sin(r) * 7.6, CITY.z + Math.cos(r) * 7.6, r + Math.PI, 1.9)
      }
      for (const a of [45, 135, 225, 315]) {
        const r = (a * Math.PI) / 180
        planter(b, M, CITY.x + Math.sin(r) * 7.3, CITY.z + Math.cos(r) * 7.3)
      }
      planter(b, M, -11.2, 1.6, 0.6)
      planter(b, M, 7.6, 3.8, 0.6)
      for (const [x, z, yaw] of [
        [-4.8, -4.5, Math.PI / 2],
        [4.8, -4.5, -Math.PI / 2],
        [-9.2, -13.5, Math.PI / 2],
        [9.2, -13.5, -Math.PI / 2],
        [-8.4, -21.0, Math.PI / 2],
        [8.4, -21.0, -Math.PI / 2],
        [-4.6, -40.4, Math.PI / 2],
        [4.6, -40.4, -Math.PI / 2],
      ])
        streetlight(b, M, x, z, yaw)
    },
    [M],
  )
  return { ...built, M }
}

/* ------------------------------------------------------------------ */
/* residences, skyline and hills (far, no shadows cast)                 */

function useSurroundings(P: Palette) {
  return useBuilt(
    (b) => {
      const ivory = noCast(P.std('#ddd6c8', 0.6, 0.02))
      const facade = noCast(P.std('#d8d8d8', 0.28, 0.25, { map: P.tex(facadeTex(1)), envMapIntensity: 1.1 }))
      const facade2 = noCast(P.std('#d8d8d8', 0.28, 0.25, { map: P.tex(facadeTex(7, '#a8cbb9')), envMapIntensity: 1.1 }))
      const wood = noCast(P.std('#b98a5a', 0.7))
      const leaves = P.tex(leafTex(11))
      const green = noCast(P.std('#ffffff', 0.9, 0, { map: leaves }))
      const solar = noCast(P.std('#ffffff', 0.25, 0.5, { map: P.tex(solarTex()) }))
      const hill = noCast(P.std('#9aa77a', 1))
      const hill2 = noCast(P.std('#b3b38c', 1))
      const FH = 3.2
      const residence = (cx: number, cz: number, ry: number, w: number, d: number, floors: number, step: number, seed: number, garden = true) => {
        const r = rand(seed)
        const R = Math.min(3.2, w * 0.2)
        const fac = seed % 2 ? facade : facade2
        for (let f = 0; f < floors; f++) {
          const df = d - f * step
          const zf = (-f * step) / 2
          const dPrev = f === 0 ? df : d - (f - 1) * step
          const zPrev = f === 0 ? zf : (-(f - 1) * step) / 2
          b.add(slab(roundRect(w, dPrev, R), 0.3, 3).translate(0, 0, zPrev), ivory, cx, f * FH, cz, ry)
          b.add(slab(roundRect(w - 0.5, df - 0.5, R - 0.25), FH - 0.3, 3).translate(0, 0, zf), fac, cx, f * FH + 0.3, cz, ry)
          if (f > 0) {
            // a planted terrace edge in front of every stepped storey
            const tz = d / 2 - (f - 1) * step - 0.35
            b.add(new THREE.BoxGeometry(w - 1.6, 0.5, 0.5).translate(0, 0.25, tz), green, cx, f * FH + 0.3, cz, ry)
          }
          // timber fins on alternate storeys
          if (f % 2 === 1)
            for (let x = -w / 2 + 1.2; x < w / 2 - 1; x += 1.5) b.add(new THREE.BoxGeometry(0.08, FH - 0.4, 0.3).translate(x, (FH - 0.4) / 2, df / 2 + zf + 0.1), wood, cx, f * FH + 0.3, cz, ry)
        }
        const dTop = d - (floors - 1) * step
        const zTop = (-(floors - 1) * step) / 2
        b.add(slab(roundRect(w, dTop, R), 0.4, 3).translate(0, 0, zTop), ivory, cx, floors * FH, cz, ry)
        // solar roof and a roof garden
        for (let i = 0; i < Math.floor((w - 3) / 2.2); i++)
          b.add(new THREE.BoxGeometry(1.9, 0.06, Math.max(1.2, dTop * 0.35)).translate(-w / 2 + 2 + i * 2.2, 0, zTop - dTop * 0.15), solar, cx, floors * FH + 0.75, cz, ry, -0.3)
        b.add(new THREE.BoxGeometry(w * 0.7, 0.3, dTop * 0.3).translate(0, 0.15, zTop + dTop * 0.28), green, cx, floors * FH + 0.4, cz, ry)
        // a vertical garden on one end wall
        if (garden) {
          const side = r() < 0.5 ? -1 : 1
          b.add(new THREE.PlaneGeometry(dTop * 0.7, (floors - 0.4) * FH).translate(0, 0, 0).rotateY((side * Math.PI) / 2).translate(side * (w / 2 + 0.03), ((floors - 0.4) * FH) / 2 + 0.4, zTop), green, cx, 0, cz, ry)
        }
      }
      residence(-32, 0, Math.PI / 2, 16, 11, 4, 1.4, 1)
      residence(-33, -20, Math.PI / 2, 18, 12, 5, 1.2, 2)
      residence(-32, -40, Math.PI / 2, 16, 11, 3, 1.6, 3)
      residence(33, -2, -Math.PI / 2, 16, 11, 5, 1.2, 4)
      residence(34, -22, -Math.PI / 2, 18, 12, 6, 1.0, 5)
      residence(33, -42, -Math.PI / 2, 16, 11, 4, 1.4, 6)
      residence(-3, 18, Math.PI, 24, 10, 3, 1.6, 7)
      residence(-19, -60, 0, 16, 12, 7, 0.8, 8)
      residence(19, -60, 0, 16, 12, 8, 0.8, 9)
      // the distant skyline: rounded towers with planted bands, a few turbines
      const r = rand(46)
      const rotors: THREE.Object3D[] = []
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + r() * 0.15
        const dist = 82 + r() * 36
        const x = Math.sin(a) * dist
        const z = -20 + Math.cos(a) * dist
        const h = 20 + r() * 42
        const rad = 4 + r() * 5
        if (i % 3 === 0) {
          // stacked, gently twisting rounded slabs
          const n = Math.round(h / 4)
          for (let k = 0; k < n; k++) b.add(slab(roundRect(rad * 2, rad * 1.4, rad * 0.5), 3.6, 2), k % 4 === 3 ? green : facade, x, k * 4, z, k * 0.08 + a)
        } else {
          b.add(new THREE.CylinderGeometry(rad * 0.86, rad, h, 22), facade2, x, h / 2, z)
          for (let y = 9; y < h - 3; y += 12) b.add(new THREE.CylinderGeometry(rad + 0.4, rad + 0.4, 1.4, 22), green, x, y, z)
          b.add(new THREE.SphereGeometry(rad * 0.86, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), ivory, x, h, z, 0, 0, 0, 1, 0.5, 1)
        }
      }
      for (const [x, z, h, ry] of [
        [-72, -96, 34, 0.6],
        [-58, -112, 30, 0.5],
        [88, -78, 36, -0.8],
      ])
        rotors.push(turbine(b, P, ivory, x, z, h, ry))
      // low hills on the horizon
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.3
        b.add(new THREE.SphereGeometry(1, 20, 10), i % 2 ? hill : hill2, Math.sin(a) * 150, -3, -20 + Math.cos(a) * 150, a, 0, 0, 42 + r() * 20, 12 + r() * 10, 26)
      }
      return rotors
    },
    [P],
  )
}

/* ------------------------------------------------------------------ */
/* the Sustainable City model (driven by the simulation's weights)      */

function CityModel({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const root = new THREE.Group()
    root.position.set(CITY.x, TABLE_Y, CITY.z)
    const b = new Builder()
    const R = 2.5
    const base = P.std('#9fb08c', 0.85)
    const park = P.std('#8fbf6e', 0.85)
    const road = P.std('#62686f', 0.8)
    const bld = P.std('#f6f3ea', 0.55)
    const roofG = P.std('#6fae58', 0.85)
    const solarM = P.std('#2a4f9a', 0.3, 0.4, { emissive: new THREE.Color('#3f86ff'), emissiveIntensity: 0.2 })
    const steel = P.std('#d0d5da', 0.35, 0.6)
    const tankM = P.std('#e6e3da', 0.5)
    const waterM = P.std('#3f8fc4', 0.08, 0.2, { emissive: new THREE.Color('#2a8fd8'), emissiveIntensity: 0.1 })
    const rails = P.std('#5a6068', 0.5, 0.6)
    const glowW = P.glow('#7fd0ff', 1)
    const stopM = P.glow('#ffd27a', 1)
    b.cyl(base, R, R, 0.04, 0, 0, 0, 72)
    b.add(new THREE.RingGeometry(1.42, 1.58, 72), road, 0, 0.042, 0, 0, -Math.PI / 2)
    b.add(new THREE.RingGeometry(1.494, 1.506, 72), rails, 0, 0.044, 0, 0, -Math.PI / 2)
    b.block(road, R * 1.9, 0.004, 0.09, 0, 0.04, 0)
    b.block(road, 0.09, 0.004, R * 1.9, 0, 0.04, 0)
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2
      b.cyl(stopM, 0.05, 0.05, 0.012, Math.sin(a) * 1.5, 0.044, Math.cos(a) * 1.5, 12)
    }
    // the river
    const river = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.42, 0.047, 0.95),
      new THREE.Vector3(-1.2, 0.047, 0.38),
      new THREE.Vector3(0.2, 0.047, 0.78),
      new THREE.Vector3(1.3, 0.047, 0.15),
      new THREE.Vector3(2.4, 0.047, -0.62),
    ])
    b.add(ribbon(river, 0.09), waterM)
    const riverPts = river.getSpacedPoints(40)
    // zones kept free for energy and water works
    const SOLAR = { x: -1.45, z: -1.35 }
    const RES = { x: 1.5, z: 1.25 }
    const RECY = { x: -0.6, z: 1.6 }
    const TURB: [number, number][] = [
      [1.55, -1.55],
      [1.95, -1.05],
      [1.1, -1.95],
    ]
    const near = (x: number, z: number, px: number, pz: number, d: number) => Math.hypot(x - px, z - pz) < d
    const r = rand(2036)
    const spots: [number, number][] = []
    for (let i = 0; i < 400 && spots.length < 74; i++) {
      const a = r() * Math.PI * 2
      const d = 0.28 + r() * 2.0
      const x = Math.sin(a) * d
      const z = Math.cos(a) * d
      if (Math.abs(d - 1.5) < 0.17 || Math.abs(x) < 0.12 || Math.abs(z) < 0.12) continue
      if (riverPts.some((p) => near(x, z, p.x, p.z, 0.2))) continue
      if (near(x, z, SOLAR.x, SOLAR.z, 0.62) || near(x, z, RES.x, RES.z, 0.42) || near(x, z, RECY.x, RECY.z, 0.3) || TURB.some(([tx, tz]) => near(x, z, tx, tz, 0.3))) continue
      if (spots.some(([sx, sz]) => near(x, z, sx, sz, 0.21))) continue
      spots.push([x, z])
    }
    for (const [x, z] of spots) {
      const d = Math.hypot(x, z)
      const w = 0.1 + r() * 0.07
      const h = (0.06 + r() * 0.26) * (1.5 - d * 0.32)
      const ry = Math.atan2(x, z)
      b.add(new THREE.BoxGeometry(w, h, w * (0.8 + r() * 0.6)), bld, x, 0.04 + h / 2, z, ry)
      b.add(new THREE.BoxGeometry(w * 0.82, 0.008, w * 0.7), r() < 0.5 ? roofG : solarM, x, 0.045 + h, z, ry)
    }
    // parks and small trees along the river
    for (let i = 4; i < riverPts.length - 4; i += 3) {
      const p = riverPts[i]
      for (const s of [-1, 1]) {
        const tx = p.x + s * 0.17
        const tz = p.z + s * 0.12
        b.cyl(park, 0.08, 0.08, 0.006, tx, 0.04, tz, 10)
        b.ball(roofG, 0.035, tx, 0.085, tz, 6)
      }
    }
    // solar farm
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.add(new THREE.BoxGeometry(0.22, 0.01, 0.14), solarM, SOLAR.x - 0.36 + i * 0.24, 0.08, SOLAR.z - 0.2 + j * 0.2, 0.6, -0.4)
    // reservoir basin (its water level is a separate mesh) and recycling plant
    b.add(new THREE.CylinderGeometry(0.34, 0.32, 0.09, 32, 1, true), tankM, RES.x, 0.085, RES.z)
    b.add(new THREE.RingGeometry(0.3, 0.34, 32), tankM, RES.x, 0.13, RES.z, 0, -Math.PI / 2)
    for (let i = 0; i < 3; i++) {
      b.cyl(tankM, 0.06, 0.06, 0.14, RECY.x - 0.15 + i * 0.15, 0.04, RECY.z, 14)
      b.cyl(glowW, 0.05, 0.05, 0.006, RECY.x - 0.15 + i * 0.15, 0.181, RECY.z, 14)
    }
    const rotors = TURB.map(([x, z], i) => turbine(b, P, steel, x, z, 0.55, -0.6 + i * 0.1))
    const model = b.build({ shadows: true })
    root.add(model, ...rotors)
    const level = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 32).translate(0, 0.035, 0), waterM)
    level.position.set(RES.x, 0.045, RES.z)
    root.add(level)
    // trams on the ring (one per point given to transport)
    const tramM = P.std('#e04f3b', 0.4, 0.2)
    const trams = new THREE.InstancedMesh(rbox(0.2, 0.06, 0.065, 0.02, 2), tramM, 6)
    trams.count = 0
    trams.frustumCulled = false
    root.add(trams)
    // energy and water flows
    const flowE = flowMat(P, '#ffc46b')
    const flowW = flowMat(P, '#6fd0ff')
    const arc = (a: [number, number], c: [number, number]) => {
      const m = new THREE.Vector3((a[0] + c[0]) / 2, 0.16, (a[1] + c[1]) / 2)
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(a[0], 0.06, a[1]), m, new THREE.Vector3(c[0], 0.06, c[1])]), 32, 0.014, 6, false)
    }
    const flows = [
      new THREE.Mesh(mergeGeometries([arc([SOLAR.x, SOLAR.z], [-0.2, -0.2]), arc([SOLAR.x, SOLAR.z], [-1.2, 0.2]), arc([1.5, -1.5], [0.25, -0.3])]), flowE),
      new THREE.Mesh(mergeGeometries([arc([RES.x, RES.z], [0.3, 0.3]), arc([RES.x, RES.z], [1.6, -0.2]), arc([RECY.x, RECY.z], [-0.2, 0.5])]), flowW),
    ]
    root.add(...flows)
    // the air-quality haze dome
    const domeM = P.track(new THREE.MeshBasicMaterial({ color: '#bfa98a', transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }))
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.58, 48, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeM)
    root.add(dome)
    return { root, solarM, waterM, glowW, stopM, flowE, flowW, trams, level, domeM, flows, dome }
  }, [P])
  useEffect(
    () => () => {
      built.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
    },
    [built],
  )
  const cur = useRef({ e: 3, t: 3, w: 3, air: 60, phase: 0 })
  useTurbines(built.root, () => cur.current.e / 3)
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const glowBase = useMemo(() => new THREE.Color('#7fd0ff'), [])
  const stopBase = useMemo(() => new THREE.Color('#ffd27a'), [])
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const c = rt.city
    const s = cur.current
    const k = 1 - Math.exp(-dt * 3)
    s.e += (c.energy - s.e) * k
    s.t += (c.transport - s.t) * k
    s.w += (c.water - s.w) * k
    s.air += (simulate(c).air - s.air) * k
    const time = state.clock.elapsedTime * (director.reduced ? 0.2 : 1)
    built.solarM.emissiveIntensity = 0.04 + (s.e / 6) * 1.5
    built.flowE.uniforms.uTime.value = time
    built.flowW.uniforms.uTime.value = time
    built.flowE.uniforms.uBoost.value = s.e / 6
    built.flowW.uniforms.uBoost.value = s.w / 6
    built.waterM.emissiveIntensity = 0.04 + (s.w / 6) * 0.7
    built.glowW.color.copy(glowBase).multiplyScalar(0.25 + (s.w / 6) * 1.5)
    built.stopM.color.copy(stopBase).multiplyScalar(0.25 + (s.t / 6) * 1.4)
    built.level.scale.y = 0.15 + (s.w / 6) * 1.1
    built.domeM.opacity = (1 - s.air / 100) * 0.42
    const n = Math.round(c.transport)
    s.phase += dt * (0.12 + s.t * 0.05) * (director.reduced ? 0.3 : 1)
    built.trams.count = n
    for (let i = 0; i < n; i++) {
      const a = s.phase + (i / n) * Math.PI * 2
      q.setFromAxisAngle(_up, a)
      m4.compose(v.set(Math.sin(a) * 1.5, 0.08, Math.cos(a) * 1.5), q, one)
      built.trams.setMatrixAt(i, m4)
    }
    built.trams.instanceMatrix.needsUpdate = true
  })
  return <primitive object={built.root} {...clickable('installation')} />
}

/* ------------------------------------------------------------------ */
/* the shuttle: a level-boarding electric tram on a short route          */

function Tram({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const root = new THREE.Group()
    root.position.set(TRACK_X, 0, STOP_Z)
    const b = new Builder()
    const ivory = P.std('#e6e3db', 0.35, 0.1)
    const accent = P.std('#2f8f7a', 0.4, 0.2)
    const dark = P.std('#2a3036', 0.5, 0.4)
    const glassM = P.glass('#9cc4d8', 0.26)
    const screen = P.std('#16222b', 0.08, 0.6)
    const seatM = P.std('#2f7f86', 0.75)
    const prioM = P.std('#d99a34', 0.75)
    const pole = P.std('#e8c547', 0.35, 0.6)
    const floorM = P.std('#4a5056', 0.85)
    const wheel = P.std('#3a3d42', 0.4, 0.8)
    const lightM = P.glow('#f6fbff', 1.3)
    const head = P.glow('#fff6dc', 2.2)
    const access = P.glow('#4f9fff', 1.2)
    const dest = P.track(new THREE.MeshBasicMaterial({ map: P.tex(destTex()), toneMapped: false }))
    const L = 10
    const W = 2.6
    const X = W / 2
    const DOORS = [-2.2, 2.2]
    // floor, underframe, bogies
    b.block(floorM, W - 0.08, 0.1, L, 0, 0.26, 0)
    b.block(dark, W - 0.2, 0.12, L - 0.6, 0, 0.16, 0)
    for (const bz of [-3.4, 3.4])
      for (const wz of [-0.65, 0.65])
        for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 18), wheel, s * (X - 0.32), 0.26, bz + wz, 0, 0, Math.PI / 2)
    // side walls: lower panels, windows (gaps for the doors on the platform side), upper panels, pillars
    const segs = (side: number): [number, number][] =>
      side < 0
        ? [
            [-L / 2 + 0.3, DOORS[0] - 0.72],
            [DOORS[0] + 0.72, DOORS[1] - 0.72],
            [DOORS[1] + 0.72, L / 2 - 0.3],
          ]
        : [[-L / 2 + 0.3, L / 2 - 0.3]]
    for (const side of [-1, 1]) {
      for (const [z0, z1] of segs(side)) {
        const len = z1 - z0
        const zc = (z0 + z1) / 2
        b.block(ivory, 0.06, 0.74, len, side * (X - 0.03), 0.36, zc)
        b.block(accent, 0.07, 0.07, len, side * (X - 0.03), 1.06, zc)
        b.add(new THREE.PlaneGeometry(len, 1.32), glassM, side * (X - 0.01), 1.79, zc, (side * Math.PI) / 2)
        for (let z = z0; z <= z1 + 0.01; z += len / Math.max(1, Math.round(len / 1.4))) b.block(ivory, 0.08, 1.34, 0.1, side * (X - 0.04), 1.12, z)
      }
      b.block(ivory, 0.06, 0.56, L - 0.6, side * (X - 0.03), 2.45, 0)
    }
    // roof with battery pods, rounded noses with windscreens, lights and destination display
    b.add(rbox(W, 0.32, L - 0.4, 0.14, 2), ivory, 0, 3.15, 0)
    for (const z of [-2.2, 2.2]) b.add(rbox(1.6, 0.3, 2.4, 0.12, 2), ivory, 0, 3.45, z)
    for (const s of [-1, 1]) {
      b.add(rbox(W, 2.95, 1.3, 0.5, 3), ivory, 0, 1.78, s * (L / 2 + 0.2))
      b.add(new THREE.PlaneGeometry(W - 0.5, 1.25), screen, 0, 1.95, s * (L / 2 + 0.86), s < 0 ? Math.PI : 0)
      b.add(new THREE.PlaneGeometry(1.3, 0.3), dest, 0, 2.86, s * (L / 2 + 0.851), s < 0 ? Math.PI : 0)
      for (const hx of [-0.85, 0.85]) b.add(new THREE.CircleGeometry(0.09, 16), head, hx, 0.78, s * (L / 2 + 0.851), s < 0 ? Math.PI : 0)
      b.block(accent, W - 0.1, 0.07, 0.04, 0, 1.06, s * (L / 2 + 0.84))
    }
    // interior: seats (priority seats by the doors), a wheelchair space, grab poles, light strips
    const seat = (x: number, z: number, m: THREE.Material, face: number) => {
      b.add(rbox(0.46, 0.09, 0.44, 0.03, 1), m, x, 0.8, z)
      b.add(rbox(0.46, 0.52, 0.08, 0.03, 1), m, x, 1.1, z - face * 0.22, 0, face * 0.12)
      b.block(dark, 0.08, 0.42, 0.08, x, 0.36, z)
    }
    for (const side of [-1, 1])
      for (let z = -4.0; z <= 4.01; z += 0.9) {
        if (DOORS.some((d) => Math.abs(z - d) < 0.95)) continue
        if (side > 0 && Math.abs(z) < 1.1) continue
        const prio = DOORS.some((d) => Math.abs(z - d) < 1.9)
        seat(side * 0.82, z, prio ? prioM : seatM, z < 0 ? 1 : -1)
      }
    b.add(new THREE.PlaneGeometry(1.0, 1.4), access, 0.7, 0.362, 0, 0, -Math.PI / 2)
    b.block(dark, 0.06, 0.5, 1.3, X - 0.12, 0.55, 0)
    for (const d of DOORS)
      for (const s of [-1, 1]) {
        b.cyl(pole, 0.022, 0.022, 2.6, -0.35, 0.36, d + s * 0.85, 8)
        b.cyl(pole, 0.022, 0.022, 2.6, 0.35, 0.36, d + s * 0.85, 8)
      }
    for (const s of [-1, 1]) {
      b.add(new THREE.CylinderGeometry(0.02, 0.02, L - 1.2, 8), pole, s * 0.5, 2.25, 0, 0, Math.PI / 2)
      b.block(lightM, 0.12, 0.02, L - 1.6, s * 0.6, 2.96, 0)
    }
    const shell = b.build({ shadows: true })
    root.add(shell)
    // door leaves (sliding plug doors) and level-boarding bridge plates
    const leafGeo = rbox(0.05, 2.1, 0.7, 0.02, 1)
    const paneGeo = new THREE.PlaneGeometry(0.46, 1.25)
    const plateGeo = new THREE.BoxGeometry(0.34, 0.025, 1.3)
    const leaves: { m: THREE.Object3D; z: number; dir: number }[] = []
    const plates: THREE.Mesh[] = []
    for (const d of DOORS) {
      for (const s of [-1, 1]) {
        const g = new THREE.Group()
        const leaf = new THREE.Mesh(leafGeo, ivory)
        leaf.castShadow = true
        const pane = new THREE.Mesh(paneGeo, glassM)
        pane.rotation.y = -Math.PI / 2
        pane.position.set(-0.03, 0.25, 0)
        g.add(leaf, pane)
        g.position.set(-X + 0.02, 0.36 + 1.05, d + s * 0.35)
        root.add(g)
        leaves.push({ m: g, z: d + s * 0.35, dir: s })
      }
      const plate = new THREE.Mesh(plateGeo, P.std('#9aa3ab', 0.4, 0.8))
      plate.position.set(-X + 0.15, 0.33, d)
      root.add(plate)
      plates.push(plate)
    }
    return { root, leaves, plates, X, extra: [leafGeo, paneGeo, plateGeo] }
  }, [P])
  useEffect(
    () => () => {
      built.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
    },
    [built],
  )
  const S = useRef({ mode: 'dwell' as 'approach' | 'dwell' | 'depart' | 'away', t: 0, dwell: 12, next: 0, fast: false, seen: -1 })
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const s = S.current
    const demoAt = rt.demos.transit ?? -1
    if (demoAt !== s.seen) {
      s.seen = demoAt
      if (demoAt > 0) {
        if (s.mode === 'dwell') s.dwell = Math.max(s.dwell, s.t + 14)
        else if (s.mode === 'approach') s.next = 16
        else {
          s.mode = 'approach'
          s.t = 0
          s.fast = true
          s.next = 16
        }
      }
    }
    let z = STOP_Z
    let k = 0
    if (director.reduced) {
      k = since('transit') < 30 ? 1 : 0
    } else {
      s.t += dt
      if (s.mode === 'approach') {
        const A = s.fast ? 6 : 10
        const u = Math.min(1, s.t / A)
        z = 60 + (STOP_Z - 60) * (1 - (1 - u) ** 3)
        if (u >= 1) {
          s.mode = 'dwell'
          s.t = 0
          s.dwell = s.next || 10
          s.next = 0
          s.fast = false
        }
      } else if (s.mode === 'dwell') {
        k = clamp01((s.t - 1) / 1.2) * clamp01((s.dwell - 1 - s.t) / 1.2)
        if (s.t >= s.dwell) {
          s.mode = 'depart'
          s.t = 0
        }
      } else if (s.mode === 'depart') {
        const u = Math.min(1, s.t / 10)
        z = STOP_Z + (-120 - STOP_Z) * u ** 3
        if (u >= 1) {
          s.mode = 'away'
          s.t = 0
        }
      } else {
        z = -120
        if (s.t >= 7) {
          s.mode = 'approach'
          s.t = 0
        }
      }
    }
    built.root.visible = s.mode !== 'away' || director.reduced
    built.root.position.z = z
    for (const l of built.leaves) {
      l.m.position.z = l.z + l.dir * 0.68 * k
      l.m.position.x = -built.X + 0.02 - 0.06 * Math.min(1, k * 4)
    }
    for (const p of built.plates) p.position.x = -built.X + 0.15 - 0.24 * k
  })
  return <primitive object={built.root} {...clickable('demo:transit')} />
}

/* ------------------------------------------------------------------ */
/* the greenhouse's plants, drip irrigation and sensors                  */

function FarmLife({ P }: { P: Palette }) {
  const built = useMemo(() => {
    const g = new THREE.Group()
    const r = rand(77)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const lettuceGeo = new THREE.IcosahedronGeometry(1, 1)
    const lettuce = new THREE.InstancedMesh(lettuceGeo, P.std('#8cc65a', 0.8, 0, { flatShading: true }), 24)
    let i = 0
    for (const z of [-8.0, -8.6])
      for (let k = 0; k < 12; k++) {
        e.set(0, r() * 6, 0)
        q.setFromEuler(e)
        const s = 0.16 + r() * 0.05
        m.compose(new THREE.Vector3(-20.3 + k * 0.53, 0.66, z), q, new THREE.Vector3(s, s * 0.6, s))
        lettuce.setMatrixAt(i++, m)
      }
    const vines = new THREE.InstancedMesh(lettuceGeo, P.std('#3f7f3a', 0.85, 0, { flatShading: true }), 8)
    const fruit = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), P.std('#d9412e', 0.4), 40)
    let f = 0
    for (let k = 0; k < 8; k++) {
      const x = -20.3 + k * 0.82
      e.set(0, r() * 6, 0)
      q.setFromEuler(e)
      m.compose(new THREE.Vector3(x, 1.25, -11.7), q, new THREE.Vector3(0.24, 0.62, 0.24))
      vines.setMatrixAt(k, m)
      for (let j = 0; j < 5; j++) {
        m.compose(new THREE.Vector3(x + (r() - 0.5) * 0.36, 0.85 + r() * 0.8, -11.7 + (r() - 0.5) * 0.36), q.identity(), new THREE.Vector3(0.045, 0.045, 0.045))
        fruit.setMatrixAt(f++, m)
      }
    }
    for (const im of [lettuce, vines, fruit]) {
      im.castShadow = true
      im.receiveShadow = true
      im.computeBoundingSphere()
      g.add(im)
    }
    // drip droplets under the emitters
    const N = 48
    const pos = new Float32Array(N * 3)
    const phase = new Float32Array(N)
    for (let n = 0; n < N; n++) {
      const bed = n % 2 ? -8.3 : -11.7
      pos[n * 3] = -20.4 + ((n >> 1) / (N / 2)) * 6.2
      pos[n * 3 + 1] = 0.64
      pos[n * 3 + 2] = bed + (n % 4 < 2 ? -0.25 : 0.25)
      phase[n] = r()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const dropM = P.track(new THREE.PointsMaterial({ color: '#a9e1ff', size: 0.05, transparent: true, opacity: 0.4, depthWrite: false }))
    const drops = new THREE.Points(geo, dropM)
    drops.frustumCulled = false
    g.add(drops)
    // sensor LEDs
    const ledM = P.glow('#5dff9b', 1.6)
    const leds = [
      [-19.8, -8.3],
      [-15.6, -8.3],
      [-19.0, -11.7],
      [-15.0, -11.7],
    ].map(([sx, sz]) => new THREE.SphereGeometry(0.016, 8, 6).translate(sx + 0.03, 1.04, sz + 0.45))
    g.add(new THREE.Mesh(mergeGeometries(leds), ledM))
    leds.forEach((l) => l.dispose())
    return { g, drops, pos, phase, dropM, ledM }
  }, [P])
  useEffect(
    () => () => {
      built.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
    },
    [built],
  )
  const ledBase = useMemo(() => new THREE.Color('#5dff9b'), [])
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const boost = since('farm') < 12 ? 1 : 0
    const sp = (0.5 + boost * 1.8) * (director.reduced ? 0.2 : 1)
    const p = built.pos
    for (let n = 0; n < built.phase.length; n++) {
      built.phase[n] = (built.phase[n] + dt * sp) % 1
      p[n * 3 + 1] = 0.64 - built.phase[n] * 0.05
    }
    built.drops.geometry.attributes.position.needsUpdate = true
    built.dropM.opacity += ((boost ? 0.95 : 0.35) - built.dropM.opacity) * 0.1
    const blink = Math.sin(state.clock.elapsedTime * (boost ? 9 : 2.2)) > 0 ? 1 : 0.25
    built.ledM.color.copy(ledBase).multiplyScalar(1.6 * blink)
  })
  return <primitive object={built.g} />
}

/* ------------------------------------------------------------------ */
/* the water works: tank levels, flows through the pipes, pool jets      */

function WaterWorks({ P, water }: { P: Palette; water: THREE.MeshStandardMaterial }) {
  const built = useMemo(() => {
    const g = new THREE.Group()
    const levelM = P.glow('#5fc8ff', 1.2)
    const levelGeo = new THREE.BoxGeometry(0.05, 1, 0.1).translate(0, 0.5, 0)
    const levels = [-24.6, -27.5, -30.4].map((tz) => {
      const m = new THREE.Mesh(levelGeo, levelM)
      m.position.set(-18.37, 0.4, tz)
      g.add(m)
      return m
    })
    const flow = flowMat(P, '#6fd0ff')
    const paths = [
      [new THREE.Vector3(-20.4, 4.15, -24.0), new THREE.Vector3(-20.4, 3.3, -24.0), new THREE.Vector3(-19.6, 3.15, -24.4)],
      [new THREE.Vector3(-18.5, 0.55, -24.6), new THREE.Vector3(-16.95, 0.55, -24.6), new THREE.Vector3(-16.95, 0.55, -27.5), new THREE.Vector3(-15.9, 0.55, -27.5)],
      [new THREE.Vector3(-18.5, 0.55, -30.4), new THREE.Vector3(-16.95, 0.55, -30.4), new THREE.Vector3(-16.95, 0.55, -28.4), new THREE.Vector3(-15.9, 0.6, -28.6)],
      [new THREE.Vector3(-15.3, 0.4, -30.3), new THREE.Vector3(-13.5, 0.2, -31.4), new THREE.Vector3(-11.6, 0.2, -31.4), new THREE.Vector3(-11.3, 0.8, -31.4)],
    ].map((p) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'catmullrom', 0.1), 48, 0.085, 8, false))
    g.add(new THREE.Mesh(mergeGeometries(paths), flow))
    paths.forEach((p) => p.dispose())
    // small bubbling jets in the reflecting pools
    const jetM = P.holo('#d6f4ff', 0.55)
    const jets = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.05, 1, 8).translate(0, 0.5, 0), jetM, 12)
    jets.frustumCulled = false
    g.add(jets)
    return { g, levels, flow, jets }
  }, [P])
  useEffect(
    () => () => {
      built.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
    },
    [built],
  )
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  useFrame((state) => {
    const t = state.clock.elapsedTime * (director.reduced ? 0.15 : 1)
    const boost = since('water') < 12 ? 1 : 0
    built.flow.uniforms.uTime.value = t
    built.flow.uniforms.uBoost.value += ((boost ? 1 : 0.25) - built.flow.uniforms.uBoost.value) * 0.05
    built.levels.forEach((m, i) => {
      const target = i === 2 && boost ? 2.3 : 1.4 + 0.5 * Math.sin(t * 0.15 + i * 2)
      m.scale.y += (target - m.scale.y) * 0.03
    })
    if (water.normalMap) water.normalMap.offset.set(t * 0.02, t * 0.035)
    for (let i = 0; i < 12; i++) {
      const s = i < 6 ? -1 : 1
      const z = -28.4 - (i % 6) * 1.7
      const h = 0.25 + 0.18 * (0.5 + 0.5 * Math.sin(t * 3.1 + i * 1.7))
      m4.compose(v.set(s * 3.4, 0.2, z), q, sc.set(1, h, 1))
      built.jets.setMatrixAt(i, m4)
    }
    built.jets.instanceMatrix.needsUpdate = true
  })
  return <primitive object={built.g} />
}

/* ------------------------------------------------------------------ */

const TREES: [number, number, number][] = [
  [-6.5, 3.2, 1.25],
  [6.5, 3.4, 1.3],
  ...[35, 70, 110, 145, 215, 250, 290, 325].map((a): [number, number, number] => {
    const r = (a * Math.PI) / 180
    return [CITY.x + Math.sin(r) * 11.6, CITY.z + Math.cos(r) * 11.6, 1.15 + (a % 3) * 0.12]
  }),
  [-9.6, -36.5, 1.3],
  [10.5, -36.5, 1.25],
  [-9.5, -40.6, 1.1],
  [9.5, -40.6, 1.15],
  [-14.5, -2.5, 1.4],
  [-17.5, 1.5, 1.2],
  [-20.8, -3.0, 1.3],
  [9.6, 1.6, 1.2],
  [11.6, -3.6, 1.1],
  [-22.2, -18.0, 1.3],
  [-16.4, -18.6, 1.2],
  [13.6, -19.6, 1.15],
  [-16.0, -38.6, 1.4],
  [15.0, -38.4, 1.3],
  [-20.4, -38.0, 1.2],
]

export default function Era2036() {
  const P = usePalette()
  const lang = useStore((s) => s.lang)
  const t = JOURNEY_UI[lang]
  const g = t.scene.galleries
  const district = useDistrict(P)
  const around = useSurroundings(P)
  useTurbines(around.group)
  const sim = useMemo(() => new SimScreen(), [])
  useEffect(() => () => sim.dispose(), [sim])
  const screens = useMemo(() => {
    const glow = (tex: THREE.Texture) => P.track(new THREE.MeshBasicMaterial({ map: P.tex(tex), toneMapped: false }))
    return {
      sim: P.track(new THREE.MeshBasicMaterial({ map: sim.texture, toneMapped: false })),
      map: P.std('#ffffff', 0.6, 0, { map: P.tex(districtMapTex()), emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 }),
      tactile: P.std('#ffffff', 0.7, 0, { map: P.tex(districtMapTex()) }),
      sahel: glow(sahelTex()),
      moisture: glow(moistureTex()),
      route: glow(stationScreenTex()),
      levels: glow(uiTex('battery')),
      captions: glow(uiTex('captions')),
      braille: P.std('#ffffff', 0.6, 0, { map: P.tex(uiTex('braille')) }),
    }
  }, [P, sim])
  useFrame(() => sim.update())

  usePlaceLayout('2036', true, () => ({
    walk: { minX: -22.6, maxX: 19.8, minZ: GATE_Z + 0.3, maxZ: 5.4 },
    boxes: district.boxes,
    circles: [
      ...district.circles,
      ...TREES.map(([x, z]) => ({ x, z, r: 0.32 })),
      { x: -2.9, z: -12.2, r: 0.55 },
      { x: -7.5, z: -3.8, r: 0.5 },
      { x: -12.6, z: -23.2, r: 0.6 },
      { x: 12.4, z: -24.6, r: 0.55 },
      { x: 12.4, z: -30.4, r: 0.55 },
    ],
    interactables: [
      { id: 'installation', x: CITY.x, y: 1.3, z: CITY.z, range: 5.8, facing: 0.5, view: 7.5, framePitch: 0.45 },
      { id: 'experience', x: 2.9, y: 1.1, z: -12.2, range: 2.4, facing: 0.55, view: 6.6, frame: { x: 1.4, y: 0.9, z: CITY.z }, frameYaw: 0, framePitch: 0.5 },
      { id: 'artifact:2036-cities', x: -2.9, y: 1.2, z: -12.2, range: 2.6, facing: 0.5 },
      { id: 'artifact:2036-education', x: -7.5, y: 1.2, z: -3.8, range: 2.6, facing: 0.5 },
      { id: 'artifact:2036-water', x: -12.6, y: 1.2, z: -23.2, range: 2.8, facing: 0.5 },
      { id: 'artifact:2036-health', x: 12.4, y: 1.2, z: -24.6, range: 2.6, facing: 0.5 },
      { id: 'artifact:2036-robotics', x: 12.4, y: 1.2, z: -30.4, range: 2.6, facing: 0.5 },
      { id: 'demo:transit', x: 16.0, y: 1.3, z: -7.0, range: 2.6, facing: 0.5, view: 7, frame: { x: TRACK_X - 1, y: 1.6, z: STOP_Z }, frameYaw: -1.35, framePitch: 0.12 },
      { id: 'demo:water', x: -12.4, y: 1.2, z: -29.6, range: 2.6, facing: 0.5 },
      { id: 'demo:farm', x: -11.9, y: 1.1, z: -7.2, range: 2.6, facing: 0.5 },
      { id: 'demo:assist', x: 10.9, y: 1.1, z: -27.5, range: 2.6, facing: 0.5 },
      { id: 'next', x: 0, y: 1.4, z: GATE_Z + 0.1, range: 3.6, facing: 0.55 },
      { id: 'door', x: 0, y: 1.4, z: 5.3, range: 3.4, facing: 0.55 },
    ],
  }))

  const sign = { bg: '#f4f0e6', fg: '#1d3b33', weight: '700' }
  const note = { bg: '#1d3b33', fg: '#e9f5ee', weight: '600' }
  return (
    <group>
      <SkyDome top="#5f9fd6" horizon="#d6e6ec" bottom="#c9d3c4" sun={SUN} />
      <primitive object={district.group} />
      <primitive object={around.group} />
      <Trees P={P} items={TREES} />
      <CityModel P={P} />
      <Tram P={P} />
      <FarmLife P={P} />
      <WaterWorks P={P} water={district.M.water} />
      {/* screens */}
      <mesh material={screens.sim} position={[2.9 + Math.sin(0.2) * 0.02, 1.1, -12.18 + Math.cos(0.2) * 0.02]} rotation={[-0.6, 0.2, 0, 'YXZ']} {...clickable('experience')}>
        <planeGeometry args={[0.66, 0.42]} />
      </mesh>
      <mesh material={screens.map} position={[3.6 + Math.sin(-0.25) * 0.085, 1.3, -0.6 + Math.cos(-0.25) * 0.085]} rotation-y={-0.25}>
        <planeGeometry args={[0.86, 0.86]} />
      </mesh>
      <mesh material={screens.route} position={[18.25, 3.05, -8.0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[1.7, 0.62]} />
      </mesh>
      <mesh material={screens.route} position={[15.91, 1.4, -7.0]} rotation-y={-Math.PI / 2} {...clickable('demo:transit')}>
        <planeGeometry args={[0.68, 0.26]} />
      </mesh>
      <mesh material={screens.moisture} position={[-11.9 + Math.cos(0.3) * 0.085, 1.15, -7.2 + Math.sin(0.3) * 0.085]} rotation-y={Math.PI / 2 - 0.3} {...clickable('demo:farm')}>
        <planeGeometry args={[0.6, 0.34]} />
      </mesh>
      <mesh material={screens.sahel} position={[-12.31, 1.12, -29.6]} rotation-y={Math.PI / 2} {...clickable('demo:water')}>
        <planeGeometry args={[0.68, 0.4]} />
      </mesh>
      <mesh material={screens.levels} position={[-14.2, 1.9, -22.55]}>
        <planeGeometry args={[1.56, 0.86]} />
      </mesh>
      <mesh material={screens.captions} position={[10.81, 1.15, -27.5]} rotation-y={-Math.PI / 2} {...clickable('demo:assist')}>
        <planeGeometry args={[0.68, 0.42]} />
      </mesh>
      <mesh material={screens.captions} position={[18.79, 2.1, -27.5]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[3.2, 1.8]} />
      </mesh>
      <mesh material={screens.tactile} position={[16.4, 1.0, -30.2]} rotation={[-Math.PI / 2 + 0.35, -Math.PI / 2, 0, 'YXZ']}>
        <planeGeometry args={[1.44, 0.86]} />
      </mesh>
      <mesh material={screens.braille} position={[16.4 - 0.52, 0.86, -30.2]} rotation={[-Math.PI / 2 + 0.35, -Math.PI / 2, 0, 'YXZ']}>
        <planeGeometry args={[1.3, 0.12]} />
      </mesh>
      {/* artifacts */}
      <Station id="2036-cities" model="city2036" P={P} x={-2.9} z={-12.2} y={0.1} color="#7fdc9a" />
      <Station id="2036-education" model="tablet2036" P={P} x={-7.5} z={-3.8} color="#7fdc9a" />
      <Station id="2036-water" model="water2036" P={P} x={-12.6} z={-23.2} ry={Math.PI / 2} color="#7fdc9a" />
      <Station id="2036-health" model="clinic2036" P={P} x={12.4} z={-24.6} y={0.1} color="#7fdc9a" />
      <Station id="2036-robotics" model="robot2036" P={P} x={12.4} z={-30.4} y={0.1} plinth="square" color="#7fdc9a" />
      {/* signage */}
      <Sign key={`city-${lang}`} P={P} lines={[g.city]} w={3.2} h={0.42} pos={[0, 0.5, -10.05]} rx={-0.45} opts={sign} />
      <Sign key={`ill-${lang}`} P={P} lines={[t.scene.illustrative]} w={3.2} h={0.18} pos={[0, 0.2, -9.95]} rx={-0.45} opts={note} />
      <Sign key={`tr-${lang}`} P={P} lines={[g.transit]} w={3.4} h={0.42} pos={[15.95, 3.55, -10]} ry={-Math.PI / 2} opts={sign} />
      <Sign key={`trn-${lang}`} P={P} lines={[t.scene.imagined]} w={0.78} h={0.12} pos={[15.91, 1.85, -7.0]} ry={-Math.PI / 2} opts={note} />
      <Sign key={`wa-${lang}`} P={P} lines={[g.water]} w={3.4} h={0.42} pos={[-10.55, 3.75, -27.5]} ry={Math.PI / 2} opts={sign} />
      <Sign key={`wan-${lang}`} P={P} lines={[t.scene.aridNote]} w={5.4} h={0.26} pos={[-10.55, 3.3, -27.5]} ry={Math.PI / 2} opts={note} />
      <Sign key={`fa-${lang}`} P={P} lines={[g.farm]} w={2.8} h={0.38} pos={[-12.72, 2.85, -10]} ry={Math.PI / 2} opts={sign} />
      <Sign key={`as-${lang}`} P={P} lines={[g.assist]} w={3.4} h={0.42} pos={[9.45, 3.75, -27.5]} ry={-Math.PI / 2} opts={sign} />
      <Sign key={`asn-${lang}`} P={P} lines={[t.scene.assistNote]} w={5.6} h={0.26} pos={[9.45, 3.3, -27.5]} ry={-Math.PI / 2} opts={note} />
      <Sign key={`le-${lang}`} P={P} lines={[g.learning]} w={3.2} h={0.36} pos={[-7.5, 3.0, -1.5]} opts={sign} />
      <Sign key={`spec-${lang}`} P={P} lines={[t.speculative]} w={1.0} h={0.14} pos={[3.6 + Math.sin(-0.25) * 0.085, 2.05, -0.6 + Math.cos(-0.25) * 0.085]} ry={-0.25} opts={note} />
      <Sign key={`gate-${lang}`} P={P} lines={[t.speculative]} w={3.4} h={0.22} pos={[0, 4.35, GATE_Z - 0.05]} opts={{ bg: '#f4e4b8', fg: '#3a2a08', weight: '700' }} />
      {/* portals */}
      <TimeDoor id="next" P={P} pos={[0, 0, GATE_Z]} color="#ffd27a" label={`2046 — ${ERAS['2046'].text[lang].title}`} w={2.6} h={3.2} />
      <TimeDoor id="door" P={P} pos={[0, 0, 5.45]} ry={Math.PI} color="#d4b477" label={t.hud.corridor} w={2.4} h={2.95} />
      <PlaceReady place="2036" />
    </group>
  )
}
