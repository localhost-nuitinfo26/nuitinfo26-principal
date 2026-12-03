// Usage: node scripts/shoot.mjs <baseUrl> <outDir> [query]
import { chromium } from 'playwright'
import fs from 'node:fs'

const base = process.argv[2] ?? 'http://127.0.0.1:4173/'
const out = process.argv[3] ?? 'shots'
const query = process.argv[4] ?? ''
fs.mkdirSync(out, { recursive: true })

const views = (process.env.VIEWS ?? 'desktop,mobile').split(',')
const sizes = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
  laptop: { width: 1280, height: 720, deviceScaleFactor: 1 },
  tablet: { width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}

const browser = await chromium.launch({
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'],
})
for (const v of views) {
  const s = sizes[v]
  const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.deviceScaleFactor, isMobile: !!s.isMobile, hasTouch: !!s.hasTouch })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`)
  })
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))
  const t0 = Date.now()
  await page.goto(base + query, { waitUntil: 'load' })
  if (process.env.EARLY) {
    for (const ms of process.env.EARLY.split(',').map(Number)) {
      await page.waitForTimeout(ms)
      await page.screenshot({ path: `${out}/${v}-t${ms}.png` })
    }
  }
  await page.waitForSelector('.enter-btn.is-on', { timeout: 120000 })
  const readyMs = Date.now() - t0
  await page.waitForTimeout(Number(process.env.SETTLE ?? 2500))
  if (process.env.HOVER) await page.hover('.enter-btn')
  if (process.env.HOVER) await page.waitForTimeout(1200)
  await page.screenshot({ path: `${out}/${v}.png` })
  const perf = await page.evaluate(() => window.__m2046 && { fps: window.__m2046.fps, tier: window.__m2046.tier, dpr: window.__m2046.dpr, samples: window.__m2046.samples.slice(-8) })
  const gl = await page.evaluate(() => {
    const c = document.createElement('canvas').getContext('webgl2')
    const e = c && c.getExtension('WEBGL_debug_renderer_info')
    return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'
  })
  if (process.env.ENTER) {
    await page.click('.enter-btn')
    await page.waitForTimeout(1800)
    await page.screenshot({ path: `${out}/${v}-entering.png` })
    await page.waitForSelector('.entered', { timeout: 20000 })
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `${out}/${v}-entered.png` })
  }
  console.log(JSON.stringify({ view: v, readyMs, perf, gl, errors }, null, 1))
  await ctx.close()
}
await browser.close()
