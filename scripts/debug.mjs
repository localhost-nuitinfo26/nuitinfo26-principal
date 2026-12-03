import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('console', (m) => console.log(`[${m.type()}] ${m.text().slice(0, 400)}`))
page.on('pageerror', (e) => console.log(`[pageerror] ${e.message}`))
await page.goto(process.argv[2], { waitUntil: 'load' })
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(4000)
  const s = await page.evaluate(() => ({ text: document.querySelector('.loading-text')?.textContent, step: document.querySelector('.loading-step')?.textContent, canvas: !!document.querySelector('canvas'), btn: document.querySelector('.enter-btn')?.className }))
  console.log(JSON.stringify(s))
}
await page.screenshot({ path: process.argv[3] })
await browser.close()
