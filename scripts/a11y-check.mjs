import { chromium } from 'playwright'
const out = process.argv[2]
const base = 'http://localhost:4173/'
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const log = (...a) => console.log(...a)

// 1. Arabic / RTL, mobile
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const p = await ctx.newPage()
  await p.goto(base + '?lang=ar', { waitUntil: 'load' })
  await p.waitForSelector('.enter-btn.is-on', { timeout: 120000 })
  await p.waitForTimeout(2000)
  log('ar dir/lang:', await p.evaluate(() => [document.documentElement.dir, document.documentElement.lang, document.title]))
  await p.screenshot({ path: `${out}/ar-mobile.png` })
  await ctx.close()
}
// 2. Reduced motion + keyboard navigation, desktop
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  const t0 = Date.now()
  await p.goto(base, { waitUntil: 'load' })
  await p.waitForSelector('.enter-btn.is-on', { timeout: 120000 })
  log('reduced: ready after ms', Date.now() - t0, 'motion attr', await p.evaluate(() => document.documentElement.dataset.motion))
  const order = []
  for (let i = 0; i < 9; i++) {
    await p.keyboard.press('Tab')
    order.push(await p.evaluate(() => { const a = document.activeElement; return `${a.tagName}${a.getAttribute('aria-label') ? '[' + a.getAttribute('aria-label') + ']' : ''}:${(a.textContent || '').trim().slice(0, 24)}` }))
  }
  log('tab order:', order.join(' | '))
  // open accessibility panel with keyboard
  await p.focus('button[aria-controls]')
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
  log('panel open:', await p.evaluate(() => !document.querySelector('.a11y-panel').hidden), 'focused:', await p.evaluate(() => document.activeElement.getAttribute('role')))
  await p.keyboard.press('Space') // toggles reduce motion off/on
  await p.keyboard.press('Tab')
  await p.keyboard.press('Space') // high contrast on
  await p.waitForTimeout(300)
  await p.screenshot({ path: `${out}/a11y-panel.png` })
  await p.keyboard.press('Escape')
  log('after esc, panel hidden:', await p.evaluate(() => document.querySelector('.a11y-panel').hidden), 'contrast:', await p.evaluate(() => document.documentElement.dataset.contrast))
  await p.focus('.enter-btn')
  await p.waitForTimeout(800)
  await p.screenshot({ path: `${out}/focus-cta-contrast.png` })
  await p.keyboard.press('Enter')
  await p.waitForSelector('.entered', { timeout: 20000 })
  log('entered via keyboard; focus on:', await p.evaluate(() => document.activeElement.textContent))
  await p.keyboard.press('Enter')
  await p.waitForTimeout(1500)
  log('returned; phase overlay present:', await p.evaluate(() => !!document.querySelector('.enter-btn.is-on')), 'focus:', await p.evaluate(() => document.activeElement.className))
  log('errors:', errs)
  await ctx.close()
}
// 3. No WebGL fallback
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(base + '?nowebgl', { waitUntil: 'load' })
  await p.waitForSelector('.enter-btn.is-on', { timeout: 60000 })
  await p.waitForTimeout(1200)
  await p.screenshot({ path: `${out}/fallback.png` })
  await p.click('.enter-btn')
  await p.waitForSelector('.entered', { timeout: 20000 })
  log('fallback entrance works')
  await ctx.close()
}
await browser.close()
