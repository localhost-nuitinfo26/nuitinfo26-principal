import * as THREE from 'three'
import { ATRIUM_LAYOUT as L, GATES, polar } from './layout'

/**
 * Procedural canvas textures for the atrium. Nothing is downloaded; every texture
 * is owned by the caller and must be disposed by it.
 */

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return { c, ctx: c.getContext('2d')! }
}

/**
 * Overlay fine grain with a small repeated noise tile. (A per-pixel pass over a
 * 1–2k canvas cost hundreds of ms of main thread during the portal transition.)
 */
function grain(ctx: CanvasRenderingContext2D, size: number, r: () => number, alpha: number) {
  const { c: nc, ctx: nctx } = makeCanvas(128, 128)
  const img = nctx.createImageData(128, 128)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = Math.floor(r() * alpha)
  }
  nctx.putImageData(img, 0, 0)
  const pattern = ctx.createPattern(nc, 'repeat')
  if (!pattern) return
  ctx.fillStyle = pattern
  ctx.fillRect(0, 0, size, size)
}

/** Floor extent covered by the floor textures (metres, square, centred on the core). */
export const FLOOR_SPAN = 40

/**
 * Polished obsidian floor laid in rings: concentric joints, radial joints that
 * double in number every few rings, slight per-tile tone variation.
 * Returns a colour map and a roughness map.
 */
const floorCache = new Map<number, { map: THREE.CanvasTexture; rough: THREE.CanvasTexture }>()
/** Built once per size and kept (pre-built while the portal fly-through plays). */
export function floorTextures(size: number) {
  let t = floorCache.get(size)
  if (!t) floorCache.set(size, (t = buildFloorTextures(size)))
  return t
}

function buildFloorTextures(size: number) {
  const { c, ctx } = makeCanvas(size, size)
  const { c: rc, ctx: rctx } = makeCanvas(size, size)
  const px = size / FLOOR_SPAN
  const cx = size / 2
  const r = rng(7)
  ctx.fillStyle = '#0b0f16'
  ctx.fillRect(0, 0, size, size)
  rctx.fillStyle = '#a8a8a8'
  rctx.fillRect(0, 0, size, size)

  // tiles: per ring, per sector, a slightly different tone
  const rings = [0, 4.6, 6.4, 8.2, 10, 11.8, 13.6, 15.6, 17.2, 20]
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i] * px
    const r1 = rings[i + 1] * px
    const sectors = i === 0 ? 1 : rings[i] < 9 ? 16 : rings[i] < 14 ? 32 : 48
    for (let s = 0; s < sectors; s++) {
      const a0 = (s / sectors) * Math.PI * 2
      const a1 = ((s + 1) / sectors) * Math.PI * 2
      const v = 9 + r() * 7
      const g = 135 + r() * 45
      for (const [k, fill] of [
        [ctx, `rgb(${v},${v + 3},${v + 8})`],
        [rctx, `rgb(${g},${g},${g})`],
      ] as const) {
        k.fillStyle = fill
        k.beginPath()
        k.arc(cx, cx, r1, a0, a1)
        k.arc(cx, cx, r0, a1, a0, true)
        k.closePath()
        k.fill()
      }
    }
  }
  // joints
  const joint = (draw: (k: CanvasRenderingContext2D) => void) => {
    ctx.strokeStyle = 'rgba(0,0,0,0.85)'
    ctx.lineWidth = Math.max(1, px * 0.035)
    draw(ctx)
    rctx.strokeStyle = '#ececec'
    rctx.lineWidth = Math.max(1, px * 0.05)
    draw(rctx)
  }
  joint((k) => {
    for (const rr of rings.slice(1)) {
      k.beginPath()
      k.arc(cx, cx, rr * px, 0, Math.PI * 2)
      k.stroke()
    }
  })
  joint((k) => {
    for (let i = 1; i < rings.length - 1; i++) {
      const sectors = rings[i] < 9 ? 16 : rings[i] < 14 ? 32 : 48
      for (let s = 0; s < sectors; s++) {
        const a = (s / sectors) * Math.PI * 2
        k.beginPath()
        k.moveTo(cx + Math.cos(a) * rings[i] * px, cx + Math.sin(a) * rings[i] * px)
        k.lineTo(cx + Math.cos(a) * rings[i + 1] * px, cx + Math.sin(a) * rings[i + 1] * px)
        k.stroke()
      }
    }
  })
  grain(ctx, size, r, 9)

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const rough = new THREE.CanvasTexture(rc)
  for (const t of [map, rough]) {
    t.anisotropy = 8
    t.needsUpdate = true
  }
  return { map, rough }
}

