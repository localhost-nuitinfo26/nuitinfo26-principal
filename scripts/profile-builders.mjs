// Times the atrium's procedural asset builders in a real browser (dev server).
import { chromium } from 'playwright'
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const p = await b.newPage()
await p.goto(process.argv[2] ?? 'http://localhost:5180/', { waitUntil: 'load' })
await p.waitForTimeout(3000)
const r = await p.evaluate(async () => {
  const T = await import('/src/atrium/textures.ts')
  const E = await import('/src/atrium/earth.ts')
  const M = await import('/src/atrium/materials.ts')
  const N = await import('/src/atrium/nour/body.ts')
  const H = await import('/src/atrium/nour/hologram.ts')
  const out = {}
  const time = (k, f) => {
    const t = performance.now()
    f()
    out[k] = Math.round(performance.now() - t)
  }
  time('floor1024', () => T.floorTextures(1024))
  time('floor2048', () => T.floorTextures(2048))
  time('inlay2048', () => T.inlayTexture(2048))
  time('band4096', () => T.bandTextures(4096))
  time('landMask', () => E.landMask(1024))
  time('materials', () => M.createAtriumMaterials(1024))
  time('nour', () => N.buildNour(H.createHoloShared(0, 1.8)))
  time('text', () => T.textTexture('I  ·  THE GUIDED JOURNEY', { size: 110 }))
  return out
})
console.log(JSON.stringify(r))
await b.close()
