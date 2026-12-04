// One chronological environment, quickly (dev server only: uses the ?journey shortcut
// and the window.__jrt / __jflow hooks). Travels from the corridor to ERA, then
// captures viewpoints, the installation, two artifacts, the experience, a demo
// and the exit portal, and records measured timings / draw calls / errors.
// Usage: ERA=2016 node scripts/era.mjs [baseUrl] [outDir]   (VIEW=desktop|mobile)
import { chromium } from 'playwright'
import fs from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:5180/'
const out = process.argv[3] ?? 'shots/eras'
const era = process.env.ERA ?? '2016'
const view = process.env.VIEW ?? 'desktop'
fs.mkdirSync(out, { recursive: true })
const sizes = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}
// viewpoints per era: [name, x, z, targetX, targetZ, pitch]
const VIEWS = {
  2016: [
    ['hall-from-entrance', 0, 2.2, 0, -9, -0.02],
    ['globe-close', -4.2, -3.6, 0, -9, 0.16],
    ['mobile-gallery', -6.4, 0.8, -9.5, -4.4, -0.16],
    ['server-room', -3.6, -12.6, -10, -16, 0.0],
    ['learning-renewables', 3.6, -8.0, 10, -8, 0.0],
    ['exit-portal', 0, -15.5, 0, -21, 0.02],
  ],
  2026: [
    ['lab-from-entrance', 0, 2.6, 0, -10, 0.02],
    ['core-close', -4.6, -4.6, 0, -10, 0.25],
    ['robotics', 7.2, -13.9, 11.2, -20.2, -0.1],
    ['medical', 7.6, -10.4, 12.6, -4.6, -0.08],
    ['space', -7.4, -14.2, -10.6, -21.0, 0.2],
    ['energy', -7.4, -0.6, -12.6, -7.0, 0.02],
    ['exit-portal', 0, -20.0, 0, -26, 0.02],
  ],
  2036: [
    ['district-arrival', 0, 3.0, 0, -20, 0.08],
    ['city-model', -4.2, -9.4, 0, -16, -0.24],
    ['transit', 14.2, -1.6, 21.4, -11, 0.02],
    ['farm', -10.2, -5.4, -18, -10.5, -0.04],
    ['water', -10.4, -27.6, -18.5, -27.4, 0.08],
    ['assist', 10.2, -23.2, 17.2, -28.6, -0.06],
    ['gateway', 0, -29.5, 0, -42, 0.22],
  ],
  2046: [
    ['plaza-arrival', 0, 2.6, 0, -24, 0.2],
    ['tree-close', -8.0, -13.5, 0, -24, 0.42],
    ['health', -12.5, -9.0, -21, -13, 0.06],
    ['knowledge', -12.0, -30.5, -21, -35, 0.1],
    ['energy', 12.5, -9.0, 21, -13, 0.16],
    ['space', 12.0, -30.5, 21, -35, 0.16],
    ['panorama', 14.0, -42.0, 0, -20, 0.14],
    ['return-portal', 0, -34.0, 0, -46, 0.1],
  ],
}
const DEMOS = { 2016: ['servers'], 2026: ['core', 'robot', 'energy'], 2036: ['transit', 'water', 'farm', 'assist'], 2046: ['clinic', 'knowledge', 'power', 'voyage'] }

