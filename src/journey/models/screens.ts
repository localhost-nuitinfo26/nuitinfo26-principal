import { FONT, canvasTex, rand, rr } from '../kit/textures'

/**
 * Original screen and surface artwork for the models (no real brands, logos or
 * operating-system interfaces).
 */
export type UiKind =
  | 'phone2006'
  | 'keypad'
  | 'smart2016'
  | 'smart2026'
  | 'servers'
  | 'social'
  | 'cells'
  | 'braille'
  | 'captions'
  | 'assistant'
  | 'lesson'
  | 'health'
  | 'pages'
  | 'scan'
  | 'battery'
  | 'keyboard'

export function uiTex(kind: UiKind) {
  switch (kind) {
    case 'phone2006':
      return canvasTex(160, 128, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, '#3a6fb0')
        g.addColorStop(1, '#173a6a')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#fff'
        for (let i = 0; i < 4; i++) c.fillRect(8 + i * 6, 16 - i * 3, 4, 4 + i * 3)
        c.strokeStyle = '#fff'
        c.strokeRect(w - 30, 8, 20, 10)
        c.fillRect(w - 28, 10, 12, 6)
        c.font = `bold 34px ${FONT.sans}`
        c.textAlign = 'center'
        c.fillText('12:06', w / 2, 66)
        c.font = `14px ${FONT.sans}`
        c.fillText('Thu 7 Sep', w / 2, 86)
        c.textAlign = 'left'
        c.fillText('Menu', 8, h - 10)
        c.textAlign = 'right'
        c.fillText('Names', w - 8, h - 10)
      })
    case 'keypad':
      return canvasTex(256, 352, (c, w, h) => {
        const keys = [
          ['1', 'o_o'],
          ['2', 'ABC'],
          ['3', 'DEF'],
          ['4', 'GHI'],
          ['5', 'JKL'],
          ['6', 'MNO'],
          ['7', 'PQRS'],
          ['8', 'TUV'],
          ['9', 'WXYZ'],
          ['*', '+'],
          ['0', '␣'],
          ['#', '⇧'],
        ]
        keys.forEach(([d, l], i) => {
          const x = (i % 3) * (w / 3) + w / 6
          const y = Math.floor(i / 3) * (h / 4) + h / 8
          c.fillStyle = '#eef2f4'
          c.textAlign = 'center'
          c.font = `bold 46px ${FONT.sans}`
          c.fillText(d, x, y + 6)
          c.font = `bold 20px ${FONT.sans}`
          c.fillStyle = '#9fd2ff'
          c.fillText(l, x, y + 34)
        })
      })
    case 'smart2016':
      return canvasTex(256, 512, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h)
        g.addColorStop(0, '#1d3b66')
        g.addColorStop(1, '#5a2e6e')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        c.fillStyle = 'rgba(255,255,255,0.85)'
        c.font = `16px ${FONT.sans}`
        c.fillText('9:41', 14, 22)
        c.fillRect(w - 40, 12, 24, 10)
        const cols = ['#4fc3f7', '#81c784', '#ffb74d', '#e57373', '#ba68c8', '#4db6ac', '#fff176', '#90a4ae', '#f06292', '#7986cb', '#a1887f', '#aed581']
        const r = rand(5)
        for (let i = 0; i < 20; i++) {
          const x = 18 + (i % 4) * 58
          const y = 50 + Math.floor(i / 4) * 74
          c.fillStyle = cols[Math.floor(r() * cols.length)]
          rr(c, x, y, 46, 46, 11)
          c.fill()
          c.fillStyle = 'rgba(255,255,255,0.9)'
          c.beginPath()
          c.arc(x + 23, y + 23, 9, 0, Math.PI * 2)
          c.fill()
        }
        c.fillStyle = 'rgba(255,255,255,0.18)'
        rr(c, 10, h - 84, w - 20, 70, 18)
        c.fill()
      })
    case 'smart2026':
      return canvasTex(256, 560, (c, w, h) => {
        c.fillStyle = '#0b1220'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#e8f3ff'
        c.font = `300 68px ${FONT.sans}`
        c.fillText('10:26', 22, 112)
        const card = (y: number, hh: number, col: string, title: string, body: string) => {
          c.fillStyle = col
          rr(c, 16, y, w - 32, hh, 18)
          c.fill()
          c.fillStyle = '#fff'
          c.font = `bold 17px ${FONT.sans}`
          c.fillText(title, 30, y + 30)
          c.font = `15px ${FONT.sans}`
          c.fillText(body, 30, y + 56)
        }
        card(150, 84, '#1f3a5c', 'Translate', 'Hello → Bonjour → مرحبا')
        card(250, 84, '#24463a', 'Live captions', '“…so the river rises…”')
        card(350, 84, '#3a2f55', 'Accessibility', 'Screen reader · Zoom')
        c.fillStyle = 'rgba(255,255,255,0.25)'
        rr(c, w / 2 - 50, h - 22, 100, 6, 3)
        c.fill()
      })
    case 'servers':
      return canvasTex(256, 512, (c, w, h) => {
        c.fillStyle = '#15181d'
        c.fillRect(0, 0, w, h)
        const r = rand(9)
        for (let u = 0; u < 22; u++) {
          const y = 8 + u * 22.5
          c.fillStyle = '#23272e'
          c.fillRect(8, y, w - 16, 19)
          c.fillStyle = '#0e1013'
          for (let v = 0; v < 18; v++) c.fillRect(70 + v * 9, y + 4, 5, 11)
          for (let l = 0; l < 3; l++) {
            c.fillStyle = r() < 0.6 ? '#3dff8a' : r() < 0.5 ? '#4fb6ff' : '#203024'
            c.fillRect(16 + l * 12, y + 7, 6, 5)
          }
        }
      })
    case 'social':
      return canvasTex(512, 768, (c, w, h) => {
        c.fillStyle = '#f4f6f8'
        c.fillRect(0, 0, w, h)
        const r = rand(21)
        c.strokeStyle = 'rgba(70,110,160,0.35)'
        c.lineWidth = 2
        const nodes: [number, number][] = []
        for (let i = 0; i < 14; i++) nodes.push([40 + r() * (w - 80), 40 + r() * (h - 80)])
        nodes.forEach(([x, y], i) => {
          const [x2, y2] = nodes[(i * 5 + 3) % nodes.length]
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x2, y2)
          c.stroke()
        })
        nodes.forEach(([x, y], i) => {
          c.fillStyle = ['#5c8fd6', '#e0816b', '#66b38a', '#c59bd6'][i % 4]
          c.beginPath()
          c.arc(x, y, 16, 0, Math.PI * 2)
          c.fill()
          c.fillStyle = '#fff'
          c.beginPath()
          c.arc(x, y - 4, 6, 0, Math.PI * 2)
          c.fill()
          c.fillRect(x - 8, y + 4, 16, 6)
          if (i % 3 === 0) {
            // speech bubble
            c.fillStyle = '#ffffff'
            c.strokeStyle = '#9fb3c8'
            rr(c, x + 22, y - 34, 96, 40, 12)
            c.fill()
            c.stroke()
            c.fillStyle = '#9fb3c8'
            c.fillRect(x + 32, y - 22, 70, 5)
            c.fillRect(x + 32, y - 12, 48, 5)
          }
          if (i % 5 === 2) {
            // warning triangle (misinformation)
            c.fillStyle = '#f2b134'
            c.beginPath()
            c.moveTo(x + 30, y + 30)
            c.lineTo(x + 50, y + 64)
            c.lineTo(x + 10, y + 64)
            c.closePath()
            c.fill()
            c.fillStyle = '#3a2a00'
            c.fillRect(x + 28, y + 40, 4, 13)
            c.fillRect(x + 28, y + 56, 4, 4)
          }
          if (i % 4 === 1) {
            c.fillStyle = '#e65a6f'
            c.font = `28px ${FONT.sans}`
            c.fillText('♥', x - 40, y + 40)
          }
        })
      })
    case 'cells':
      return canvasTex(256, 384, (c, w, h) => {
        c.fillStyle = '#c9d2dc'
        c.fillRect(0, 0, w, h)
        const cols = 6
        const rows = 10
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < cols; x++) {
            const g = c.createLinearGradient(0, y * (h / rows), 0, (y + 1) * (h / rows))
            g.addColorStop(0, '#1e3a7a')
            g.addColorStop(1, '#142a5c')
            c.fillStyle = g
            c.fillRect(x * (w / cols) + 2, y * (h / rows) + 2, w / cols - 4, h / rows - 4)
            c.fillStyle = 'rgba(200,210,230,0.5)'
            c.fillRect(x * (w / cols) + w / cols / 3, y * (h / rows) + 2, 1.5, h / rows - 4)
            c.fillRect(x * (w / cols) + (2 * w) / cols / 3, y * (h / rows) + 2, 1.5, h / rows - 4)
          }
      })
    case 'braille':
      return canvasTex(512, 64, (c, w, h) => {
        c.fillStyle = '#2b2f36'
        c.fillRect(0, 0, w, h)
        const r = rand(4)
        for (let cell = 0; cell < 40; cell++)
          for (let d = 0; d < 6; d++)
            if (r() < 0.45) {
              c.fillStyle = '#e8ecf0'
              c.beginPath()
              c.arc(10 + cell * 12.4 + (d % 2) * 5, 18 + Math.floor(d / 2) * 10, 2.2, 0, Math.PI * 2)
              c.fill()
            }
      })
    case 'captions':
      return canvasTex(512, 320, (c, w, h) => {
        c.fillStyle = '#f7f7f2'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#111'
        c.font = `bold 40px ${FONT.sans}`
        c.fillText('Accessible design', 30, 80)
        c.fillText('benefits everyone.', 30, 130)
        c.fillStyle = 'rgba(0,0,0,0.82)'
        c.fillRect(0, h - 70, w, 70)
        c.fillStyle = '#ffe16a'
        c.font = `28px ${FONT.sans}`
        c.fillText('[captions] …and every voice is heard.', 24, h - 26)
      })
    case 'assistant':
      return canvasTex(512, 320, (c, w, h) => {
        c.fillStyle = '#10161f'
        c.fillRect(0, 0, w, h)
        const bub = (x: number, y: number, bw: number, col: string, lines: number) => {
          c.fillStyle = col
          rr(c, x, y, bw, 22 + lines * 18, 12)
          c.fill()
          c.fillStyle = 'rgba(255,255,255,0.65)'
          for (let i = 0; i < lines; i++) c.fillRect(x + 14, y + 14 + i * 18, bw - 28 - (i % 2) * 40, 6)
        }
        bub(w - 250, 26, 220, '#2c5fa8', 2)
        bub(24, 92, 330, '#26313f', 4)
        c.fillStyle = '#ffd36a'
        c.font = `18px ${FONT.sans}`
        c.fillText('⚠ AI can make mistakes — check the sources', 24, h - 30)
      })
    case 'lesson':
      return canvasTex(512, 360, (c, w, h) => {
        c.fillStyle = '#fbfaf5'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d9eef8'
        rr(c, w - 170, 20, 150, 150, 14)
        c.fill()
        c.fillStyle = '#2a6f97'
        c.beginPath()
        c.arc(w - 95, 70, 20, 0, Math.PI * 2)
        c.fill()
        c.fillRect(w - 120, 92, 50, 60)
        c.fillStyle = '#123'
        c.font = `bold 34px ${FONT.sans}`
        c.fillText('The water cycle', 24, 60)
        c.font = `24px ${FONT.sans}`
        ;['Evaporation', 'Condensation', 'Rain'].forEach((t, i) => c.fillText(`• ${t}`, 30, 110 + i * 36))
        ;['EN', 'FR', 'عربي', 'ⵜⵉⴼⵉⵏⴰⵖ'].forEach((t, i) => {
          c.fillStyle = '#2a6f97'
          rr(c, 24 + i * 110, h - 70, 96, 44, 10)
          c.fill()
          c.fillStyle = '#fff'
          c.font = `20px ${FONT.sans}`
          c.fillText(t, 38 + i * 110, h - 41)
        })
      })
    case 'health':
      return canvasTex(256, 320, (c, w, h) => {
        c.fillStyle = '#eef7f6'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#2bb39a'
        c.lineWidth = 4
        c.beginPath()
        for (let x = 0; x <= w; x += 4) c.lineTo(x, 70 + Math.sin(x * 0.09) * (x % 64 < 8 ? 34 : 6))
        c.stroke()
        c.fillStyle = '#2bb39a'
        c.font = `bold 26px ${FONT.sans}`
        c.fillText('♥ 72', 20, 150)
        c.fillStyle = '#356'
        c.font = `20px ${FONT.sans}`
        c.fillText('Check-up: all clear', 20, 200)
        c.fillText('Data: shared with you', 20, 236)
      })
    case 'pages':
      return canvasTex(256, 320, (c, w, h) => {
        c.fillStyle = 'rgba(255,255,255,0)'
        c.clearRect(0, 0, w, h)
        c.fillStyle = 'rgba(190,240,255,0.9)'
        c.font = `bold 22px ${FONT.sans}`
        c.fillText('KNOWLEDGE', 20, 40)
        const r = rand(17)
        for (let i = 0; i < 12; i++) c.fillRect(20, 64 + i * 18, 120 + r() * 100, 5)
        c.font = `30px ${FONT.sans}`
        c.fillText('∑  ⚛  ✋  ⠿  ✎', 18, h - 30)
      })
    case 'scan':
      return canvasTex(256, 256, (c, w, h) => {
        c.fillStyle = '#05080c'
        c.fillRect(0, 0, w, h)
        const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 120)
        g.addColorStop(0, '#9aa4ad')
        g.addColorStop(1, '#0a0d10')
        c.fillStyle = g
        c.beginPath()
        c.ellipse(w / 2, h / 2 + 10, 92, 110, 0, 0, Math.PI * 2)
        c.fill()
        c.strokeStyle = 'rgba(230,236,240,0.55)'
        c.lineWidth = 5
        for (let i = 0; i < 7; i++) {
          c.beginPath()
          c.ellipse(w / 2, 70 + i * 22, 80 - Math.abs(i - 3) * 6, 10, 0, Math.PI, 0)
          c.stroke()
        }
        c.strokeStyle = '#ffcf4a'
        c.lineWidth = 3
        c.strokeRect(w / 2 + 18, 84, 46, 40)
        c.fillStyle = '#ffcf4a'
        c.font = `13px ${FONT.sans}`
        c.fillText('CAD 0.82', w / 2 + 16, 140)
      })
    case 'battery':
      return canvasTex(256, 128, (c, w, h) => {
        c.fillStyle = '#0d1a14'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#5dff9a'
        c.font = `bold 34px ${FONT.mono}`
        c.fillText('86%', 20, 52)
        for (let i = 0; i < 8; i++) {
          c.fillStyle = i < 7 ? '#5dff9a' : '#1d3b2a'
          c.fillRect(20 + i * 27, 74, 22, 32)
        }
      })
    case 'keyboard':
      return canvasTex(512, 160, (c, w, h) => {
        c.fillStyle = '#d8d1bf'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#efe9da'
        for (let row = 0; row < 5; row++)
          for (let k = 0; k < 15; k++) {
            const kw = (w - 20) / 15 - 4
            c.fillRect(12 + k * (kw + 4), 10 + row * 29, row === 4 && k > 3 && k < 11 ? kw : kw, 24)
          }
        c.fillStyle = '#8c8574'
        c.font = `11px ${FONT.sans}`
        'QWERTYUIOP'.split('').forEach((ch, i) => c.fillText(ch, 40 + i * 32.5, 74))
      })
  }
}
