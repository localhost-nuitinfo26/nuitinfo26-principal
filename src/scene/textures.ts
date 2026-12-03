import * as THREE from 'three'

/**
 * All surface detail is generated procedurally on a canvas, so the experience
 * ships no third-party image assets and stays small. Textures are cached and
 * disposed together by disposeTextures().
 */

const cache = new Map<string, THREE.Texture>()

function canvas(size: number) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  return { c, ctx }
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function grain(ctx: CanvasRenderingContext2D, size: number, base: number, amount: number, seed: number) {
  const img = ctx.getImageData(0, 0, size, size)
  const r = rng(seed)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (r() - 0.5) * amount
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + v + base))
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + v + base))
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + v + base))
  }
  ctx.putImageData(img, 0, 0)
}

function finish(tex: THREE.Texture, repeat = 1, color = false) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.anisotropy = 8
  if (color) tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/** Titanium cladding: large panels with seams, fine brushed variation. Used as bump + roughness. */
export function panelTexture(size: number) {
  const key = `panel-${size}`
  if (cache.has(key)) return cache.get(key)!
  const { c, ctx } = canvas(size)
  ctx.fillStyle = 'rgb(150,150,150)'
  ctx.fillRect(0, 0, size, size)
  // subtle per-panel tone variation (4 x 4 panels per tile)
  const r = rng(7)
  const n = 4
  const p = size / n
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = 135 + r() * 40
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.fillRect(x * p, y * p, p, p)
      // brushed streaks
      ctx.globalAlpha = 0.08
      for (let k = 0; k < 18; k++) {
        const yy = y * p + r() * p
        ctx.fillStyle = r() > 0.5 ? '#fff' : '#000'
        ctx.fillRect(x * p, yy, p, 1)
      }
      ctx.globalAlpha = 1
    }
  grain(ctx, size, 0, 18, 3)
  // seams
  ctx.fillStyle = 'rgb(20,20,20)'
  const seam = Math.max(2, size / 256)
  for (let i = 0; i <= n; i++) {
    ctx.fillRect(i * p - seam / 2, 0, seam, size)
    ctx.fillRect(0, i * p - seam / 2, size, seam)
  }
  // engraved micro line inside each panel
  ctx.strokeStyle = 'rgb(70,70,70)'
  ctx.lineWidth = Math.max(1, size / 512)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const m = p * 0.12
      ctx.strokeRect(x * p + m, y * p + m, p - 2 * m, p - 2 * m)
    }
  const tex = finish(new THREE.CanvasTexture(c))
  cache.set(key, tex)
  return tex
}

/** Engraved frieze: a geometric meander band above the portal (bump map). */
export function friezeTexture(size: number) {
  const key = `frieze-${size}`
  if (cache.has(key)) return cache.get(key)!
  const w = size
  const h = size / 4
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.fillStyle = 'rgb(190,190,190)'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgb(40,40,40)'
  ctx.lineWidth = h * 0.045
  ctx.lineCap = 'square'
  const cell = h * 0.7
  const y0 = h * 0.15
  for (let x = -cell; x < w + cell; x += cell) {
    ctx.beginPath()
    ctx.moveTo(x, y0 + cell)
    ctx.lineTo(x, y0)
    ctx.lineTo(x + cell * 0.75, y0)
    ctx.lineTo(x + cell * 0.75, y0 + cell * 0.6)
    ctx.lineTo(x + cell * 0.3, y0 + cell * 0.6)
    ctx.lineTo(x + cell * 0.3, y0 + cell * 0.3)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x, y0 + cell)
    ctx.lineTo(x + cell, y0 + cell)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgb(40,40,40)'
  ctx.fillRect(0, h * 0.04, w, h * 0.025)
  ctx.fillRect(0, h * 0.94, w, h * 0.025)
  const tex = finish(new THREE.CanvasTexture(c))
  tex.repeat.set(4, 1)
  cache.set(key, tex)
  return tex
}

