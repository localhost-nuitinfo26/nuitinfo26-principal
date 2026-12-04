// Walks Part 04: atrium → Gate II → Hall of Knowledge → each world through its
// portal (arrival, installation, artifact, main activity, badge) → back to the
// hall → back to the atrium. Prints timings and per-place compile stats + FPS.
// Usage: node scripts/themes.mjs [baseUrl] [outDir]
//   VIEW=desktop|mobile  WORLDS=nexus,cosmos,frontier,planet  QUERY=?lang=fr  MOTION=reduce
import { chromium } from 'playwright'
import fs from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const out = process.argv[3] ?? 'shots/themes'
fs.mkdirSync(out, { recursive: true })
const view = process.env.VIEW ?? 'desktop'
const worlds = (process.env.WORLDS ?? 'nexus,cosmos,frontier,planet').split(',').filter(Boolean)
const sizes = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext({ ...sizes[view], reducedMotion: process.env.MOTION === 'reduce' ? 'reduce' : 'no-preference' })
const page = await ctx.newPage()
const log = []
page.on('console', (m) => {
  if ((m.type() === 'error' || m.type() === 'warning') && !/glGetProgramiv|X4122|X4008/.test(m.text())) log.push(`[${m.type()}] ${m.text()}`)
})
page.on('pageerror', (e) => log.push(`[pageerror] ${e.message}`))
const t0 = Date.now()
const shot = async (name) => page.screenshot({ path: `${out}/${view}-${name}.png`, timeout: 120000 }).catch((e) => log.push(`[shot] ${name}: ${String(e.message).slice(0, 80)}`))
const stamp = (label, extra = {}) => console.log(JSON.stringify({ label, t: ((Date.now() - t0) / 1000).toFixed(1), ...extra }))
const state = () =>
  page.evaluate(() => {
    const e = document.querySelector('.journey-ui')
    return e ? { exp: e.getAttribute('data-experience'), place: e.getAttribute('data-place') } : null
  })
const visible = (sel) => page.locator(sel).first().isVisible().catch(() => false)
async function until(test, { timeout = 60000, label = '' } = {}) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const s = await state()
    if (await test(s)) return s
    await page.waitForTimeout(200)
  }
  throw new Error(`timeout: ${label} (state ${JSON.stringify(await state())})`)
}
const exploring = (s) => s && s.exp === 'ERA_EXPLORATION'
const skipNarration = async () => {
  if (await visible('.at-dialogue-controls .at-btn.ghost')) await page.click('.at-dialogue-controls .at-btn.ghost').catch(() => {})
}
const close = async () => {
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
}
const veilGone = () => page.waitForFunction(() => getComputedStyle(document.querySelector('.veil')).opacity < 0.05, null, { timeout: 60000 })
const fps = (ms = 3000) =>
  page.evaluate(
    (ms) =>
      new Promise((res) => {
        let n = 0
        const t = performance.now()
        const tick = () => {
          n++
          if (performance.now() - t < ms) requestAnimationFrame(tick)
          else res(Math.round((n * 1000) / (performance.now() - t)))
        }
        requestAnimationFrame(tick)
      }),
    ms,
  )
const navButton = async (text) => {
  await page.click('.jr-actions-hud .at-btn:nth-child(2)')
  await page.waitForSelector('.at-side .jr-nav-list', { timeout: 8000 })
  await page.locator('.at-side .jr-nav-list button', { hasText: text }).first().click()
}

// ---------- entrance → atrium ----------
await page.goto(base + (process.env.QUERY ?? ''), { waitUntil: 'load' })
await page.waitForSelector('.enter-btn.is-on', { timeout: 120000 })
await page.waitForTimeout(1000)
await page.click('.enter-btn')
await page.waitForSelector('.atrium-ui', { timeout: 90000 })
await page.waitForSelector('.at-dialogue', { timeout: 120000 })
await page.waitForTimeout(800)
await page.click('.at-dialogue-controls .at-btn.ghost')
await page.waitForSelector('.at-personalize', { timeout: 10000 })
await page.click('.at-personalize .at-actions .at-btn.primary')
await page.waitForTimeout(1200)
stamp('atrium explore')

