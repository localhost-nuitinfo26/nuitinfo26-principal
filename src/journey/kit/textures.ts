import * as THREE from 'three'

/** Seeded random (stable textures from visit to visit). */
export function rand(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** A canvas texture drawn once. */
export function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, opts: { srgb?: boolean; repeat?: [number, number] } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  draw(ctx, w, h)
  const t = new THREE.CanvasTexture(c)
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(opts.repeat[0], opts.repeat[1])
  }
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

export const FONT = {
  sans: 'Manrope, "IBM Plex Sans Arabic", system-ui, sans-serif',
  serif: '"Cormorant Garamond", Georgia, serif',
  display: 'Cinzel, serif',
  mono: '"Courier New", monospace',
}

/** Simple flat label (signage, plaques). */
export function labelTex(lines: string[], o: { w?: number; h?: number; bg?: string; fg?: string; font?: string; size?: number; align?: CanvasTextAlign; weight?: string } = {}) {
  const w = o.w ?? 512
  const h = o.h ?? 128
  return canvasTex(w, h, (ctx) => {
    if (o.bg) {
      ctx.fillStyle = o.bg
      ctx.fillRect(0, 0, w, h)
    }
    const size = o.size ?? Math.floor(h / (lines.length + 0.8))
    ctx.font = `${o.weight ?? '600'} ${size}px ${o.font ?? FONT.sans}`
    ctx.fillStyle = o.fg ?? '#fff'
    ctx.textAlign = o.align ?? 'center'
    ctx.textBaseline = 'middle'
    const x = o.align === 'left' ? size * 0.5 : w / 2
    lines.forEach((l, i) => ctx.fillText(l, x, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15))
  })
}

/** Rounded rectangle path. */
export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Tiled floor / wall patterns. */
export function tileTex(kind: 'lino' | 'concrete' | 'ceiling' | 'stone' | 'deck' | 'grass' | 'plaster', seed = 1) {
  const r = rand(seed)
  const S = 512
  return canvasTex(
    S,
    S,
    (ctx) => {
      if (kind === 'lino') {
        // vinyl tiles: alternating beige / grey squares with speckles
        const n = 4
        for (let y = 0; y < n; y++)
          for (let x = 0; x < n; x++) {
            ctx.fillStyle = (x + y) % 2 ? '#bdb3a0' : '#cfc6b3'
            ctx.fillRect((x * S) / n, (y * S) / n, S / n, S / n)
          }
        for (let i = 0; i < 2600; i++) {
          ctx.fillStyle = r() < 0.5 ? 'rgba(90,80,60,0.25)' : 'rgba(255,255,255,0.18)'
          ctx.fillRect(r() * S, r() * S, 2, 2)
        }
        ctx.strokeStyle = 'rgba(70,60,45,0.35)'
        ctx.lineWidth = 2
        for (let i = 0; i <= n; i++) {
          ctx.beginPath()
          ctx.moveTo((i * S) / n, 0)
          ctx.lineTo((i * S) / n, S)
          ctx.moveTo(0, (i * S) / n)
          ctx.lineTo(S, (i * S) / n)
          ctx.stroke()
        }
      } else if (kind === 'ceiling') {
        ctx.fillStyle = '#e9e5dc'
        ctx.fillRect(0, 0, S, S)
        for (let i = 0; i < 5000; i++) {
          ctx.fillStyle = `rgba(120,110,95,${0.08 + r() * 0.18})`
          ctx.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2)
        }
        ctx.strokeStyle = '#a49c8c'
        ctx.lineWidth = 6
        ctx.strokeRect(0, 0, S, S)
      } else if (kind === 'concrete' || kind === 'stone') {
        ctx.fillStyle = kind === 'concrete' ? '#c9ccd0' : '#d8d0c0'
        ctx.fillRect(0, 0, S, S)
        for (let i = 0; i < 9000; i++) {
          const v = r()
          ctx.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.03 + r() * 0.05})` : `rgba(255,255,255,${0.03 + r() * 0.06})`
          ctx.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3)
        }
        ctx.strokeStyle = kind === 'concrete' ? 'rgba(60,64,70,0.35)' : 'rgba(120,105,80,0.35)'
        ctx.lineWidth = 2
        ctx.strokeRect(1, 1, S - 2, S - 2)
      } else if (kind === 'deck') {
        for (let i = 0; i < 8; i++) {
          const v = 150 + r() * 40
          ctx.fillStyle = `rgb(${v},${v * 0.82},${v * 0.6})`
          ctx.fillRect(0, (i * S) / 8, S, S / 8 - 3)
        }
      } else if (kind === 'grass') {
        ctx.fillStyle = '#5f8f4a'
        ctx.fillRect(0, 0, S, S)
        for (let i = 0; i < 14000; i++) {
          const g = 110 + r() * 80
          ctx.fillStyle = `rgba(${g * 0.55},${g},${g * 0.42},0.55)`
          ctx.fillRect(r() * S, r() * S, 1, 2 + r() * 4)
        }
      } else {
        ctx.fillStyle = '#e7dcc6'
        ctx.fillRect(0, 0, S, S)
        for (let i = 0; i < 6000; i++) {
          ctx.fillStyle = `rgba(150,130,100,${r() * 0.08})`
          ctx.fillRect(r() * S, r() * S, 2, 2)
        }
      }
    },
    { repeat: [1, 1] },
  )
}

/** Building facade windows (for skylines and the model city). */
export function windowsTex(o: { cols: number; rows: number; frame: string; lit: string; dark: string; seed?: number; green?: boolean }) {
  const r = rand(o.seed ?? 3)
  return canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = o.frame
    ctx.fillRect(0, 0, w, h)
    const cw = w / o.cols
    const ch = h / o.rows
    for (let y = 0; y < o.rows; y++)
      for (let x = 0; x < o.cols; x++) {
        ctx.fillStyle = r() < 0.45 ? o.lit : o.dark
        ctx.fillRect(x * cw + cw * 0.15, y * ch + ch * 0.18, cw * 0.7, ch * 0.62)
        if (o.green && r() < 0.35) {
          ctx.fillStyle = `rgba(${60 + r() * 40},${120 + r() * 60},${50 + r() * 30},0.95)`
          ctx.beginPath()
          ctx.ellipse(x * cw + cw * 0.5, y * ch + ch * 0.85, cw * 0.45, ch * 0.22, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }
  })
}
