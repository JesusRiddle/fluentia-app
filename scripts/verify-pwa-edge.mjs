import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const base = 'http://127.0.0.1:4173/fluentia-app/'
const browser = await chromium.launch()
try {
  const fresh = await browser.newContext({ offline: true })
  const first = await fresh.newPage()
  await assert.rejects(first.goto(base))
  await fresh.close()
  // Block workers for deterministic network interception; actual SW covered separately.
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  await page.goto(base)
  await page.getByLabel('Buscar tema').fill('saludos')
  const button = page.getByRole('button', { name: /^Flashcards:/ }).first()
  await page.route('**/data/*.json', route => route.fulfill({ status: 503, body: 'unavailable' }))
  await button.click()
  await page.getByRole('alert').filter({ hasText: 'servidor devolvió un error' }).waitFor()
  assert.ok(await page.evaluate(() => navigator.onLine))
  await page.unroute('**/data/*.json')
  let release, started
  const blocked = new Promise(resolve => { release = resolve })
  const requestStarted = new Promise(resolve => { started = resolve })
  await page.route('**/data/*.json', async route => {
    started()
    await blocked
    await route.continue().catch(() => {})
  })
  await page.getByRole('button', { name: 'Reintentar mazo' }).click()
  await requestStarted
  await page.getByLabel('Buscar tema').fill('colores')
  release()
  await page.unroute('**/data/*.json')
  await page.getByRole('button', { name: /^Flashcards:/ }).first().click()
  await page.getByRole('button', { name: '← Regresar', exact: true }).waitFor()
  assert.ok(await page.locator('main .hero-title').textContent().then(text => /color/i.test(text)))
  console.log('First visit offline, HTTP failure despite online flag and stale deck cancellation verified')
} finally { await browser.close() }
