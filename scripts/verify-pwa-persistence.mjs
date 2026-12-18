import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const base = 'http://127.0.0.1:4173/fluentia-app/'
const profile = mkdtempSync(join(tmpdir(), 'fluentia-profile-'))
let context
try {
  context = await chromium.launchPersistentContext(profile)
  let page = context.pages()[0]
  await page.goto(base)
  await page.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor({ timeout: 30000 })
  await page.getByLabel('Idioma objetivo').selectOption('it')
  await context.close()
  context = await chromium.launchPersistentContext(profile, { offline: true })
  page = context.pages()[0]
  await page.goto(base)
  await page.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor()
  assert.equal(await page.getByLabel('Idioma objetivo').inputValue(), 'it')
  await page.getByLabel('Buscar tema').fill('saludos')
  await page.getByRole('button', { name: /^Flashcards:/ }).first().waitFor()
  await context.setOffline(false)
  const data = await page.evaluate(async () => {
    const response = await fetch('data/a1_saludos_despedidas.json')
    return { ok: response.ok, cards: (await response.json()).cards.length }
  })
  assert.ok(data.ok && data.cards > 0)
  console.log('Persistent browser restart, offline catalog and page fetch after reconnect verified')
} finally {
  await context?.close()
  rmSync(profile, { recursive: true, force: true })
}
