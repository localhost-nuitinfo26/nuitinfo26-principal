// Development aid: where do the triangles of one era come from? ERA=2036 node scripts/tris.mjs [base]
import { chromium } from 'playwright'
const base = process.argv[2] ?? 'http://localhost:5180/'
const era = process.env.ERA ?? '2036'
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
await ctx.addInitScript(() => {
  localStorage.setItem('m2046:chronos', JSON.stringify({ visited: ['2006', '2016', '2026', '2036', '2046'], discovered: [], completed: [], priorities: [], last: 'corridor', autoNarration: false, thresholdSeen: true, finished: false }))
})
const page = await ctx.newPage()
await page.goto(base + '?journey', { waitUntil: 'load' })
await page.waitForSelector('.journey-ui', { timeout: 120000 })
await page.waitForFunction(() => document.querySelector('.journey-ui')?.getAttribute('data-experience') === 'CORRIDOR', null, { timeout: 60000 })
await page.waitForTimeout(500)
await page.click(`.jr-timeline button:has-text("${era}")`)
await page.waitForFunction((e) => document.querySelector('.journey-ui')?.getAttribute('data-place') === e && document.querySelector('.journey-ui')?.getAttribute('data-experience') === 'ERA_EXPLORATION', era, { timeout: 60000 })
await page.waitForTimeout(2000)
const out = await page.evaluate(() => {
  const rows = []
  const tri = (m) => {
    const g = m.geometry
    if (!g) return 0
    const n = g.index ? g.index.count : g.attributes.position?.count ?? 0
    const inst = m.isInstancedMesh ? m.count : 1
    return m.isPoints || m.isLine ? 0 : (n / 3) * inst
  }
  const shown = (o) => {
    for (let p = o; p; p = p.parent) if (!p.visible) return false
    return true
  }
  window.__scene.traverse((o) => {
    if (!o.isMesh || !shown(o)) return
    const t = tri(o)
    if (t < 1500) return
    let p = o
    const path = []
    while (p && path.length < 4) {
      path.push(p.name || p.type)
      p = p.parent
    }
    rows.push({ t: Math.round(t), mat: o.material?.type + ' ' + (o.material?.color?.getHexString?.() ?? ''), geo: o.geometry.type, cast: o.castShadow, path: path.join('<') })
  })
  rows.sort((a, b) => b.t - a.t)
  let total = 0
  let casters = 0
  let meshes = 0
  window.__scene.traverse((o) => {
    if (!o.isMesh || !shown(o)) return
    meshes++
    total += tri(o)
    if (o.castShadow) casters += tri(o)
  })
  return { total: Math.round(total), casters: Math.round(casters), meshes, rows: rows.slice(0, 22).map((r) => `${r.t} ${r.cast ? 'C' : '-'} ${r.mat} ${r.geo} ${r.path}`) }
})
console.log(JSON.stringify(out, null, 1))
await browser.close()
