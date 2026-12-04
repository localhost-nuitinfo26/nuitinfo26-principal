// Walks the full Part 02 flow: exterior → portal transition → atrium arrival →
// NOUR → introduction → personalisation → exploration → Gate II → Hall of Knowledge → back.
// Usage: node scripts/atrium.mjs [baseUrl] [outDir]   (VIEW=desktop|mobile, QUERY=...)
import { chromium } from 'playwright'
import fs from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:5180/'
const out = process.argv[3] ?? 'shots/atrium'
fs.mkdirSync(out, { recursive: true })
const view = process.env.VIEW ?? 'desktop'
const sizes = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext(sizes[view])
const page = await ctx.newPage()
const log = []
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') log.push(`[${m.type()}] ${m.text()}`)
})
page.on('pageerror', (e) => log.push(`[pageerror] ${e.message}`))
const shot = async (name) => page.screenshot({ path: `${out}/${view}-${name}.png` })
const exp = () => page.evaluate(() => document.querySelector('.atrium-ui')?.getAttribute('data-experience'))
const stamp = (label, extra = {}) => console.log(JSON.stringify({ label, t: ((Date.now() - t0) / 1000).toFixed(1), ...extra }))

const t0 = Date.now()
await page.goto(base + (process.env.QUERY ?? ''), { waitUntil: 'load' })
await page.waitForSelector('.enter-btn.is-on', { timeout: 120000 })
stamp('entrance ready')
await page.waitForTimeout(1500)
const tClick = Date.now()
await page.click('.enter-btn')
await page.waitForTimeout(1300)
await shot('01-transition')
await page.waitForSelector('.atrium-ui', { timeout: 30000 })
await page.waitForFunction(() => getComputedStyle(document.querySelector('.veil')).opacity < 0.05, null, { timeout: 30000 })
const marks = await page.evaluate(() => {
  const m = Object.fromEntries(performance.getEntriesByType('mark').filter((e) => e.name.startsWith('m2046:')).map((e) => [e.name.slice(6), Math.round(e.startTime)]))
  const t = m.enter
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, ((v - t) / 1000).toFixed(2)]))
})
stamp('veil lifted', { transitionSeconds: ((Date.now() - tClick) / 1000).toFixed(2), exp: await exp(), marks, programsAtReady: await page.evaluate(() => window.__m2046ReadyPrograms) })
await shot('02-emerge')
for (const [ms, name] of [
  [1500, '03-dome'],
  [1500, '04-core'],
  [1400, '05-gates'],
  [2600, '06-nour'],
]) {
  await page.waitForTimeout(ms)
  await shot(name)
}
await page.waitForSelector('.at-dialogue', { timeout: 30000 })
await page.waitForTimeout(1800)
stamp('dialogue', { exp: await exp(), line: await page.textContent('.at-line') })
await shot('07-dialogue')
await page.click('.at-dialogue .at-btn.primary') // continue
await page.waitForTimeout(600)
const second = await page.textContent('.at-line')
await page.click('.at-dialogue-controls .at-btn.ghost') // skip
await page.waitForSelector('.at-personalize', { timeout: 10000 })
stamp('personalize', { exp: await exp(), secondLine: second })
await page.waitForTimeout(700)
await shot('08-personalize')
await page.click('.at-personalize .at-actions .at-btn.primary')
await page.waitForTimeout(1500)
stamp('explore', { exp: await exp() })
await shot('09-explore')
const perf0 = await page.evaluate(() => window.__m2046 && { fps: window.__m2046.fps, tier: window.__m2046.tier, dpr: window.__m2046.dpr, programs: window.__m2046.programs, calls: window.__m2046.calls, triangles: window.__m2046.triangles })
// walk forward and turn
if (view === 'desktop') {
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(1500)
  await page.keyboard.up('KeyW')
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(500)
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(600)
  await shot('10-walk')
}
// guided navigation to the core, then to gate II
await page.click('.at-actions-hud .at-btn:nth-child(2)')
await page.waitForSelector('.at-nav-list', { timeout: 5000 })
await page.click('.at-nav-list li:nth-child(2) button')
await page.waitForSelector('.at-dialog', { timeout: 10000 })
await page.waitForTimeout(800)
stamp('core panel', { title: await page.textContent('.at-dialog-title') })
await shot('11-core')
await page.keyboard.press('Escape')
await page.waitForTimeout(500)
await page.click('.at-actions-hud .at-btn:nth-child(2)')
await page.click('.at-nav-list li:nth-child(4) button')
await page.waitForSelector('.gate-personal', { timeout: 12000 })
await page.waitForTimeout(1000)
stamp('gate panel', { exp: await exp(), title: await page.textContent('.at-dialog-title') })
await shot('12-gate')
await page.click('.gate-personal .at-actions .at-btn.primary')
await page.waitForTimeout(1600)
await shot('13-journey')
// Gate II opens the Hall of Knowledge (Part 04); come back through its Atrium action
await page.waitForSelector('.th-ui', { timeout: 90000 })
await page.waitForFunction(() => getComputedStyle(document.querySelector('.veil')).opacity < 0.05, null, { timeout: 30000 })
await page.waitForTimeout(900)
const stored = await page.evaluate(() => localStorage.getItem('m2046:journey'))
stamp('hall of knowledge', { place: await page.evaluate(() => document.querySelector('.journey-ui')?.getAttribute('data-place')), stored })
await shot('14-hall')
await page.locator('.jr-actions-hud .at-btn', { hasText: /Atrium|البهو/ }).click()
await page.waitForSelector('.atrium-ui:not(.journey-ui)', { timeout: 60000 })
await page.waitForFunction(() => getComputedStyle(document.querySelector('.veil')).opacity < 0.05, null, { timeout: 30000 })
await page.waitForTimeout(1500)
stamp('back in atrium', { exp: await exp(), gates: await page.evaluate(() => window.__m2046Gates ?? null) })
await shot('15-back')
// ask NOUR (scripted fallback unless the server has credentials)
await page.click('.at-actions-hud .at-btn:nth-child(1)')
await page.waitForSelector('#ask-q')
await page.fill('#ask-q', 'Where am I?')
await page.keyboard.press('Enter')
await page.waitForSelector('.at-msg.assistant:not(.thinking)', { timeout: 30000 })
stamp('ask', { answer: await page.textContent('.at-msg.assistant p'), source: await page.textContent('.at-source') })
await shot('16-ask')
await page.keyboard.press('Escape')
const perf = await page.evaluate(() => window.__m2046 && { fps: window.__m2046.fps, tier: window.__m2046.tier, dpr: window.__m2046.dpr, samples: window.__m2046.samples.slice(-12) })
const mem = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : 'n/a'))
console.log(JSON.stringify({ view, perf0, perf, mem, log: log.slice(0, 30) }, null, 1))
await browser.close()
