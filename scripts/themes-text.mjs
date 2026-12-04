import { chromium } from 'playwright'
const out = process.argv[2]
const b = await chromium.launch({ headless: true })
const p = await (await b.newContext({ viewport: { width: 1280, height: 860 } })).newPage()
const errs = []
p.on('pageerror', (e) => errs.push(e.message))
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
await p.goto('http://localhost:5173/?nowebgl', { waitUntil: 'load' })
const btns = async () => (await p.locator('button:visible').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean)
for (let step = 0; step < 8; step++) {
  await p.waitForTimeout(1500)
  if (await p.locator('.th-text').count()) break
  const list = await btns()
  console.log('step', step, JSON.stringify(list.slice(0, 14)))
  const pick = p.locator('button:visible', { hasText: /Your Own Story|Votre propre|Gate II|Porte II|Enter|Entrer|Begin|Commencer|Continue|Continuer|Skip/i }).first()
  if (!(await pick.count())) break
  await pick.click()
}
await p.waitForTimeout(1500)
console.log('th-text present:', await p.locator('.th-text').count())
await p.screenshot({ path: `${out}/nowebgl-themes.png`, fullPage: false })
const tabs = p.locator('.th-text [role=tab]')
console.log('tabs:', await tabs.count())
if (await tabs.count() > 2) { await tabs.nth(2).click(); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/nowebgl-themes-tab.png` }) }
console.log('errors:', errs.slice(0, 5))
await b.close()
