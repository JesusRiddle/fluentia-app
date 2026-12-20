import { openSettings } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const base = 'http://127.0.0.1:4173/fluentia-app/'
const browser = await chromium.launch()
try {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(base)
  await openSettings(page)
  await page.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor()
  // Chromium DevTools allows an actual per-origin quota override.
  const cdp = await context.newCDPSession(page)
  const origin = new URL(base).origin
  await page.evaluate(async () => {
    await (await caches.open('other-project-test')).put('/sentinel', new Response('keep'))
    for (const key of await caches.keys()) if (key.startsWith('fluentia-app-')) await caches.delete(key)
    window.dispatchEvent(new Event('focus'))
  })
  await page.getByText('Almacenamiento offline no verificado', { exact: true }).waitFor()
  await cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: 1 })
  const failed = await page.evaluate(async () => {
    try {
      await (await caches.open('quota-probe')).put('/probe', new Response('x'.repeat(1024)))
      return false
    } catch (error) { return error.name === 'QuotaExceededError' }
  })
  assert.ok(failed, 'Quota override must cause real Cache Storage write failure')
  await page.getByRole('button', { name: 'Reparar aplicación offline' }).click()
  await page.getByText('No se pudo reparar esta versión.', { exact: false }).waitFor({ timeout: 35000 })
  await page.getByText('Almacenamiento offline no verificado', { exact: true }).waitFor()
  assert.equal(await page.evaluate(async () => (await (await caches.open('other-project-test')).match('/sentinel')).text()), 'keep')
  await cdp.send('Storage.overrideQuotaForOrigin', { origin })
  await page.getByRole('button', { name: 'Reparar aplicación offline' }).click()
  await page.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor({ timeout: 35000 })
  await context.setOffline(true)
  await page.reload()
  await page.locator('.brand h1').waitFor()
  console.log('Quota verified: actual write failure, no false ready status, foreign cache preserved and repair after quota restored')
} finally { await browser.close() }