// ---------- Gate II ----------
await page.click('.at-actions-hud .at-btn:nth-child(2)')
await page.waitForSelector('.at-nav-list', { timeout: 5000 })
await page.click('.at-nav-list li:nth-child(4) button')
await page.waitForSelector('.at-side.gate-personal', { timeout: 15000 })
await page.waitForTimeout(600)
await shot('t00-gate2')
const tGate = Date.now()
await page.click('.gate-personal .at-actions .at-btn.primary')
await page.waitForTimeout(1500)
await shot('t01-gate2-intro')
await page.waitForSelector('.th-ui', { timeout: 90000 })
await veilGone()
stamp('hub visible', { fromGate: ((Date.now() - tGate) / 1000).toFixed(2), s: await state() })
await page.waitForTimeout(1500)
await shot('t02-hub-arrival')
await until(exploring, { label: 'hub explore' })
await page.waitForTimeout(3500)
await shot('t03-hub-nour')
await skipNarration()
const perf = { hub: { fps: await fps() } }

// ---------- each world ----------
const pass = {}
for (const w of worlds) {
  const titles = { nexus: /Nexus|رابطة/i, frontier: /Frontier|الحدود/i, cosmos: /Beyond|Au-delà|ما وراء/i, planet: /Living Planet|Planète|الكوكب/i }
  // through its physical portal: the navigation guides the visitor to it, then through it
  const tw = Date.now()
  await navButton(titles[w])
  await page.waitForTimeout(900)
  await shot(`t10-${w}-approach`)
  await until((s) => s?.place === w && exploring(s), { label: `${w} arrival`, timeout: 90000 })
  stamp(`${w} arrived`, { seconds: ((Date.now() - tw) / 1000).toFixed(2) })
  await page.waitForTimeout(1200)
  await shot(`t11-${w}-arrival`)
  await skipNarration()
  perf[w] = { fps: await fps() }
  // installation
  await page.click('.jr-actions-hud .at-btn:nth-child(2)')
  await page.waitForSelector('.at-side .jr-nav-list')
  await page.locator('.at-side .jr-nav-list').nth(1).locator('button').first().click()
  await until((s) => s?.exp === 'NOUR_DIALOGUE', { label: `${w} installation`, timeout: 20000 })
  await page.waitForTimeout(1600)
  await shot(`t12-${w}-installation`)
  await close()
  await until(exploring, { label: `${w} back` })
  // first artifact
  await page.click('.jr-actions-hud .at-btn:nth-child(2)')
  await page.waitForSelector('.at-side .jr-nav-list')
  await page.locator('.at-side .jr-nav-list').nth(2).locator('button').first().click()
  await until((s) => s?.exp === 'ARTIFACT_INSPECTION', { label: `${w} artifact`, timeout: 30000 })
  await page.waitForTimeout(1200)
  await shot(`t13-${w}-artifact`)
  await page.click('.jr-artifact .jr-tools .at-btn.primary')
  await page.waitForTimeout(1500)
  await shot(`t14-${w}-inspect`)
  await close()
  await close()
  await until(exploring, { label: `${w} back 2` })
  // main activity
  if (w !== 'cosmos') {
    await page.click('.jr-actions-hud .at-btn:nth-child(3)')
    await page.waitForSelector('.th-activity', { timeout: 10000 }).catch(async (e) => { await shot(`fail-${w}-activity`); console.log(log.join(' | ')); console.log(JSON.stringify(await state())); throw e })
    await page.waitForTimeout(1200)
    if (w === 'nexus') {
      await page.locator('.th-knn .at-btn', { hasText: /sample|exemple|نموذجية/i }).click()
      await page.locator('.th-knn .at-btn.primary', { hasText: /Train|Entraîner|درّب/ }).click()
      for (let i = 0; i < 3; i++) await page.locator('.th-knn .at-btn', { hasText: /random|hasard|عشوائية/i }).click()
      await page.waitForTimeout(600)
      await shot(`t15-${w}-activity`)
      await page.locator('.th-bias .at-btn').click()
      await page.locator('.th-knn .at-btn.primary', { hasText: /Train|Entraîner|درّب/ }).click()
      await page.waitForTimeout(400)
      await shot(`t16-${w}-bias`)
    }
    if (w === 'frontier') {
      for (const n of [0, 1, 2, 3]) await page.locator('.th-body .th-chip').nth(n).click()
      await page.locator('.th-body .switch').first().click()
      await page.waitForTimeout(800)
      await shot(`t15-${w}-activity`)
    }
    if (w === 'planet') {
      const sliders = page.locator('.th-balance input[type=range]')
      await sliders.nth(0).fill('90')
      await sliders.nth(2).fill('85')
      await page.waitForTimeout(1200)
      await shot(`t15-${w}-activity`)
      await page.locator('.th-balance .at-btn.primary').click()
    }
    await page.waitForTimeout(800)
    pass[w] = { toast: await visible('.th-toast') }
    await close()
  } else {
    // the Moon: through the gateway, guided mission
    await navButton(/Lunar|lunaire|القمري/)
    await until((s) => s?.place === 'moon' && exploring(s), { label: 'moon arrival', timeout: 90000 })
    await page.waitForTimeout(1500)
    await skipNarration()
    await shot('t15-moon-arrival')
    perf.moon = { fps: await fps() }
    await page.locator('.th-mission .at-btn', { hasText: /Drive|Conduire|قُد/ }).click()
    await page.waitForTimeout(800)
    for (let i = 0; i < 12; i++) await page.keyboard.down('KeyW'), await page.waitForTimeout(120)
    await page.keyboard.up('KeyW')
    await shot('t16-moon-rover')
    await page.locator('.th-mission .at-btn', { hasText: /Guided|guidée|موجَّهة/ }).click()
    await until(async () => (await page.locator('.th-mission-count').textContent())?.match(/complete|accomplie|اكتملت/i), { label: 'mission', timeout: 180000 })
    await page.waitForTimeout(1500)
    await shot('t17-moon-mission')
    pass.cosmos = { mission: await page.locator('.th-mission-count').textContent() }
    await until(exploring, { label: 'moon explore' })
    await page.locator('.jr-actions-hud .at-btn', { hasText: /observatory|observatoire|المرصد/i }).click()
    await until((s) => s?.place === 'cosmos' && exploring(s), { label: 'back to cosmos', timeout: 90000 })
  }
  // back to the hall through the return portal (HUD shortcut)
  await skipNarration()
  await page.locator('.jr-actions-hud .at-btn', { hasText: /Hall|Salle|قاعة/ }).click()
  await until((s) => s?.place === 'hub' && exploring(s), { label: `${w} → hub`, timeout: 90000 })
  await skipNarration()
  await page.waitForTimeout(800)
  await shot(`t19-${w}-back-hub`)
}

const stats = await page.evaluate(() => ({ compile: window.__m2046Journey, progress: localStorage.getItem('m2046-journey') ?? Object.keys(localStorage) }))
await shot('t90-hub-final')
// ---------- back to the atrium ----------
await page.locator('.jr-actions-hud .at-btn', { hasText: /Atrium|البهو/ }).click()
await page.waitForSelector('.atrium-ui:not(.journey-ui)', { timeout: 60000 })
await veilGone()
await page.waitForTimeout(1000)
await shot('t99-atrium-return')
stamp('done', { perf, pass, stats })
console.log(log.length ? log.slice(0, 40).join('\n') : 'no console errors')
await browser.close()