const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext(sizes[view])
await ctx.addInitScript(() => {
  if (sessionStorage.getItem('seeded')) return
  sessionStorage.setItem('seeded', '1')
  localStorage.setItem('m2046:chronos', JSON.stringify({ visited: ['2006', '2016', '2026', '2036', '2046'], discovered: [], completed: [], priorities: [], last: 'corridor', autoNarration: false, thresholdSeen: true, finished: false }))
})
const page = await ctx.newPage()
const log = []
page.on('console', (m) => {
  if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('glGetProgramiv') && !m.text().includes('X4122') && !m.text().includes('X4008')) log.push(`[${m.type()}] ${m.text().slice(0, 300)}`)
})
page.on('pageerror', (e) => log.push(`[pageerror] ${e.message}`))
const shot = (name) => page.screenshot({ path: `${out}/${view}-${era}-${name}.png` })
const state = () => page.evaluate(() => ({ exp: document.querySelector('.journey-ui')?.getAttribute('data-experience'), place: document.querySelector('.journey-ui')?.getAttribute('data-place'), panel: !!document.querySelector('.at-side, .at-center') }))
async function until(test, timeout = 60000, label = '') {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const s = await state()
    if (test(s)) return s
    await page.waitForTimeout(150)
  }
  throw new Error(`timeout ${label} ${JSON.stringify(await state())}`)
}
const explore = (s) => s.exp === 'ERA_EXPLORATION' || s.exp === 'CORRIDOR' || s.exp === 'JOURNEY_COMPLETED'
const result = { era, view }
const t0 = Date.now()
await page.goto(base + '?journey', { waitUntil: 'load' })
await page.waitForSelector('.journey-ui', { timeout: 120000 })
await until(explore, 60000, 'corridor')
result.corridorSeconds = ((Date.now() - t0) / 1000).toFixed(1)
await page.waitForTimeout(500)
const tTravel = Date.now()
await page.click(`.jr-timeline button:has-text("${era}")`)
let sawLoading = false
const end = Date.now() + 60000
while (Date.now() < end) {
  const s = await state()
  if (s.exp === 'ERA_LOADING') sawLoading = true
  if (s.place === era && s.exp === 'ERA_EXPLORATION') break
  await page.waitForTimeout(100)
}
result.travelToExploreSeconds = ((Date.now() - tTravel) / 1000).toFixed(2)
result.sawLoading = sawLoading
await page.waitForTimeout(400)
await shot('01-arrival')
await page.waitForTimeout(2500)
result.compile = await page.evaluate((e) => window.__m2046Journey?.[e], era)
result.perfArrival = await page.evaluate(() => ({ fps: window.__m2046.fps, calls: window.__m2046.calls, triangles: window.__m2046.triangles, programs: window.__m2046.programs }))

// viewpoints
const perfViews = {}
for (const [name, x, z, tx, tz, pitch] of VIEWS[era]) {
  const yaw = Math.atan2(-(tx - x), -(tz - z))
  await page.evaluate(([x, z, yaw, pitch]) => Object.assign(window.__jrt.player, { x, z, yaw, pitch, vx: 0, vz: 0 }), [x, z, yaw, pitch])
  await page.waitForTimeout(1600)
  perfViews[name] = await page.evaluate(() => ({ fps: window.__m2046.fps, calls: window.__m2046.calls, triangles: window.__m2046.triangles }))
  await shot(`02-${name}`)
}
result.perfViews = perfViews

// collisions: try to walk through the first collider box and the walls
result.collision = await page.evaluate(() => {
  const r = window.__jrt
  const w = r.walk
  return { walk: w, boxes: r.boxes.length, circles: r.circles.length, interactables: r.interactables.map((i) => i.id) }
})
await page.evaluate(() => Object.assign(window.__jrt.player, { x: 0, z: window.__jrt.spawn.z, yaw: 0, pitch: 0 }))
await page.keyboard.down('KeyW')
await page.waitForTimeout(6000)
await page.keyboard.up('KeyW')
result.walkForward = await page.evaluate(() => ({ x: +window.__jrt.player.x.toFixed(2), z: +window.__jrt.player.z.toFixed(2) }))
await page.keyboard.down('KeyA')
await page.waitForTimeout(9000)
await page.keyboard.up('KeyA')
result.walkLeft = await page.evaluate(() => ({ x: +window.__jrt.player.x.toFixed(2), z: +window.__jrt.player.z.toFixed(2), minX: window.__jrt.walk.minX }))

// installation
await page.evaluate(() => window.__jflow.resetPosition())
await page.waitForTimeout(800)
await page.click('.jr-actions-hud .at-btn:nth-child(2)')
await page.waitForSelector('.at-side .at-nav-list')
await page.click('.at-side nav .at-nav-list li:nth-child(1) button')
await until((s) => s.panel, 20000, 'installation panel')
await page.waitForTimeout(1500)
await shot('03-installation')
await page.keyboard.press('Escape')
await page.waitForTimeout(500)