/** Polished dark stone plaza: large tiles with tone variation. Returns { map, rough }. */
export function floorTextures(size: number) {
  const key = `floor-${size}`
  if (cache.has(key)) return { map: cache.get(key)!, rough: cache.get(key + '-r')! }
  const tiles = 4
  const t = size / tiles
  const r = rng(42)
  const { c: cm, ctx: cmx } = canvas(size)
  const { c: cr, ctx: crx } = canvas(size)
  for (let y = 0; y < tiles; y++)
    for (let x = 0; x < tiles; x++) {
      const tone = 10 + r() * 4
      cmx.fillStyle = `rgb(${tone},${tone + 3},${tone + 8})`
      cmx.fillRect(x * t, y * t, t, t)
      const rough = 70 + r() * 60
      crx.fillStyle = `rgb(${rough},${rough},${rough})`
      crx.fillRect(x * t, y * t, t, t)
      // faint veining
      cmx.globalAlpha = 0.18
      cmx.strokeStyle = 'rgb(46,52,62)'
      cmx.lineWidth = 1
      for (let v = 0; v < 3; v++) {
        cmx.beginPath()
        let px = x * t + r() * t
        let py = y * t
        cmx.moveTo(px, py)
        for (let s = 0; s < 8; s++) {
          px += (r() - 0.5) * t * 0.25
          py += t / 8
          cmx.lineTo(px, py)
        }
        cmx.stroke()
      }
      cmx.globalAlpha = 1
    }
  grain(cmx, size, 0, 6, 11)
  grain(crx, size, 0, 40, 12)
  // seams: dark in colour, rough in roughness
  const seam = Math.max(2, size / 300)
  for (let i = 0; i <= tiles; i++) {
    cmx.fillStyle = 'rgb(6,8,11)'
    cmx.fillRect(i * t - seam / 2, 0, seam, size)
    cmx.fillRect(0, i * t - seam / 2, size, seam)
    crx.fillStyle = 'rgb(235,235,235)'
    crx.fillRect(i * t - seam / 2, 0, seam, size)
    crx.fillRect(0, i * t - seam / 2, size, seam)
  }
  // scattered imperfections (worn patches) in roughness
  for (let i = 0; i < 140; i++) {
    const g = crx.createRadialGradient(0, 0, 0, 0, 0, 1)
    const v = 160 + r() * 80
    g.addColorStop(0, `rgba(${v},${v},${v},.14)`)
    g.addColorStop(1, `rgba(${v},${v},${v},0)`)
    crx.save()
    crx.translate(r() * size, r() * size)
    crx.scale(4 + r() * size * 0.05, 4 + r() * size * 0.05)
    crx.fillStyle = g
    crx.beginPath()
    crx.arc(0, 0, 1, 0, Math.PI * 2)
    crx.fill()
    crx.restore()
  }
  const map = finish(new THREE.CanvasTexture(cm), 1, true)
  const rough = finish(new THREE.CanvasTexture(cr))
  cache.set(key, map)
  cache.set(key + '-r', rough)
  return { map, rough }
}

/**
 * The chronological dial engraved on the portal ring: one marker per year from
 * 2006 to 2046, minute ticks between. Drawn in polar form so RingGeometry's
 * planar UVs map it exactly. White = engraved (used as emissive + bump).
 */
export function chronoTexture(size: number, inner: number, outer: number) {
  const key = `chrono-${size}-${inner}-${outer}`
  if (cache.has(key)) return cache.get(key)!
  const { c, ctx } = canvas(size)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, size, size)
  const cx = size / 2
  const R = size / 2
  const ri = (inner / outer) * R
  const years = 41
  ctx.translate(cx, cx)
  ctx.strokeStyle = '#fff'
  ctx.fillStyle = '#fff'
  // fine ticks
  const fine = years * 5
  for (let i = 0; i < fine; i++) {
    const a = (i / fine) * Math.PI * 2 - Math.PI / 2
    const major = i % 5 === 0
    const r0 = R * (major ? 0.955 : 0.975)
    ctx.lineWidth = major ? size / 700 : size / 1400
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0)
    ctx.lineTo(Math.cos(a) * R * 0.995, Math.sin(a) * R * 0.995)
    ctx.stroke()
  }
  // circles
  ctx.lineWidth = size / 900
  for (const f of [0.94, ri / R + 0.02]) {
    ctx.beginPath()
    ctx.arc(0, 0, R * f, 0, Math.PI * 2)
    ctx.stroke()
  }
  // year numerals, read clockwise with 2046 at the top
  const fontPx = Math.round((R - ri) * 0.3)
  ctx.font = `500 ${fontPx}px Cinzel, Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const rText = (R * 0.94 + ri) / 2 + (R - ri) * 0.04
  for (let i = 0; i < years; i++) {
    const year = 2046 - i
    const a = -Math.PI / 2 - (i / years) * Math.PI * 2
    ctx.save()
    ctx.rotate(a + Math.PI / 2)
    ctx.translate(0, -rText)
    ctx.globalAlpha = year % 10 === 6 ? 1 : 0.62
    ctx.fillText(String(year), 0, 0)
    ctx.restore()
  }
  ctx.globalAlpha = 1
  // small diamonds at decade marks
  for (let i = 0; i < years; i += 10) {
    const a = -Math.PI / 2 - (i / years) * Math.PI * 2
    const rr = ri + (R - ri) * 0.12
    ctx.save()
    ctx.translate(Math.cos(a) * rr, Math.sin(a) * rr)
    ctx.rotate(Math.PI / 4)
    const s = size / 220
    ctx.fillRect(-s, -s, 2 * s, 2 * s)
    ctx.restore()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 8
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}

export function disposeTextures() {
  cache.forEach((t) => t.dispose())
  cache.clear()
}
