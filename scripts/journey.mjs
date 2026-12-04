// Walks Part 03 (Chronos): atrium → Gate I → guided intro → Time Corridor →
// each era (arrival, artifact panel, 360° inspection, comparison, experience) →
// speculative threshold → 2046 finale (three options) → continue exploring →
// the physical portal back to the atrium → reload: progress survives.
// Usage: node scripts/journey.mjs [baseUrl] [outDir]
//   VIEW=desktop|mobile  ERAS=2006,2016,2026,2036,2046  QUERY=?lang=fr  FINALE=1  MOTION=reduce
import { chromium } from 'playwright'
import fs from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:5180/'
const out = process.argv[3] ?? 'shots/journey'
fs.mkdirSync(out, { recursive: true })
const view = process.env.VIEW ?? 'desktop'
const eras = (process.env.ERAS ?? '2006,2016,2026,2036,2046').split(',').filter(Boolean)
const finale = process.env.FINALE !== '0' && eras.includes('2046')
const sizes = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext({ ...sizes[view], reducedMotion: process.env.MOTION === 'reduce' ? 'reduce' : 'no-preference' })
const page = await ctx.newPage()
const log = []
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') log.push(`[${m.type()}] ${m.text()}`)
})
page.on('pageerror', (e) => log.push(`[pageerror] ${e.message}`))
const t0 = Date.now()
const shot = async (name) => page.screenshot({ path: `${out}/${view}-${name}.png` })
const stamp = (label, extra = {}) => console.log(JSON.stringify({ label, t: ((Date.now() - t0) / 1000).toFixed(1), ...extra }))
const state = () =>
  page.evaluate(() => {
    const e = document.querySelector('.journey-ui')
    return e ? { exp: e.getAttribute('data-experience'), place: e.getAttribute('data-place') } : null
  })
const visible = (sel) => page.locator(sel).first().isVisible().catch(() => false)

/** Wait for a condition, clicking through NOUR's lines to keep the walk short. */
async function until(test, { timeout = 60000, skip = true, label = '' } = {}) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const s = await state()
    if (await test(s)) return s
    if (skip && (await visible('.at-dialogue .at-dialogue-controls .at-btn.primary'))) await page.click('.at-dialogue .at-dialogue-controls .at-btn.primary').catch(() => {})
    await page.waitForTimeout(250)
  }
  throw new Error(`timeout: ${label} (state ${JSON.stringify(await state())})`)
}
const exploring = (s) => s && (s.exp === 'ERA_EXPLORATION' || s.exp === 'CORRIDOR' || s.exp === 'JOURNEY_COMPLETED')
const skipNarration = async () => {
  if (await visible('.at-dialogue-controls .at-btn.ghost')) await page.click('.at-dialogue-controls .at-btn.ghost').catch(() => {})
}
const openNav = async () => {
  await page.click('.jr-actions-hud .at-btn:nth-child(2)')
  await page.waitForSelector('.at-side .at-nav-list', { timeout: 8000 })
}
const close = async () => {
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
}

// ---------- entrance → atrium ----------
await page.goto(base + (process.env.QUERY ?? ''), { waitUntil: 'load' })
await page.waitForSelector('.enter-btn.is-on', { timeout: 120000 })
await page.waitForTimeout(1000)
await page.click('.enter-btn')
await page.waitForSelector('.atrium-ui', { timeout: 40000 })
await page.waitForSelector('.at-dialogue', { timeout: 40000 })
await page.waitForTimeout(800)
await page.click('.at-dialogue-controls .at-btn.ghost') // skip the introduction
await page.waitForSelector('.at-personalize', { timeout: 10000 })
await page.click('.at-personalize .at-actions .at-btn.primary')
await page.waitForTimeout(1200)
stamp('atrium explore')

// ---------- Gate I ----------
await page.click('.at-actions-hud .at-btn:nth-child(2)')
await page.waitForSelector('.at-nav-list', { timeout: 5000 })
await page.click('.at-nav-list li:nth-child(3) button')
await page.waitForSelector('.gate-guided', { timeout: 15000 })
await page.waitForTimeout(700)
await shot('j00-gate')
const tGate = Date.now()
await page.click('.gate-guided .at-actions .at-btn.primary')
await page.waitForTimeout(1500)
await shot('j01-guided-intro')
await page.waitForSelector('.journey-ui', { timeout: 60000 })
const tJourney = Date.now()
stamp('journey mounted', { fromGate: ((tJourney - tGate) / 1000).toFixed(2) })
await page.waitForFunction(() => getComputedStyle(document.querySelector('.veil')).opacity < 0.05, null, { timeout: 60000 })
stamp('corridor visible', { s: await state(), sinceMount: ((Date.now() - tJourney) / 1000).toFixed(2) })
await page.waitForTimeout(600)
await shot('j02-corridor')