// two artifacts
const arts = []
for (const k of [2, 3]) {
  await until(explore, 10000, 'explore')
  await page.click('.jr-actions-hud .at-btn:nth-child(2)')
  await page.waitForSelector('.at-side .at-nav-list')
  await page.click(`.at-side nav .at-nav-list li:nth-child(${k}) button`)
  await page.waitForSelector('.jr-artifact', { timeout: 20000 })
  await page.waitForTimeout(900)
  arts.push(await page.textContent('.jr-artifact .at-dialog-title'))
  await shot(`04-artifact-${k}`)
  await page.click('.jr-artifact .jr-tools .at-btn.primary')
  await page.waitForSelector('.jr-inspector')
  await page.click('.jr-inspector .ctl:nth-child(2)')
  await page.waitForTimeout(1200)
  await shot(`05-inspect-${k}`)
  await page.click('.jr-inspector .at-btn.primary')
  await page.waitForTimeout(300)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
}
result.artifacts = arts

// the era experience
await until(explore, 10000, 'explore')
await page.click('.jr-actions-hud .at-btn:nth-child(2)')
await page.waitForSelector('.at-side .at-nav-list')
const n = await page.locator('.at-side nav .at-nav-list > li').count()
await page.click(`.at-side nav .at-nav-list > li:nth-child(${n - 3}) button`)
await page.waitForSelector('.jr-experience', { timeout: 15000 })
await page.waitForTimeout(1200)
if (era === '2016') {
  await page.click('.jr-data .at-btn.primary')
  await page.waitForTimeout(2600)
  await shot('06-experience-mid')
  await page.waitForTimeout(3000)
} else if (era === '2026') {
  const box = await page.locator('.jr-chart svg').boundingBox()
  for (const [fx, fy] of [[0.15, 0.2], [0.85, 0.8], [0.25, 0.35], [0.75, 0.7]]) await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy)
  await page.waitForTimeout(800)
} else if (era === '2036') {
  for (const i of [1, 2]) {
    await page.focus(`.jr-slider:nth-of-type(${i}) input`)
    for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowRight')
  }
  await page.waitForTimeout(1500)
} else if (era === '2046') {
  const boxes = page.locator('.jr-check input')
  for (const i of [0, 2, 3]) await boxes.nth(i).check()
  await page.click('.jr-priorities > .at-btn.primary')
  await page.waitForTimeout(2200)
  await shot('06-tree-cinematic-a')
  await page.waitForTimeout(2600)
  await shot('06-tree-cinematic-b')
  const skip = page.locator('.at-dialogue-controls .at-btn.ghost')
  if (await skip.count()) await skip.first().click()
  await page.waitForTimeout(800)
}
await shot('06-experience')
result.experienceText = (await page.locator('.jr-experience [aria-live], .jr-experience .at-note, .jr-hops').allTextContents().catch(() => [])).join(' | ').slice(0, 240)
// the 2046 cinematic closes the panel itself; Escape there would open the pause menu
if (await page.locator('.jr-experience').count()) await page.keyboard.press('Escape')
await page.waitForTimeout(700)

// demonstrations
for (const d of DEMOS[era]) {
  await until(explore, 10000, 'explore')
  const spot = await page.evaluate((d) => window.__jrt.interactables.find((i) => i.id === `demo:${d}`), d)
  if (!spot) {
    result[`demo_${d}`] = 'missing'
    continue
  }
  await page.evaluate((s) => {
    const r = window.__jrt
    const a = Math.atan2(r.player.x - s.x, r.player.z - s.z)
    const dist = Math.min(2.0, s.range - 0.4)
    Object.assign(r.player, { x: s.x + Math.sin(a) * dist, z: s.z + Math.cos(a) * dist, yaw: a, pitch: -0.05 })
  }, spot)
  await page.waitForTimeout(900)
  const prompt = await page.textContent('.at-prompt').catch(() => null)
  await page.keyboard.press('KeyE')
  await page.waitForTimeout(2500)
  await shot(`07-demo-${d}`)
  result[`demo_${d}`] = prompt
}

// exit portal prompt
await page.evaluate(() => {
  const r = window.__jrt
  const n = r.interactables.find((i) => i.id === 'next') ?? r.interactables.find((i) => i.id === 'atrium')
  Object.assign(r.player, { x: n.x, z: n.z + 2.4, yaw: 0, pitch: 0.02 })
})
await page.waitForTimeout(1200)
result.exitPrompt = await page.textContent('.at-prompt').catch(() => null)
await shot('08-exit-prompt')
result.mem = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : 'n/a'))
result.errors = log.slice(0, 25)
console.log(JSON.stringify(result, null, 1))
await browser.close()
