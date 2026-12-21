import { openSettings, closeSettings } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { prepareSpeechText } from '../src/utils/prepareSpeechText.js'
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
    window.localVoicesAvailable = true
    window.screenLocks = 0
    window.wakeLockDenied = false
    window.wakeLockDenials = 0
    Object.defineProperty(navigator, 'wakeLock', { value: {
      async request(type) {
        if (type !== 'screen' || window.wakeLockDenied) {
          window.wakeLockDenials++
          throw new DOMException('Denied', 'NotAllowedError')
        }
        const lock = new EventTarget()
        lock.released = false
        window.screenLocks++
        lock.release = async () => {
          if (lock.released) return
          lock.released = true
          window.screenLocks--
          lock.dispatchEvent(new Event('release'))
        }
        return lock
      }
    } })
    window.readHandsFreeCheckpoint = () => new Promise((resolve, reject) => {
      const request = indexedDB.open('fluentia-app-learning')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('sessions', 'readonly')
        const read = tx.objectStore('sessions').get(['a1_saludos_despedidas', 'de', 'hands-free'])
        tx.oncomplete = () => { db.close(); resolve(read.result) }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class { constructor(text) { this.text = text } } })
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices() { return !window.localVoicesAvailable ? [] : ['es-MX','en-US','fr-FR','it-IT','pt-BR','de-DE'].map(lang => ({ lang, name: lang, voiceURI: lang, localService: true })) },
      cancel() {}, pause() {}, resume() {},
      speak(utterance) { window.spoken.push({ text: utterance.text, lang: utterance.lang, at: performance.now() }); utterance.onstart?.(); utterance.onend?.() }
    } })
  })
  await page.goto(base)
  await openSettings(page)
  await page.getByText('App lista para abrir sin internet', { exact: true }).waitFor()
  await page.getByRole('heading', { name: 'Voces y pronunciación' }).waitFor()
  await page.getByLabel('Idioma', { exact: true }).selectOption('es')
  await page.getByLabel('Voz', { exact: true }).selectOption('0')
  await page.getByText('Voz local detectada', { exact: true }).waitFor()
  await page.getByLabel('Voz', { exact: true }).selectOption('')
  // Touching inside does not dismiss; the actual backdrop does.
  await page.getByRole('heading', { name: 'Ajustes', exact: true }).click()
  assert.ok(await page.getByRole('dialog', { name: 'Ajustes', exact: true }).isVisible())
  await page.mouse.click(1, 1)
  await page.getByRole('dialog', { name: 'Ajustes', exact: true }).waitFor({ state: 'hidden' })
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
  // With Auto-Play on, the example follows natural completion of the word after one second.
  const autoCount = await page.evaluate(() => window.spoken.length)
  await card.press('Enter')
  await page.waitForFunction(count => window.spoken.length >= count + 2, autoCount)
  const pair = await page.evaluate(count => window.spoken.slice(count, count + 2), autoCount)
  assert.deepEqual(pair.map(item => item.text), [
    prepareSpeechText(deck.cards[0].translations.de), prepareSpeechText(deck.cards[0].examples.de.text)
  ])
  assert.ok(pair[1].at - pair[0].at >= 990, 'Example must wait one second after word completion')
  await card.press('Space')
  // Navigating away, switching Auto-Play off, and manual audio must not queue stale examples.
  let count = await page.evaluate(() => window.spoken.length)
  await card.press('Enter')
  await page.waitForFunction(n => window.spoken.length === n + 1, count)
  await page.getByRole('button', { name: /Siguiente/ }).click()
  await page.waitForTimeout(1100)
  assert.equal(await page.evaluate(() => window.spoken.length), count + 1)
  await page.getByRole('button', { name: /Anterior/ }).click()
  count = await page.evaluate(() => window.spoken.length)
  await card.press('Enter')
  await page.waitForFunction(n => window.spoken.length === n + 1, count)
  await page.getByRole('checkbox', { name: 'Auto-Play' }).uncheck()
  await page.waitForTimeout(1100)
  assert.equal(await page.evaluate(() => window.spoken.length), count + 1)
  await page.getByRole('button', { name: 'Escuchar pronunciación' }).click()
  await page.waitForTimeout(1100)
  assert.equal(await page.evaluate(() => window.spoken.length), count + 2)
  await card.press('Space')
  await page.getByRole('checkbox', { name: 'Auto-Play' }).check()
  // Both tabs start from the same review snapshot; subsequent marks must merge.
  const another = await context.newPage()
  await another.goto(base)
  await another.getByLabel('Buscar tema').fill('saludos')
  await another.getByRole('button', { name: /^Flashcards:/ }).first().click()
  await another.locator('.flashcard-container').waitFor()
  await another.getByRole('button', { name: /Siguiente/ }).click()
  await another.getByRole('button', { name: 'Marcar para repasar', exact: true }).click()
  await another.close()
  await page.bringToFront()
  await page.getByRole('button', { name: 'Marcar para repasar', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Solo para repasar' }).check()
  assert.match(await page.locator('.progress-count').textContent(), /1\s*\/\s*2/)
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
  await page.getByLabel('Buscar tema').fill('saludos')
  await page.getByRole('button', { name: /^Manos libres:/ }).first().click()
  await page.getByRole('heading', { name: 'Manos libres' }).waitFor()
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Hands-free horizontal overflow at ' + width)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.getByLabel('Pausa para recordar (segundos)').inputValue(), '3')
  await page.getByLabel('Pausa para recordar (segundos)').fill('0')
  await page.getByLabel('Pausa entre tarjetas (segundos)').fill('0')
  assert.equal(await page.getByLabel('Pausa para recordar (segundos)').inputValue(), '0')
  assert.equal(await page.getByLabel('Pausa entre tarjetas (segundos)').inputValue(), '0')
  await page.bringToFront()
  await page.waitForFunction(() => !document.hidden)
  const beforeHandsFree = await page.evaluate(() => window.spoken.length)
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  // F6: even with both pauses set to zero, the same deck repeats until the deadline.
  await page.getByRole('status').filter({ hasText: 'Reproduciendo' }).waitFor()
  await page.waitForFunction(() => window.screenLocks === 1)
  const elapsed = page.getByRole('progressbar', { name: 'Avance del tiempo de sesión' })
  const roundProgress = page.getByRole('progressbar', { name: 'Avance de la ronda' })
  await elapsed.waitFor()
  await roundProgress.waitFor()
  assert.equal(await elapsed.getAttribute('max'), '600000')
  assert.equal(await page.getByLabel('Pausa para recordar (segundos)').count(), 0, 'Playback should show a compact summary instead of disabled inputs')
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Active hands-free horizontal overflow at ' + width)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  // The round counter should advance and the time bar should reflect elapsed wall time.
  try {
    await page.waitForFunction(() => Number(document.querySelector('.hands-free-metrics > div:last-child strong')?.textContent) >= 2)
    assert.ok(Number(await elapsed.getAttribute('value')) > 0)
    assert.ok(await roundProgress.evaluate(el => el.value >= 0 && el.value <= el.max))
  } catch (error) {
    console.error('Hands-free diagnostic:', await page.locator('.hands-free-view').innerText(),
      await page.evaluate(() => ({ hidden: document.hidden, spoken: window.spoken.length, last: window.spoken.at(-1) })), errors)
    throw error
  }
  await page.getByRole('button', { name: 'Detener', exact: true }).click()
  await page.getByRole('status').filter({ hasText: 'Sesión terminada' }).waitFor()
  await page.waitForFunction(() => window.screenLocks === 0)
  const played = await page.evaluate(count => window.spoken.slice(count), beforeHandsFree)
  assert.deepEqual(played.slice(0, 2).map(item => item.lang), ['es-MX', 'de-DE'])
  await page.getByLabel('Pausa para recordar (segundos)').fill('60')
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await page.waitForFunction(() => window.screenLocks === 1)
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  await page.getByRole('status').filter({ hasText: 'En pausa' }).waitFor()
  await page.waitForFunction(() => window.screenLocks === 0)
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await page.waitForFunction(() => window.screenLocks === 1)
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')))
  await page.getByRole('status').filter({ hasText: 'En pausa' }).waitFor()
  await page.getByRole('button', { name: 'Detener', exact: true }).click()
  await page.waitForFunction(() => window.screenLocks === 0)
  // F7: recover a committed boundary through the actual UI, without resetting the deadline.
  const waitForCheckpoint = async predicate => {
    const timeout = Date.now() + 10000
    let record
    do {
      record = await page.evaluate(() => window.readHandsFreeCheckpoint())
      if (predicate(record)) return record
      await new Promise(resolve => setTimeout(resolve, 50))
    } while (Date.now() < timeout)
    throw new Error('Checkpoint did not reach expected state: ' + JSON.stringify(record))
  }
  await waitForCheckpoint(record => !record)
  await page.getByLabel('Pausa para recordar (segundos)').fill('0')
  await page.getByLabel('Pausa entre tarjetas (segundos)').fill('60')
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  const saved = await waitForCheckpoint(record => record?.cardIds?.length > 1 && record.nextCardId !== record.cardIds[0])
  const revisit = async () => {
    await page.getByRole('button', { name: 'Volver', exact: true }).click()
    await page.getByLabel('Buscar tema').fill('saludos')
    await page.getByRole('button', { name: /^Manos libres:/ }).first().click()
    await page.getByRole('heading', { name: 'Manos libres' }).waitFor()
  }
  await page.waitForFunction(() => window.screenLocks === 1)
  const beforeRecovery = await page.evaluate(() => window.spoken.length)
  await revisit()
  await page.waitForFunction(() => window.screenLocks === 0)
  await page.getByRole('button', { name: 'Recuperar sesión', exact: true }).click()
  await page.getByRole('button', { name: 'Continuar sesión recuperada', exact: true }).waitFor()
  const claimed = await page.evaluate(() => window.readHandsFreeCheckpoint())
  assert.notEqual(claimed.sessionId, saved.sessionId)
  assert.equal(claimed.deadline, saved.deadline)
  assert.equal(claimed.nextCardId, saved.nextCardId)
  assert.equal(claimed.round, saved.round)
  assert.equal(await page.evaluate(() => window.spoken.length), beforeRecovery, 'Recovery must not autoplay')
  await page.getByRole('button', { name: 'Continuar sesión recuperada', exact: true }).click()
  await page.waitForFunction(count => window.spoken.length > count, beforeRecovery)
  const resumed = await page.evaluate(count => window.spoken[count], beforeRecovery)
  assert.equal(resumed.lang, 'es-MX')
  assert.equal(resumed.text, prepareSpeechText(deck.cards.find(card => card.id === saved.nextCardId).es.trim()))
  await page.getByRole('button', { name: 'Detener', exact: true }).click()
  await waitForCheckpoint(record => !record)
  await revisit()
  assert.equal(await page.getByRole('region', { name: 'Recuperar sesión' }).count(), 0)
  // A prepared recovery can be claimed again before its user presses Continue.
  await page.getByLabel('Pausa para recordar (segundos)').fill('60')
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await waitForCheckpoint(record => Boolean(record))
  await revisit()
  await page.getByRole('button', { name: 'Recuperar sesión', exact: true }).click()
  await page.getByRole('button', { name: 'Continuar sesión recuperada', exact: true }).waitFor()
  const prepared = await page.evaluate(() => window.readHandsFreeCheckpoint())
  const claimant = await context.newPage()
  await claimant.goto(base)
  await claimant.getByLabel('Buscar tema').fill('saludos')
  await claimant.getByRole('button', { name: /^Manos libres:/ }).first().click()
  await claimant.getByRole('button', { name: 'Recuperar sesión', exact: true }).click()
  await claimant.getByRole('button', { name: 'Continuar sesión recuperada', exact: true }).waitFor()
  const replacement = await waitForCheckpoint(record => record && record.sessionId !== prepared.sessionId)
  await claimant.close()
  await page.bringToFront()
  await page.waitForFunction(() => !document.hidden)
  await page.getByRole('button', { name: 'Continuar sesión recuperada', exact: true }).click()
  await page.getByText('Otra sesión sustituyó esta sesión. Se detuvo el audio.', { exact: true }).waitFor()
  await page.getByRole('status').filter({ hasText: 'Sesión terminada' }).waitFor()
  await page.waitForFunction(() => window.screenLocks === 0)
  assert.deepEqual(await page.evaluate(() => window.readHandsFreeCheckpoint()), replacement)
  await revisit()
  await page.getByRole('button', { name: 'Descartar sesión', exact: true }).click()
  await waitForCheckpoint(record => !record)
  // A denied screen lock never blocks audio, persistence or discard.
  await page.evaluate(() => { window.wakeLockDenied = true })
  // Explicit discard of another persisted checkpoint also removes only that session.
  await page.getByLabel('Pausa para recordar (segundos)').fill('60')
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await waitForCheckpoint(record => Boolean(record))
  await page.getByRole('status').filter({ hasText: 'Reproduciendo' }).waitFor()
  await page.waitForFunction(() => window.wakeLockDenials === 1)
  await page.getByText('Mantén la pantalla encendida si el dispositivo no lo permite automáticamente.', { exact: true }).waitFor()
  assert.equal(await page.evaluate(() => window.screenLocks), 0)
  await revisit()
  await page.getByRole('button', { name: 'Descartar sesión', exact: true }).click()
  await waitForCheckpoint(record => !record)
  assert.equal(await page.getByRole('region', { name: 'Recuperar sesión' }).count(), 0)
  await page.evaluate(() => { window.localVoicesAvailable = false })
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click()
  await page.getByRole('status').filter({ hasText: 'No se pudo continuar el audio' }).waitFor()
  await page.getByRole('button', { name: 'Ir a Flashcards' }).click()
  await page.locator('.flashcard-container').waitFor()
  await page.getByRole('button', { name: 'Quitar de para repasar' }).waitFor()
  await back.click()
  await page.getByLabel('Buscar tema').fill('saludos')
  await page.getByRole('button', { name: /^Práctica:/ }).first().click()
  await page.locator('.practice-view').waitFor()
  await back.click()
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow at ' + width)
  }
  // A second tab can remove other marks while the first tab's filtered list is open.
  await page.getByLabel('Buscar tema').fill('saludos')
  await page.getByRole('button', { name: /^Flashcards:/ }).first().click()
  await page.locator('.flashcard-container').waitFor()
  await page.getByRole('checkbox', { name: 'Solo para repasar' }).check()
  assert.match(await page.locator('.progress-count').textContent(), /1\s*\/\s*2/)
  const marksTab = await context.newPage()
  await marksTab.goto(base)
  await marksTab.evaluate(({ key, id }) => {
    const storageKey = 'fluentia:review-cards:v1'
    const marks = JSON.parse(localStorage.getItem(storageKey) || '{}')
    marks[key] = [id]
    localStorage.setItem(storageKey, JSON.stringify(marks))
  }, { key: JSON.stringify([deck.level || 'A1', deck.module || '', 'de']), id: String(deck.cards[0].id) })
  await marksTab.close()
  await page.bringToFront()
  await page.getByRole('button', { name: 'Quitar de para repasar' }).click()
  assert.equal(await page.getByRole('checkbox', { name: 'Solo para repasar' }).isChecked(), false)
  await page.locator('.flashcard-container').waitFor()
  assert.deepEqual(errors, [])
  console.log('Learning regression verified: five languages, keyboard flip, simulated TTS, review persistence, practice, theme, timer controls and responsive home')
} finally { await browser.close() }