/** Canvas coordinates (pixels) of a floor point. Canvas top = world -z (north). */
const floorPx = (x: number, z: number, size: number) => [size / 2 + (x / FLOOR_SPAN) * size, size / 2 + (z / FLOOR_SPAN) * size]

/**
 * Light inlays set into the floor, as an additive mask (white on black). The
 * engraved timeline runs from the arrival portal to the dais; guide lines lead
 * to the three gates.
 */
export function inlayTexture(size: number) {
  const { c, ctx } = makeCanvas(size, size)
  const px = size / FLOOR_SPAN
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, size, size)
  const ring = (rr: number, w: number, a: number) => {
    ctx.strokeStyle = `rgba(255,255,255,${a})`
    ctx.lineWidth = w * px
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, rr * px, 0, Math.PI * 2)
    ctx.stroke()
  }
  ring(L.dais.r + 0.25, 0.05, 1)
  ring(L.dais.r + 0.55, 0.02, 0.6)
  ring(L.walkR + 0.4, 0.05, 0.75)
  ring(9.1, 0.018, 0.35)

  const line = (x0: number, z0: number, x1: number, z1: number, w: number, a: number) => {
    const [ax, ay] = floorPx(x0, z0, size)
    const [bx, by] = floorPx(x1, z1, size)
    ctx.strokeStyle = `rgba(255,255,255,${a})`
    ctx.lineWidth = w * px
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
    ctx.stroke()
  }
  // timeline (portal → dais), double rail with year marks
  line(-0.35, 17.6, -0.35, L.dais.r + 0.6, 0.03, 0.9)
  line(0.35, 17.6, 0.35, L.dais.r + 0.6, 0.03, 0.9)
  for (const z of TIMELINE_Z) {
    line(-0.75, z, 0.75, z, 0.05, 1)
    const [dx, dy] = floorPx(0, z, size)
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    const d = 0.16 * px
    ctx.moveTo(dx, dy - d)
    ctx.lineTo(dx + d, dy)
    ctx.lineTo(dx, dy + d)
    ctx.lineTo(dx - d, dy)
    ctx.closePath()
    ctx.fill()
  }
  for (let z = 17.2; z > L.dais.r + 0.8; z -= 0.44) line(-0.35, z, -0.18, z, 0.015, 0.5)

  // guide lines to the gates
  for (const g of GATES) {
    const [x0, z0] = polar(L.dais.r + 0.6, g.phi)
    const [x1, z1] = polar(L.walkR + 0.4, g.phi)
    const [nx, nz] = polar(1, g.phi + Math.PI / 2)
    for (const o of [-0.5, 0.5]) line(x0 + nx * o, z0 + nz * o, x1 + nx * o, z1 + nz * o, 0.025, 0.8)
    for (let k = 0; k < 5; k++) {
      const t = 0.15 + k * 0.17
      const [mx, mz] = polar(L.dais.r + 0.6 + t * (L.walkR - L.dais.r - 0.2), g.phi)
      line(mx - nx * 0.5, mz - nz * 0.5, mx + nx * 0.5, mz + nz * 0.5, 0.025, 0.8)
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

export const TIMELINE_YEARS = [2006, 2016, 2026, 2036, 2046]
export const TIMELINE_Z = [16.6, 14.4, 12.2, 10, 7.8]

export interface TextOpts {
  font?: string
  size?: number
  color?: string
  spacing?: number
  padding?: number
  glow?: number
}

/** A single line of text on a transparent canvas. Returns the texture and its aspect ratio. */
export function textTexture(text: string, o: TextOpts = {}) {
  const size = o.size ?? 96
  const font = `${size}px ${o.font ?? 'Cinzel, serif'}`
  const probe = makeCanvas(8, 8).ctx
  probe.font = font
  const spacing = (o.spacing ?? 0.18) * size
  const w = Math.ceil(probe.measureText(text).width + spacing * text.length + (o.padding ?? 0.6) * size * 2)
  const h = Math.ceil(size * 1.5)
  const { c, ctx } = makeCanvas(w, h)
  ctx.font = font
  ctx.textBaseline = 'middle'
  ctx.fillStyle = o.color ?? '#fff'
  if (o.glow) {
    ctx.shadowColor = o.color ?? '#fff'
    ctx.shadowBlur = o.glow
  }
  let x = (o.padding ?? 0.6) * size
  for (const ch of text) {
    ctx.fillText(ch, x, h / 2 + size * 0.04)
    x += ctx.measureText(ch).width + spacing
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  return { tex, aspect: w / h }
}

export const BAND_TEXT = ['ARCHIVE OF HUMANITY', 'FORTY YEARS OF PROGRESS', '2006 — 2046', 'KNOWLEDGE BELONGS TO EVERYONE']

/**
 * The inscription band: engraved capitals running around the hall. Colour map
 * (stone with darker engraving) and an emissive mask for the gilded letters.
 * Covers half the circumference; repeated twice.
 */
export function bandTextures(width: number) {
  const h = Math.round(width / 52)
  const { c, ctx } = makeCanvas(width, h)
  const { c: ec, ctx: ectx } = makeCanvas(width, h)
  ctx.fillStyle = '#3b434e'
  ctx.fillRect(0, 0, width, h)
  ectx.fillStyle = '#000'
  ectx.fillRect(0, 0, width, h)
  // rules above and below
  for (const k of [ctx, ectx]) {
    k.fillStyle = k === ctx ? '#1b2129' : '#7a6440'
    k.fillRect(0, h * 0.06, width, h * 0.03)
    k.fillRect(0, h * 0.91, width, h * 0.03)
  }
  const size = h * 0.5
  const font = `500 ${size}px Cinzel, serif`
  ctx.font = ectx.font = font
  ctx.textBaseline = ectx.textBaseline = 'middle'
  const parts = BAND_TEXT
  const sep = size * 2.4
  const natural = parts.reduce((s, p) => s + ctx.measureText(p).width, 0) + sep * parts.length
  // spread letters to fill the width exactly, so the band loops seamlessly
  const letters = parts.reduce((s, p) => s + p.length, 0)
  const extra = (width - natural) / letters
  let x = sep / 2
  for (const p of parts) {
    for (const ch of p) {
      ctx.fillStyle = '#12171e'
      ctx.fillText(ch, x + 1.5, h / 2 + 2)
      ectx.fillStyle = '#fff'
      ectx.fillText(ch, x, h / 2)
      x += ctx.measureText(ch).width + extra
    }
    // diamond separator
    const dx = x + sep / 2 - extra / 2
    for (const k of [ctx, ectx]) {
      k.fillStyle = k === ctx ? '#12171e' : '#fff'
      k.beginPath()
      k.moveTo(dx, h / 2 - size * 0.16)
      k.lineTo(dx + size * 0.16, h / 2)
      k.lineTo(dx, h / 2 + size * 0.16)
      k.lineTo(dx - size * 0.16, h / 2)
      k.fill()
    }
    x += sep
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const emissive = new THREE.CanvasTexture(ec)
  for (const t of [map, emissive]) {
    t.wrapS = THREE.RepeatWrapping
    // seen from inside the cylinder: mirror horizontally so the text reads left → right
    t.repeat.set(-2, 1)
    t.anisotropy = 8
    t.needsUpdate = true
  }
  return { map, emissive }
}

/** Vertical wall panels: stone ashlar with fine joints. Used as colour + bump. */
export function wallTexture(size: number) {
  const { c, ctx } = makeCanvas(size, size)
  const r = rng(3)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, size, size)
  const rows = 4
  const cols = 2
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const v = 112 + r() * 36
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.fillRect((x * size) / cols + 2, (y * size) / rows + 2, size / cols - 4, size / rows - 4)
    }
  grain(ctx, size, r, 18)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

/**
 * Backlit fluted glass for the wall niches: fine vertical ribs, brighter toward
 * the top and bottom edges where the hidden light sources are.
 */
export function flutedTexture() {
  const w = 128
  const h = 256
  const { c, ctx } = makeCanvas(w, h)
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.18, '#7a7a7a')
  g.addColorStop(0.5, '#4a4a4a')
  g.addColorStop(0.82, '#7a7a7a')
  g.addColorStop(1, '#ffffff')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 8) {
    const rib = ctx.createLinearGradient(x, 0, x + 8, 0)
    rib.addColorStop(0, 'rgba(0,0,0,0.55)')
    rib.addColorStop(0.5, 'rgba(255,255,255,0.12)')
    rib.addColorStop(1, 'rgba(0,0,0,0.55)')
    ctx.fillStyle = rib
    ctx.fillRect(x, 0, 8, h)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/** Soft radial gradient (glows, light pools). */
export function radialTexture(size = 128) {
  const { c, ctx } = makeCanvas(size, size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}
