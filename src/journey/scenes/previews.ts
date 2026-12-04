import type { EraId } from '../content/types'
import { canvasTex, rand, rr } from '../kit/textures'

/**
 * Painted previews of each era, shown inside the corridor's year markers: a
 * glimpse of the room behind the marker (original artwork, drawn on a canvas).
 */
export function previewTex(era: EraId) {
  const r = rand(era.charCodeAt(3) * 97 + 11)
  return canvasTex(384, 576, (ctx, w, h) => {
    const sky = (stops: [number, string][]) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      stops.forEach(([o, c]) => g.addColorStop(o, c))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }
    if (era === '2006') {
      sky([
        [0, '#5a4630'],
        [0.55, '#8a6c48'],
        [1, '#3a2c1e'],
      ])
      // window with blinds, warm light
      ctx.fillStyle = '#ffd99a'
      ctx.fillRect(30, 70, 130, 170)
      ctx.fillStyle = 'rgba(120,90,55,0.85)'
      for (let y = 74; y < 240; y += 11) ctx.fillRect(30, y, 130, 5)
      // desks with CRT monitors
      for (let i = 0; i < 3; i++) {
        const x = 40 + i * 110
        const y = 330 + (i % 2) * 20
        ctx.fillStyle = '#6e4f31'
        ctx.fillRect(x - 25, y + 70, 120, 14)
        ctx.fillStyle = '#d9d0bc'
        rr(ctx, x, y, 72, 64, 6)
        ctx.fill()
        ctx.fillStyle = i === 1 ? '#7fb2d6' : '#4e6f86'
        ctx.fillRect(x + 8, y + 8, 56, 42)
        ctx.fillStyle = '#d9d0bc'
        ctx.fillRect(x + 26, y + 64, 20, 8)
      }
      // fluorescent tubes
      ctx.fillStyle = '#fff7df'
      for (let i = 0; i < 3; i++) ctx.fillRect(40 + i * 110, 26, 80, 7)
    } else if (era === '2016') {
      sky([
        [0, '#bcd7f0'],
        [0.6, '#e8f1f8'],
        [1, '#9aa7b4'],
      ])
      // skyline through glass
      for (let i = 0; i < 12; i++) {
        const bw = 26 + r() * 30
        const bh = 140 + r() * 220
        const x = i * 34 - 10
        ctx.fillStyle = `rgba(${120 + r() * 40},${140 + r() * 40},${165 + r() * 30},0.9)`
        ctx.fillRect(x, 400 - bh, bw, bh)
        ctx.fillStyle = 'rgba(255,255,255,0.35)'
        for (let y = 400 - bh + 6; y < 396; y += 12) ctx.fillRect(x + 4, y, bw - 8, 3)
      }
      // glass mullions
      ctx.fillStyle = 'rgba(70,80,92,0.8)'
      for (let x = 0; x < w; x += 96) ctx.fillRect(x, 0, 5, h)
      ctx.fillRect(0, 400, w, 6)
      // network arcs
      ctx.strokeStyle = 'rgba(40,120,220,0.8)'
      ctx.lineWidth = 2
      for (let i = 0; i < 5; i++) {
        ctx.beginPath()
        ctx.moveTo(40 + r() * 100, 480)
        ctx.quadraticCurveTo(w / 2, 300 + r() * 80, 240 + r() * 120, 470)
        ctx.stroke()
      }
      ctx.fillStyle = '#d7dde3'
      ctx.fillRect(0, 500, w, 76)
    } else if (era === '2026') {
      sky([
        [0, '#0a1118'],
        [1, '#121c26'],
      ])
      // neural network
      const nodes: [number, number][] = []
      for (let l = 0; l < 4; l++) for (let i = 0; i < 5; i++) nodes.push([70 + l * 80, 150 + i * 60 + (l % 2) * 20])
      ctx.strokeStyle = 'rgba(80,220,255,0.35)'
      ctx.lineWidth = 1.2
      nodes.forEach(([x, y], i) =>
        nodes.forEach(([x2, y2], j) => {
          if (Math.floor(j / 5) === Math.floor(i / 5) + 1) {
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.lineTo(x2, y2)
            ctx.stroke()
          }
        }),
      )
      nodes.forEach(([x, y]) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 12)
        g.addColorStop(0, '#d8fbff')
        g.addColorStop(1, 'rgba(60,200,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(x - 12, y - 12, 24, 24)
      })
      // lab floor and light lines
      ctx.fillStyle = '#e8edf1'
      ctx.fillRect(0, 470, w, 106)
      ctx.fillStyle = '#5fe3ff'
      ctx.fillRect(0, 466, w, 4)
      ctx.fillRect(30, 30, 4, 420)
      ctx.fillRect(w - 34, 30, 4, 420)
    } else if (era === '2036') {
      sky([
        [0, '#cfe9f2'],
        [0.7, '#f3f6ea'],
        [1, '#9cbf8a'],
      ])
      // green terraces
      for (let i = 0; i < 5; i++) {
        const x = 20 + i * 72
        const bh = 160 + r() * 160
        ctx.fillStyle = '#f2efe6'
        ctx.fillRect(x, 440 - bh, 58, bh)
        for (let y = 440 - bh; y < 440; y += 30) {
          ctx.fillStyle = `rgba(${70 + r() * 30},${140 + r() * 40},${70 + r() * 20},0.95)`
          ctx.beginPath()
          ctx.ellipse(x + 29, y + 4, 34, 9, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      // tram
      ctx.fillStyle = '#e04f3b'
      rr(ctx, 60, 450, 200, 40, 12)
      ctx.fill()
      ctx.fillStyle = '#cfe7ff'
      for (let i = 0; i < 5; i++) ctx.fillRect(74 + i * 36, 458, 26, 16)
      ctx.fillStyle = '#7fa66b'
      ctx.fillRect(0, 500, w, 76)
    } else {
      sky([
        [0, '#ffe6b0'],
        [0.5, '#ffd27a'],
        [1, '#e8b56a'],
      ])
      // sun
      const g = ctx.createRadialGradient(270, 130, 0, 270, 130, 120)
      g.addColorStop(0, 'rgba(255,255,240,1)')
      g.addColorStop(1, 'rgba(255,240,200,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, 300)
      // tree silhouette with light branches
      ctx.strokeStyle = '#6a4a22'
      ctx.lineCap = 'round'
      const branch = (x: number, y: number, a: number, len: number, wd: number, depth: number) => {
        const x2 = x + Math.sin(a) * len
        const y2 = y - Math.cos(a) * len
        ctx.lineWidth = wd
        ctx.strokeStyle = depth < 2 ? 'rgba(120,230,255,0.9)' : '#7a5526'
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x2, y2)
        ctx.stroke()
        if (depth > 0) {
          branch(x2, y2, a - 0.45, len * 0.72, wd * 0.68, depth - 1)
          branch(x2, y2, a + 0.42, len * 0.72, wd * 0.68, depth - 1)
        }
      }
      branch(w / 2, 520, 0, 120, 18, 6)
      ctx.fillStyle = '#d9b46a'
      ctx.fillRect(0, 520, w, 56)
    }
    // vignette
    const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.7)
    v.addColorStop(0, 'rgba(0,0,0,0)')
    v.addColorStop(1, 'rgba(0,0,0,0.55)')
    ctx.fillStyle = v
    ctx.fillRect(0, 0, w, h)
  })
}