// ---------- first travel: corridor → 2006 (the travel animation) ----------
const travelFrames = async (prefix) => {
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(450)
    await shot(`${prefix}-${i}`)
  }
}
const s0 = await until((s) => s && (s.exp === 'ERA_TRANSITION' || s.exp === 'ERA_LOADING' || s.place === '2006'), { label: 'first travel', timeout: 40000 })
const tTravel = Date.now()
stamp('travel start', { s: s0 })
await travelFrames('j03-travel')

const metrics = {}
const placeIndex = { corridor: 0, 2006: 1, 2016: 2, 2026: 3, 2036: 4, 2046: 5 }
for (const y of eras) {
  let s = await state()
  if (s.place !== y) {
    await until(exploring, { label: `explore before ${y}` })
    await skipNarration()
    const t = Date.now()
    await page.click(`.jr-timeline button:has-text("${y}")`)
    if (y === '2036' && view === 'desktop') {
      // the speculative threshold in the corridor
      await until((st) => st.exp === 'NOUR_DIALOGUE' && st.place === 'corridor', { label: 'threshold', skip: false, timeout: 20000 }).catch(() => {})
      await page.waitForTimeout(900)
      await shot('j40-threshold')
    } else await travelFrames(`j${placeIndex[y]}0-travel`)
    await until((st) => st.place === y && st.exp === 'ERA_ARRIVAL', { label: `arrive ${y}`, timeout: 60000, skip: false }).catch(() => {})
    metrics[y] = { travelSeconds: ((Date.now() - t) / 1000).toFixed(2) }
  } else metrics[y] = { travelSeconds: ((Date.now() - tTravel) / 1000).toFixed(2) }
  await page.waitForTimeout(500)
  await shot(`j${placeIndex[y]}1-arrival`)
  s = await until(exploring, { label: `explore ${y}` })
  await page.waitForTimeout(1500)
  await shot(`j${placeIndex[y]}2-room`)
  await skipNarration()
  metrics[y].compile = await page.evaluate((k) => window.__m2046Journey?.[k], y)
  metrics[y].perf = await page.evaluate(() => window.__m2046 && { fps: window.__m2046.fps, calls: window.__m2046.calls, triangles: window.__m2046.triangles, programs: window.__m2046.programs })
  if (view === 'desktop') {
    // look around
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(900)
    await page.keyboard.up('ArrowLeft')
    await page.waitForTimeout(400)
    await shot(`j${placeIndex[y]}3-look-left`)
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(1800)
    await page.keyboard.up('ArrowRight')
    await page.waitForTimeout(400)
    await shot(`j${placeIndex[y]}4-look-right`)
  }

  // the first artifact, from the accessible list (guided walk, then the panel)
  await openNav()
  await page.click('.at-side .at-nav-list li:nth-child(2) button')
  await page.waitForSelector('.jr-artifact', { timeout: 20000 })
  await page.waitForTimeout(900)
  await shot(`j${placeIndex[y]}5-artifact`)
  const art = await page.textContent('.jr-artifact .at-dialog-title')
  await page.click('.jr-artifact .jr-tools .at-btn.primary') // inspect
  await page.waitForSelector('.jr-inspector', { timeout: 8000 })
  await page.click('.jr-inspector .ctl:nth-child(2)')
  await page.click('.jr-inspector .ctl:nth-child(2)')
  await page.waitForTimeout(1100)
  await shot(`j${placeIndex[y]}6-inspect`)
  await page.click('.jr-inspector .at-btn.primary')
  await page.waitForTimeout(500)
  // a comparison, if this artifact has one
  const cmpBtn = page.locator('.jr-artifact .jr-tools .at-btn', { hasText: /Compare|Comparer|قارن/ })
  let compared = false
  if (await cmpBtn.count()) {
    await cmpBtn.first().click()
    await page.waitForSelector('.jr-compare', { timeout: 8000 })
    await page.waitForTimeout(1400)
    await shot(`j${placeIndex[y]}7-compare`)
    compared = true
  }
  await close()
  await page.waitForTimeout(300)
  if (await visible('.at-side')) await close()

  // the era's interactive experience
  await until(exploring, { label: `explore after artifact ${y}`, skip: false, timeout: 10000 })
  await openNav()
  const n = await page.locator('.at-side nav .at-nav-list > li').count()
  await page.click(`.at-side nav .at-nav-list > li:nth-child(${n - 3}) button`)
  await page.waitForSelector('.jr-experience', { timeout: 10000 })
  await page.waitForTimeout(900)
  let result = ''
  if (y === '2006') {
    for (const k of ['4', '4', '3', '3']) {
      await page.click(`.jr-keypad button:has(.jr-key-num:text-is("${k}"))`)
      await page.waitForTimeout(k === '3' ? 1100 : 120)
    }
    await page.fill('.jr-input', 'See you at the cybercafe at 6?')
    await page.click('.jr-sms > .at-btn.primary')
    await page.waitForTimeout(600)
    result = await page.textContent('.jr-sms .at-note').catch(() => '')
  } else if (y === '2016') {
    await page.click('.jr-data .at-btn.primary')
    await page.waitForTimeout(3000)
    result = await page.textContent('.jr-hops').catch(() => '')
  } else if (y === '2026') {
    const box = await page.locator('.jr-chart svg').boundingBox()
    for (const [fx, fy] of [[0.2, 0.3], [0.8, 0.75]]) await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy)
    const train = page.locator('.jr-ml .at-btn', { hasText: /Train|Entraîner|درّب|تدريب/ })
    if (await train.count()) await train.first().click()
    await page.waitForTimeout(500)
    result = await page.textContent('.jr-ml [aria-live]').catch(() => '')
  } else if (y === '2036') {
    await page.focus('.jr-slider:nth-of-type(1) input')
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(800)
    result = await page.textContent('.jr-bars').catch(() => '')
  } else if (y === '2046') {
    const boxes = page.locator('.jr-check input')
    for (const i of [0, 2, 4]) await boxes.nth(i).check()
    await page.click('.jr-priorities > .at-btn.primary')
    await page.waitForTimeout(1500)
    result = await page.textContent('.jr-priorities .at-note').catch(() => '')
  }
  await shot(`j${placeIndex[y]}8-experience`)
  await close()
  await page.waitForTimeout(800)
  await shot(`j${placeIndex[y]}9-after`)
  metrics[y].artifact = art
  metrics[y].compared = compared
  metrics[y].experience = (result ?? '').slice(0, 160)
  stamp(`era ${y}`, metrics[y])
}

