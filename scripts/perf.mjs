import { chromium } from 'playwright'
const base = 'http://localhost:4173/'
const runs = [
  ['desktop auto', { width: 1440, height: 900 }, ''],
  ['desktop forced high', { width: 1440, height: 900 }, '?quality=high'],
  ['desktop forced medium', { width: 1440, height: 900 }, '?quality=medium'],
  ['tablet auto', { width: 820, height: 1180, isMobile: true, hasTouch: true }, ''],
  ['mobile auto', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }, ''],
]
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
for (const [name, vp, q] of runs) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor ?? 1 })
  const p = await ctx.newPage()
  const msgs = []
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && msgs.push(m.text().slice(0, 120)))
  p.on('pageerror', (e) => msgs.push('pageerror ' + e.message))
  const t0 = Date.now()
  await p.goto(base + q, { waitUntil: 'load' })
  await p.waitForSelector('.loading.is-leaving', { timeout: 120000 })
  const loadMs = Date.now() - t0
  await p.waitForSelector('.enter-btn.is-on', { timeout: 120000 })
  await p.waitForTimeout(3000)
  await p.evaluate(() => (window.__m2046.samples.length = 0))
  await p.waitForTimeout(10000)
  const r = await p.evaluate(() => ({ ...window.__m2046, samples: [...window.__m2046.samples] }))
  const s = r.samples
  const avg = Math.round(s.reduce((a, b) => a + b, 0) / s.length)
  console.log(`${name.padEnd(22)} load ${String(loadMs).padStart(5)}ms | fps avg ${avg} min ${Math.min(...s)} | tier ${r.tier} dpr ${r.dpr} | console: ${msgs.length ? msgs.join(' / ') : 'clean'}`)
  await ctx.close()
}
await browser.close()
