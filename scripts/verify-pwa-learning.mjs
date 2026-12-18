import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const base = 'http://127.0.0.1:4173/fluentia-app/'
const deck = JSON.parse(readFileSync('public/data/a1_saludos_despedidas.json','utf8'))
const browser = await chromium.launch()
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    window.spoken = []
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class { constructor(text) { this.text = text } } })
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices() { return ['es-MX','en-US','fr-FR','it-IT','pt-BR','de-DE'].map(lang => ({ lang, name: lang, voiceURI: lang, localService: true })) },
      cancel() {}, pause() {}, resume() {},
      speak(utterance) { window.spoken.push({ text: utterance.text, lang: utterance.lang }); utterance.onstart?.(); utterance.onend?.() }
    } })
  })
  await page.goto(base)
  await page.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor()
  await page.getByText('Voces y pronunciación', { exact: true }).click()
  await page.getByLabel('Idioma de voz').selectOption('es')
  await page.getByLabel('Voz local').selectOption('0')
  await page.getByText('Voces locales detectadas; el funcionamiento sin internet depende del dispositivo.', { exact: true }).waitFor()
  await page.getByLabel('Voz local').selectOption('')
  await page.getByText('Voces y pronunciación', { exact: true }).click()
  await page.getByLabel('Buscar tema').fill('saludos')
  await page.getByRole('button', { name: /^Flashcards:/ }).first().click()
  const card = page.locator('.flashcard-container')
  await card.waitFor() // Wait for asynchronous verified deck loading before changing language.
  const back = page.getByRole('button', { name: '← Regresar', exact: true })
  const expected = { en:'en-US', fr:'fr-FR', it:'it-IT', pt:'pt-BR', de:'de-DE' }
  for (const [lang, locale] of Object.entries(expected)) {
    await page.getByLabel('Idioma objetivo').selectOption(lang)
    await card.waitFor()
    const count = await page.evaluate(() => window.spoken.length)
    await card.focus()
    await card.press('Enter')
    await page.locator('.flashcard-inner.is-flipped').waitFor()
    assert.equal(await page.locator('.flashcard-back h2').textContent(), deck.cards[0].translations[lang])
    await page.waitForFunction(({ count, locale }) => window.spoken.length > count && window.spoken.at(-1).lang === locale, { count, locale })
    await card.press('Space')
    await page.locator('.flashcard-inner.is-flipped').waitFor({ state: 'detached' })
  }
  await page.getByRole('button', { name: 'Marcar para repasar', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Solo para repasar' }).check()
  assert.match(await page.locator('.progress-count').textContent(), /1\s*\/\s*1/)
  await page.getByRole('checkbox', { name: 'Solo para repasar' }).uncheck()
  await page.getByRole('button', { name: /Siguiente/ }).click()
  assert.match(await page.locator('.progress-count').textContent(), /2\s*\//)
  await back.click()
  await page.getByRole('button', { name: /^Flashcards:/ }).first().click()
  await page.getByRole('button', { name: 'Quitar de para repasar' }).waitFor()
  await back.click()
  await page.getByRole('button', { name: /^Práctica:/ }).first().click()
  await page.locator('.practice-view').waitFor()
  assert.equal(await page.locator('.bubble-option').count(), 4)
  await page.getByRole('button', { name: /Pista/ }).click()
  const highlighted = page.locator('.bubble-option[style]')
  await highlighted.click()
  await page.locator('.bubble-option.correct').waitFor()
  await page.getByRole('button', { name: /Siguiente/ }).click()
  assert.match(await page.locator('.progress-count').textContent(), /2\s*\//)
  await back.click()
  await page.getByRole('button', { name: 'Cambiar tema claro u oscuro' }).click()
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
  await page.reload()
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
  assert.equal(await page.getByLabel('Idioma objetivo').inputValue(), 'de')
  await page.getByRole('button', { name: /^Añadir 10 minutos al temporizador/ }).click()
  const timer = page.locator('.study-timer-btn')
  await page.locator('.study-timer-btn.is-running').waitFor()
  await timer.press('Delete')
  await page.getByRole('dialog').getByRole('button', { name: 'No', exact: true }).click()
  await page.locator('.study-timer-btn.is-running').waitFor()
  await timer.press('Delete')
  await page.getByRole('dialog').getByRole('button', { name: 'Sí', exact: true }).click()
  await page.locator('.study-timer-btn.is-running').waitFor({ state: 'detached' })
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow at ' + width)
  }
  assert.deepEqual(errors, [])
  console.log('Learning regression verified: five languages, keyboard flip, simulated TTS, review persistence, practice, theme, timer controls and responsive home')
} finally { await browser.close() }