/** Glyph atlas for the corridor's holographic fragments (4 × 2 cells). */
export function glyphAtlas() {
  return canvasTex(512, 256, (ctx) => {
    ctx.strokeStyle = '#fff'
    ctx.fillStyle = '#fff'
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    const cell = (i: number, draw: () => void) => {
      ctx.save()
      ctx.translate((i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 64)
      draw()
      ctx.restore()
    }
    // 0 keypad phone
    cell(0, () => {
      rr(ctx, -22, -40, 44, 80, 8)
      ctx.stroke()
      ctx.strokeRect(-14, -30, 28, 20)
      for (let k = 0; k < 9; k++) ctx.fillRect(-14 + (k % 3) * 11, 0 + Math.floor(k / 3) * 10, 6, 5)
    })
    // 1 globe
    cell(1, () => {
      ctx.beginPath()
      ctx.arc(0, 0, 38, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(0, 0, 16, 38, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-38, 0)
      ctx.lineTo(38, 0)
      ctx.stroke()
    })
    // 2 disc
    cell(2, () => {
      ctx.beginPath()
      ctx.arc(0, 0, 38, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, 0, 9, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, 0, 24, -0.6, 0.6)
      ctx.stroke()
    })
    // 3 neural network
    cell(3, () => {
      const pts = [
        [-30, -26],
        [-30, 0],
        [-30, 26],
        [0, -14],
        [0, 14],
        [30, 0],
      ]
      ctx.lineWidth = 2.5
      ;[
        [0, 3],
        [0, 4],
        [1, 3],
        [1, 4],
        [2, 3],
        [2, 4],
        [3, 5],
        [4, 5],
      ].forEach(([a, b]) => {
        ctx.beginPath()
        ctx.moveTo(pts[a][0], pts[a][1])
        ctx.lineTo(pts[b][0], pts[b][1])
        ctx.stroke()
      })
      pts.forEach(([x, y]) => {
        ctx.beginPath()
        ctx.arc(x, y, 7, 0, Math.PI * 2)
        ctx.fill()
      })
    })
    // 4 leaf
    cell(4, () => {
      ctx.beginPath()
      ctx.moveTo(-30, 30)
      ctx.quadraticCurveTo(-30, -30, 32, -32)
      ctx.quadraticCurveTo(30, 30, -30, 30)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-30, 30)
      ctx.lineTo(18, -18)
      ctx.stroke()
    })
    // 5 water drop
    cell(5, () => {
      ctx.beginPath()
      ctx.moveTo(0, -40)
      ctx.bezierCurveTo(30, -4, 30, 34, 0, 36)
      ctx.bezierCurveTo(-30, 34, -30, -4, 0, -40)
      ctx.stroke()
    })
    // 6 open book
    cell(6, () => {
      ctx.beginPath()
      ctx.moveTo(0, -20)
      ctx.quadraticCurveTo(-20, -30, -40, -24)
      ctx.lineTo(-40, 26)
      ctx.quadraticCurveTo(-20, 20, 0, 30)
      ctx.quadraticCurveTo(20, 20, 40, 26)
      ctx.lineTo(40, -24)
      ctx.quadraticCurveTo(20, -30, 0, -20)
      ctx.lineTo(0, 30)
      ctx.stroke()
    })
    // 7 helix
    cell(7, () => {
      ctx.lineWidth = 4
      for (const s of [1, -1]) {
        ctx.beginPath()
        for (let y = -40; y <= 40; y += 2) {
          const x = Math.sin(y / 9) * 18 * s
          if (y === -40) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      for (let y = -36; y <= 36; y += 12) {
        ctx.beginPath()
        ctx.moveTo(Math.sin(y / 9) * 18, y)
        ctx.lineTo(-Math.sin(y / 9) * 18, y)
        ctx.stroke()
      }
    })
  })
}
