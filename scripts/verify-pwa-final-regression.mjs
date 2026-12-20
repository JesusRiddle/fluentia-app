import { openSettings, closeSettings, verifySettingsLayout } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { MODULES } from '../src/data/modules.js'
const base = 'http://127.0.0.1:4173/fluentia-app/'
const unavailable = MODULES.find(module => module.available && module.id === 'a1_saludos_despedidas')
assert.ok(unavailable)
const fixture = JSON.parse(readFileSync('public/data/' + unavailable.file, 'utf8'))
for (const card of fixture.cards) delete card.translations.de
const browser = await chromium.launch()
try {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    window.vibrations = []
    Object.defineProperty(navigator, 'vibrate', { value: pattern => { window.vibrations.push(pattern); return true } })
  })
  await page.route('**/data/' + unavailable.file, route => route.fulfill({ json: fixture }))
  await page.goto(base)
  await page.locator('.brand h1').waitFor()
  const gear = page.getByRole('button', { name: 'Ajustes', exact: true })
  assert.equal(await page.getByRole('region', { name: 'Contenido sin conexión' }).count(), 0)
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Header overflow')
    await verifySettingsLayout(page)
    await page.keyboard.press('Escape')
    await page.getByRole('dialog', { name: 'Ajustes', exact: true }).waitFor({ state: 'hidden' })
    assert.ok(await gear.evaluate(el => document.activeElement === el), 'Focus must return to settings trigger')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  const assertFixedNavigation = async expectedButtons => {
    const nav = page.getByRole('navigation', { name: 'Navegación de tarjetas' })
    await nav.waitFor()
    assert.equal(await nav.getByRole('button').count(), expectedButtons)
    for (const top of [0, 100000]) {
      await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), top)
      const layout = await nav.evaluate(el => ({
        position: getComputedStyle(el).position,
        bottom: el.getBoundingClientRect().bottom,
        top: el.getBoundingClientRect().top,
        contentBottom: el.previousElementSibling?.getBoundingClientRect().bottom,
        viewport: window.innerHeight,
        buttons: [...el.querySelectorAll('button')].map(button => button.getBoundingClientRect().height)
      }))
      assert.equal(layout.position, 'fixed')
      assert.ok(Math.abs(layout.bottom - layout.viewport) <= 1, 'Navigation must stay at the viewport bottom')
      assert.ok(layout.buttons.every(height => height >= 44), 'Navigation buttons need 44px touch targets')
      if (top !== 0) assert.ok(layout.contentBottom <= layout.top, 'The final study controls must scroll above the fixed bar')
    }
  }
  await page.getByLabel('Idioma objetivo').selectOption('de')
  await page.getByLabel('Buscar tema').fill(unavailable.title)
  await page.getByRole('button', { name: 'Flashcards: ' + unavailable.title, exact: true }).click()
  await page.getByRole('heading', { name: 'Idioma no disponible' }).waitFor()
  await page.getByLabel('Idioma objetivo').selectOption('en')
  await page.locator('.flashcard-container').waitFor()
  await assertFixedNavigation(2)
  assert.equal(await page.getByRole('group', { name: 'Orden de tarjetas' }).count(), 0)
  assert.equal(await page.getByText(/^Evocación:/).count(), 0)
  const mark = page.getByRole('button', { name: 'Marcar para repasar' })
  await mark.click()
  const unmark = page.getByRole('button', { name: 'Quitar de para repasar' })
  await unmark.waitFor()
  assert.equal(await unmark.getAttribute('aria-pressed'), 'true')
  await unmark.click()
  await mark.waitFor()
  assert.equal(await mark.getAttribute('aria-pressed'), 'false')
  const countBeforeSettings = await page.locator('.progress-count').textContent()
  await openSettings(page)
  assert.equal(await page.getByRole('region', { name: 'Contenido sin conexión' }).count(), 0)
  await closeSettings(page)
  assert.equal(await page.locator('.progress-count').textContent(), countBeforeSettings)
  await page.getByRole('button', { name: '← Regresar', exact: true }).click()
  await page.unroute('**/data/' + unavailable.file)
  await page.getByRole('button', { name: 'Práctica: ' + unavailable.title, exact: true }).click()
  await assertFixedNavigation(3)
  await page.getByRole('button', { name: '← Regresar', exact: true }).click()
  await page.getByRole('button', { name: 'Palabras y frases', exact: true }).click()
  const search = page.getByRole('searchbox', { name: 'Buscar palabras y frases' })
  await search.fill('hola')
  const result = page.locator('.home-topic').filter({ has: page.getByRole('button', { name: /^Abrir tarjeta:/ }) }).first()
  await result.waitFor()
  const spanish = await result.locator('h4').textContent()
  const translation = await result.locator('.home-card-translation').textContent()
  await result.getByRole('button', { name: /^Abrir tarjeta:/ }).click()
  const card = page.locator('.flashcard-container')
  await card.waitFor()
  assert.equal(await page.locator('.flashcard-front h2').textContent(), spanish)
  await card.focus()
  assert.ok(await card.evaluate(el => document.activeElement === el))
  await card.press('Enter')
  await page.locator('.flashcard-inner.is-flipped').waitFor()
  assert.equal(await page.locator('.flashcard-back h2').textContent(), translation)
  assert.equal(await page.locator('.flashcard-front').getAttribute('aria-hidden'), 'true')
  assert.equal(await page.locator('.flashcard-back').getAttribute('aria-hidden'), 'false')
  await page.getByRole('button', { name: '← Regresar', exact: true }).click()
  assert.equal(await search.inputValue(), 'hola')
  // Advance the browser clock, not the actual device clock, to check deadline and alarm state.
  await page.clock.install()
  const timer = page.getByRole('button', { name: /^Añadir 10 minutos al temporizador/ })
  await timer.click()
  await page.clock.fastForward(600000)
  await page.getByText('¡Tiempo de estudio cumplido!', { exact: true }).waitFor()
  assert.ok(await page.evaluate(() => window.vibrations.some(value => Array.isArray(value) && value.length === 5)))
  await page.clock.fastForward(3000)
  await page.getByText('¡Tiempo de estudio cumplido!', { exact: true }).waitFor({ state: 'detached' })
  assert.ok(await page.evaluate(() => window.vibrations.at(-1) === 0))
  assert.deepEqual(errors, [])
  console.log('Final regression verified: simulated missing German translation, exact global-search card, keyboard focus, fixed mobile navigation in Flashcards and Practice, deadline, alarm state and simulated vibration')
} finally { await browser.close() }