// ---------- finale ----------
if (finale) {
  await until(exploring, { label: 'explore before finale', timeout: 10000 })
  await page.click('.jr-actions-hud .at-btn:has-text("journey")').catch(async () => {
    await page.locator('.jr-actions-hud .at-btn').nth(3).click()
  })
  await page.waitForTimeout(2500)
  await shot('j60-tree')
  await until(async () => visible('.jr-final'), { label: 'final panel', timeout: 60000 })
  await page.waitForTimeout(1200)
  await shot('j61-final')
  const stored = await page.evaluate(() => localStorage.getItem('m2046:chronos'))
  const options = await page.locator('.jr-final .jr-final-actions .at-btn').allTextContents()
  // "Continue exploring": the panel closes and the visitor walks again in 2046
  await page.click('.jr-final .jr-final-actions .at-btn:nth-child(2)')
  await until(async () => !(await visible('.jr-final')) && (await state())?.place === '2046', { label: 'continue exploring', timeout: 10000 })
  // walk back through the physical portal to the Grand Atrium
  await page.evaluate(() => {
    const r = window.__jrt
    const n = r.interactables.find((i) => i.id === 'atrium')
    Object.assign(r.player, { x: n.x, z: n.z + 1.6, yaw: 0, pitch: 0, vx: 0, vz: 0 })
  })
  await page.waitForTimeout(1000)
  const portalPrompt = await page.textContent('.at-prompt').catch(() => null)
  await page.keyboard.press('KeyE')
  await page.waitForFunction(() => !document.querySelector('.journey-ui') && document.querySelector('.atrium-ui'), null, { timeout: 30000 })
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.veil')).opacity < 0.05, null, { timeout: 30000 })
  await page.waitForTimeout(800)
  await shot('j63-back-in-atrium')
  const atriumGates = await page.evaluate(() => [...document.querySelectorAll('.atrium-ui [data-experience]')].length)
  // local progress survives a reload
  await page.reload({ waitUntil: 'load' })
  await page.waitForTimeout(3000)
  const afterReload = await page.evaluate(() => JSON.parse(localStorage.getItem('m2046:chronos') ?? 'null'))
  stamp('final options', { options, portalPrompt, atriumGates })
  stamp('after reload', { visited: afterReload?.visited, discovered: afterReload?.discovered?.length, priorities: afterReload?.priorities, finished: afterReload?.finished })
  stamp('back in atrium', { stored: stored?.slice(0, 300) })
}

const mem = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : 'n/a'))
console.log(JSON.stringify({ view, mem, metrics, journey: await page.evaluate(() => window.__m2046Journey), log: log.slice(0, 40) }, null, 1))
await browser.close()
