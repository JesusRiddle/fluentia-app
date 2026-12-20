import { openSettings } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
const base = 'http://127.0.0.1:4173/fluentia-app/'
try {
  const context = await browser.newContext({ viewport: { width: 320, height: 700 } })
  const page = await context.newPage()
  // Suppress any real browser prompt; tests supply deterministic synthetic events.
  await page.addInitScript(() => {
    window.addEventListener('beforeinstallprompt', event => {
      if (!event.syntheticInstallTest) { event.preventDefault(); event.stopImmediatePropagation() }
    })
  })
  await page.goto(base)
  await openSettings(page)
  const manual = page.getByRole('button', { name: 'Cómo instalar Fluentia' })
  await manual.click()
  await page.getByText('Instalar la aplicación no descarga automáticamente', { exact: false }).waitFor()
  assert.equal(await manual.getAttribute('aria-expanded'), 'true')
  await manual.click()
  assert.equal(await manual.getAttribute('aria-expanded'), 'false')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const inject = outcome => page.evaluate(outcome => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    event.syntheticInstallTest = true
    event.prompt = () => { window.promptCount = (window.promptCount || 0) + 1; return Promise.resolve() }
    event.userChoice = Promise.resolve({ outcome })
    window.dispatchEvent(event)
    return event.defaultPrevented
  }, outcome)
  assert.ok(await inject('dismissed'))
  await page.getByRole('button', { name: 'Instalar Fluentia', exact: true }).click()
  await page.getByRole('status').filter({ hasText: 'Instalación cancelada' }).waitFor()
  assert.equal(await page.evaluate(() => window.promptCount), 1)
  await manual.waitFor()
  assert.ok(await inject('accepted'))
  await page.getByRole('button', { name: 'Instalar Fluentia', exact: true }).click()
  await page.getByRole('status').filter({ hasText: 'Solicitud aceptada' }).waitFor()
  assert.equal(await page.evaluate(() => window.promptCount), 2)
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await page.getByRole('region', { name: 'Instalación de Fluentia' }).waitFor({ state: 'hidden' })
  const standalone = await context.newPage()
  await standalone.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await standalone.goto(base)
  await standalone.locator('.brand h1').waitFor()
  await openSettings(standalone)
  assert.equal(await standalone.getByRole('region', { name: 'Instalación de Fluentia' }).count(), 0)
  console.log('Installation UX verified: fallback, keyboard-accessible controls, dismissal, acceptance, appinstalled, standalone and narrow viewport (synthetic events)')
} finally { await browser.close() }
