import { openSettings, closeSettings } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { resolve, extname } from 'node:path'

const candidate = resolve('dist')
const legacy = resolve(process.argv[2] || 'rollback-baseline')
const prefix = '/fluentia-app/'
const retirement = "self.addEventListener('activate', event => { event.waitUntil(self.registration.unregister()); });"
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml' }
let root = candidate
const server = createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname
  if (!pathname.startsWith(prefix)) return res.writeHead(404).end()
  const relative = pathname.slice(prefix.length) || 'index.html'
  const path = resolve(root, relative)
  if (!path.startsWith(root + '/')) return res.writeHead(404).end()
  try {
    const bytes = root === legacy && relative === 'sw.js' ? retirement : readFileSync(path)
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control':'no-store' })
    res.end(bytes)
  } catch { res.writeHead(404).end() }
})
let browser
try {
  const legacyScript = readFileSync(resolve(legacy, 'index.html'), 'utf8').match(/src="([^"]+\.js)"/)[1]
  const candidateScript = readFileSync(resolve(candidate, 'index.html'), 'utf8').match(/src="([^"]+\.js)"/)[1]
  assert.notEqual(candidateScript, legacyScript)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port + prefix
  browser = await chromium.launch()
  const context = await browser.newContext()
  let page = await context.newPage()
  const shell = () => page.getByText('Aplicación base disponible sin conexión', { exact:true }).waitFor({ timeout:30000 })
  const content = () => page.getByRole('region', { name:'Contenido sin conexión' })
  const ready = () => content().getByText('Contenido disponible sin conexión', { exact:true }).waitFor({ timeout:60000 })
  const openMode = async mode => {
    await page.getByLabel('Buscar tema').fill('saludos')
    await page.getByRole('button', { name:new RegExp('^' + mode + ':') }).first().click()
  }
  const back = () => page.getByRole('button', { name:'← Regresar', exact:true }).click()
  const snapshot = () => page.evaluate(async () => {
    const rows = (name, store) => new Promise((resolve, reject) => {
      const req = indexedDB.open(name)
      req.onerror = () => reject(req.error)
      req.onsuccess = () => {
        const db = req.result
        try {
          const tx = db.transaction(store, 'readonly')
          const read = tx.objectStore(store).getAll()
          tx.oncomplete = () => { db.close(); resolve(read.result) }
          tx.onabort = () => { db.close(); reject(tx.error) }
        } catch (error) { db.close(); reject(error) }
      }
    })
    const metadata = await rows('fluentia-app-content-v1', 'records')
    const pointer = metadata.find(record => record.kind === 'pointer')
    return {
      progress: await rows('fluentia-app-learning', 'progress'),
      settings: localStorage.getItem('fluentia_settings_v1'),
      language: localStorage.getItem('fluentia_target_lang'),
      marks: localStorage.getItem('fluentia:review-cards:v1'),
      metadata,
      packageKeys: pointer ? (await (await caches.open(pointer.cacheName)).keys()).map(request => request.url).sort() : [],
      foreign: await (await (await caches.open('other-project-test')).match('/sentinel')).text()
    }
  })
  await page.goto(base)
  await openSettings(page)
  await shell()
  await closeSettings(page)
  await page.getByLabel('Idioma objetivo').selectOption('de')
  await page.getByRole('button', { name:'Cambiar tema claro u oscuro' }).click()
  await openSettings(page)
  await content().getByRole('button', { name:'Descargar contenido', exact:true }).click()
  await ready()
  await closeSettings(page)
  await openMode('Flashcards')
  await page.getByRole('button', { name:'Marcar para repasar' }).click()
  await page.locator('.flashcard-container').press('Enter')
  await page.getByRole('button', { name:'La recordé', exact:true }).click()
  await page.getByText('La recordé · Guardado', { exact:true }).waitFor()
  await page.evaluate(async () => (await caches.open('other-project-test')).put('/sentinel', new Response('keep')))
  const before = await snapshot()
  assert.equal(before.progress.length, 1)
  assert.equal(before.language, 'de')
  assert.ok(before.packageKeys.length > 0 && before.marks)
  // Actual old deployment bytes plus the proposed retirement worker.
  root = legacy
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update())
  await openSettings(page)
  await page.getByText('Nueva versión disponible.', { exact:true }).waitFor({ timeout:30000 })
  await page.close()
  let retired = false
  for (let i = 0; i < 20; i++) {
    await new Promise(resolve => setTimeout(resolve, 500))
    page = await context.newPage()
    await page.goto(base)
    const unregistered = await page.evaluate(async () => !navigator.serviceWorker.controller && !(await navigator.serviceWorker.getRegistration()))
    if (unregistered && await page.locator('script[src="' + legacyScript + '"]').count()) { retired = true; break }
    await page.close()
  }
  assert.ok(retired, 'Retirement must leave legacy web without a registration or controller')
  assert.equal(await page.getByLabel('Idioma objetivo').inputValue(), 'de')
  await openMode('Flashcards')
  await page.getByRole('button', { name:'Quitar de para repasar' }).waitFor()
  await back()
  await openMode('Práctica')
  await page.locator('.practice-view').waitFor()
  assert.deepEqual(await snapshot(), before, 'Legacy rollback must preserve confirmed progress, preferences and content')
  // Reinstall the candidate from the same origin and verify the retained package.
  root = candidate
  await page.close()
  page = await context.newPage()
  await page.goto(base)
  await openSettings(page)
  await shell()
  await ready()
  assert.ok(await page.locator('script[src="' + candidateScript + '"]').count())
  assert.deepEqual(await snapshot(), before, 'Reinstall must preserve confirmed progress, preferences and content')
  console.log('Rollback verified: exact legacy web, natural worker retirement, textual study, preserved IDB/preferences/package and candidate reinstall')
} finally {
  await browser?.close()
  server.close()
}
