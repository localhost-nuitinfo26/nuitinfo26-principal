import * as THREE from 'three'
import { FONT, rand } from '../kit/textures'

/**
 * An original, simulated early-web page for the 2006 workstation's monitor: a
 * generic browser frame of our own design (not any real operating system or
 * browser), a personal homepage loading slowly over a dial-up connection, a
 * visitor counter and an "under construction" banner. Redrawn a few times a
 * second; one cycle lasts about 16 seconds.
 */
export class EarlyWebScreen {
  readonly texture: THREE.CanvasTexture
  private ctx: CanvasRenderingContext2D
  private last = -1
  private readonly W = 512
  private readonly H = 384

  constructor() {
    const c = document.createElement('canvas')
    c.width = this.W
    c.height = this.H
    this.ctx = c.getContext('2d')!
    this.texture = new THREE.CanvasTexture(c)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.draw(0)
  }

  /** Call every frame; redraws at ~6 fps. */
  update(t: number) {
    const step = Math.floor(t * 6)
    if (step === this.last) return
    this.last = step
    this.draw(t)
    this.texture.needsUpdate = true
  }

  private draw(t: number) {
    const { ctx, W, H } = this
    const cyc = t % 16
    // progress of the page load (slow, uneven, like a 56k modem)
    const load = Math.min(1, cyc < 1 ? 0 : (cyc - 1) / 9 + 0.04 * Math.sin(cyc * 3))
    // screen phosphor background
    ctx.fillStyle = '#2f5f87'
    ctx.fillRect(0, 0, W, H)
    // window frame (original design)
    const x0 = 14
    const y0 = 12
    const w = W - 28
    const h = H - 34
    ctx.fillStyle = '#c9c6bd'
    ctx.fillRect(x0, y0, w, h)
    ctx.fillStyle = '#3a4f73'
    ctx.fillRect(x0 + 3, y0 + 3, w - 6, 20)
    ctx.fillStyle = '#ffffff'
    ctx.font = `bold 13px ${FONT.sans}`
    ctx.textBaseline = 'middle'
    ctx.fillText('WebNavigator — My Homepage', x0 + 10, y0 + 13)
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#c9c6bd'
      ctx.fillRect(x0 + w - 22 - i * 19, y0 + 6, 15, 14)
    }
    // toolbar + address bar
    ctx.fillStyle = '#b4b1a8'
    ctx.fillRect(x0 + 3, y0 + 25, w - 6, 24)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x0 + 74, y0 + 29, w - 84, 16)
    ctx.fillStyle = '#222'
    ctx.font = `12px ${FONT.mono}`
    ctx.fillText('http://www.my-first-homepage.example/', x0 + 80, y0 + 37)
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#8f8c84'
      ctx.beginPath()
      ctx.arc(x0 + 16 + i * 20, y0 + 37, 7, 0, Math.PI * 2)
      ctx.fill()
    }
    // page area
    const px = x0 + 6
    const py = y0 + 54
    const pw = w - 12
    const ph = h - 80
    ctx.save()
    ctx.beginPath()
    ctx.rect(px, py, pw, ph)
    ctx.clip()
    // tiled background
    ctx.fillStyle = '#fbf6e4'
    ctx.fillRect(px, py, pw, ph)
    ctx.fillStyle = 'rgba(200,180,120,0.18)'
    for (let yy = py; yy < py + ph; yy += 16) for (let xx = px + ((yy / 16) % 2) * 8; xx < px + pw; xx += 16) ctx.fillRect(xx, yy, 4, 4)
    const reveal = py + ph * load
    // heading
    if (load > 0.05) {
      ctx.fillStyle = '#1a3c9c'
      ctx.font = `bold 26px ${FONT.serif}`
      ctx.textAlign = 'center'
      ctx.fillText('Welcome to my homepage!', px + pw / 2, py + 26)
      ctx.textAlign = 'left'
    }
    // scrolling "last updated" line
    if (load > 0.12) {
      ctx.fillStyle = '#9c1a1a'
      ctx.font = `13px ${FONT.mono}`
      const s = '*** Last updated: March 2006 *** Sign my guestbook! *** Best viewed at 800 x 600 ***'
      const off = (t * 40) % (pw + 600)
      ctx.fillText(s, px + pw - off, py + 52)
    }
    // photo loading line by line
    if (load > 0.2) {
      const ix = px + 14
      const iy = py + 66
      const iw = 150
      const ih = 112
      const rows = Math.floor(ih * Math.min(1, (load - 0.2) / 0.45))
      const r = rand(5)
      for (let yy = 0; yy < rows; yy += 4) {
        for (let xx = 0; xx < iw; xx += 6) {
          const sky = yy < ih * 0.55
          const v = r()
          ctx.fillStyle = sky ? `rgb(${120 + v * 30},${170 + v * 30},${220})` : `rgb(${190 + v * 30},${150 + v * 30},${90 + v * 20})`
          ctx.fillRect(ix + xx, iy + yy, 6, 4)
        }
      }
      ctx.strokeStyle = '#333'
      ctx.strokeRect(ix - 1, iy - 1, iw + 2, ih + 2)
      ctx.fillStyle = '#333'
      ctx.font = `11px ${FONT.sans}`
      if (rows >= ih - 4) ctx.fillText('My town at sunset (photo: 340 KB)', ix, iy + ih + 14)
    }
    // text and links
    if (load > 0.35) {
      ctx.fillStyle = '#222'
      ctx.font = `13px ${FONT.serif}`
      const lines = ['Hello! This is my very first website.', 'I made it at the internet café after school.', 'Here you will find:']
      lines.forEach((l, i) => ctx.fillText(l, px + 180, py + 78 + i * 18))
      ctx.fillStyle = '#1a3c9c'
      ;['» My favourite music', '» Photos of my family', '» Homework links', '» Guestbook'].forEach((l, i) => {
        ctx.fillText(l, px + 190, py + 138 + i * 18)
        ctx.fillRect(px + 190, py + 144 + i * 18, ctx.measureText(l).width, 1)
      })
    }
    // under construction banner
    if (load > 0.7) {
      const by = py + 210
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = i % 2 ? '#1b1b1b' : '#f2c218'
        ctx.beginPath()
        ctx.moveTo(px + 14 + i * 18, by)
        ctx.lineTo(px + 24 + i * 18, by)
        ctx.lineTo(px + 14 + i * 18, by + 18)
        ctx.lineTo(px + 4 + i * 18, by + 18)
        ctx.fill()
      }
      ctx.fillStyle = '#1b1b1b'
      ctx.font = `bold 14px ${FONT.sans}`
      ctx.textAlign = 'center'
      ctx.fillText('THIS PAGE IS UNDER CONSTRUCTION', px + pw / 2, by + 34)
      ctx.textAlign = 'left'
    }
    // visitor counter
    if (load > 0.85) {
      const digits = String(4213 + Math.floor(t / 16)).padStart(6, '0')
      ctx.fillStyle = '#111'
      ctx.fillRect(px + pw / 2 - 66, py + 252, 132, 22)
      ctx.fillStyle = '#7dff6a'
      ctx.font = `bold 16px ${FONT.mono}`
      ctx.textAlign = 'center'
      ctx.fillText(`Visitors: ${digits}`, px + pw / 2, py + 264)
      ctx.textAlign = 'left'
    }
    // the part of the page not yet received
    ctx.fillStyle = '#fbf6e4'
    ctx.fillRect(px, reveal, pw, py + ph - reveal)
    ctx.restore()
    // status bar
    ctx.fillStyle = '#b4b1a8'
    ctx.fillRect(x0 + 3, y0 + h - 22, w - 6, 19)
    ctx.fillStyle = '#222'
    ctx.font = `11px ${FONT.sans}`
    const kb = Math.floor(load * 412)
    ctx.fillText(load < 1 ? `Connecting at 56 kbps… ${kb} KB of 412 KB` : 'Done', x0 + 10, y0 + h - 12)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x0 + w - 150, y0 + h - 18, 140, 11)
    ctx.fillStyle = '#3a6fb0'
    for (let i = 0; i < Math.floor(load * 14); i++) ctx.fillRect(x0 + w - 148 + i * 10, y0 + h - 16, 8, 7)
    // CRT scanlines and curvature shading
    ctx.fillStyle = 'rgba(0,0,0,0.08)'
    for (let yy = 0; yy < H; yy += 3) ctx.fillRect(0, yy, W, 1)
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8)
    g.addColorStop(0, 'rgba(255,255,255,0.04)')
    g.addColorStop(1, 'rgba(0,0,0,0.35)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }

  dispose() {
    this.texture.dispose()
  }
}
