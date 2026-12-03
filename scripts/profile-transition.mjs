// CPU-profiles the portal transition (click Enter → veil lifted) and prints the
// heaviest functions by self time and by URL. Usage: node scripts/profile-transition.mjs [baseUrl]
import { chromium } from 'playwright'
const base = process.argv[2] ?? 'http://localhost:5180/'
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] })
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
await page.goto(base, { waitUntil: 'load' })
await page.waitForSelector('.enter-btn.is-on', { timeout: 120000 })
await page.waitForTimeout(2500)
const cdp = await page.context().newCDPSession(page)
await cdp.send('Profiler.enable')
await cdp.send('Profiler.setSamplingInterval', { interval: 500 })
await cdp.send('Profiler.start')
await page.click('.enter-btn')
await page.waitForSelector('.atrium-ui', { timeout: 30000 })
await page.waitForFunction(() => getComputedStyle(document.querySelector('.veil')).opacity < 0.05, null, { timeout: 30000 })
const { profile } = await cdp.send('Profiler.stop')
const marks = await page.evaluate(() => {
  const m = Object.fromEntries(performance.getEntriesByType('mark').filter((e) => e.name.startsWith('m2046:')).map((e) => [e.name.slice(6), Math.round(e.startTime)]))
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, ((v - m.enter) / 1000).toFixed(2)]))
})
const dt = {}
profile.samples.forEach((id, i) => (dt[id] = (dt[id] ?? 0) + (profile.timeDeltas[i] ?? 0)))
const byFn = {}
const byUrl = {}
for (const n of profile.nodes) {
  const t = (dt[n.id] ?? 0) / 1000
  const f = n.callFrame
  const url = (f.url || '(native)').replace(/^.*\/(src|node_modules)\//, '$1/').replace(/\?.*$/, '')
  const key = `${f.functionName || '(anon)'}  ${url}:${f.lineNumber + 1}`
  byFn[key] = (byFn[key] ?? 0) + t
  byUrl[url] = (byUrl[url] ?? 0) + t
}
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0).padStart(6)} ms  ${k}`).join('\n')
console.log(JSON.stringify(marks))
console.log('--- by function (self) ---\n' + top(byFn, 30))
console.log('--- by file ---\n' + top(byUrl, 20))
await browser.close()
