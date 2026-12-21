import { openSettings, closeSettings } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readPrecache, verifyContentDescriptor } from './content-build.mjs'

const folder = mkdtempSync(join(tmpdir(), 'fluentia-content-update-'))
const first = resolve('dist'), second = join(folder, 'dist')
const { descriptor: old } = await verifyContentDescriptor(readPrecache())
const deck = old.resources.find(entry => entry.type === 'deck')
const original = readFileSync(join(first, deck.path), 'utf8')
const prefix = '/fluentia-app/', dbName = 'fluentia-app-content-v1'
let browser, server
try {
  for (const path of ['src', 'scripts', 'public', 'index.html', 'vite.config.js', 'package.json', 'package-lock.json']) {
    cpSync(path, join(folder, path), { recursive: true })
  }
  symlinkSync(resolve('node_modules'), join(folder, 'node_modules'), 'dir')
  const changed = JSON.parse(original)
  changed.cards[0].es += ' (fixture B)'
  writeFileSync(join(folder, 'public', deck.path), JSON.stringify(changed) + '\n')
  assert.equal(spawnSync('npm', ['run', 'build'], { cwd: folder, stdio: 'inherit' }).status, 0)
  const fixture = pathToFileURL(folder + '/')
  const { descriptor: next } = await verifyContentDescriptor(readPrecache(fixture), fixture)
  assert.notEqual(next.contentId, old.contentId)
  assert.notEqual(next.bundlePath, old.bundlePath)
  assert.notEqual(next.resources.find(entry => entry.path === deck.path).sha256, deck.sha256)
  for (const index of old.resources.filter(entry => entry.type === 'index')) {
    assert.notEqual(next.resources.find(entry => entry.language === index.language).path, index.path)
  }
  let root = first, failInstall = false, failPayload = false, hits = 0
  const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml' }
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    if (!path.startsWith(prefix)) return res.writeHead(404).end()
    const relative = path.slice(prefix.length) || 'index.html'
    const file = resolve(root, relative)
    if (!file.startsWith(root + '/') || (failInstall && relative.startsWith('assets/') && relative.endsWith('.js'))) return res.writeHead(503).end()
    if (relative === deck.path) {
      hits++
      if (failPayload) return res.writeHead(503).end()
    }
    try { res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(readFileSync(file)) }
    catch { res.writeHead(404).end() }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port + prefix
  browser = await chromium.launch()
  const context = await browser.newContext()
  const get = (tab, text) => tab.getByRole('region', { name: 'Contenido sin conexión' }).getByText(text, { exact: true })
  const state = (tab, text) => get(tab, text).waitFor({ timeout: 60000 })
  const ready = tab => state(tab, 'Contenido descargado')
  const shell = tab => tab.getByText('App lista para abrir sin internet', { exact: true }).waitFor({ timeout: 30000 })
  const button = (tab, text) => tab.getByRole('region', { name: 'Contenido sin conexión' }).getByRole('button', { name: text, exact: true })
  const open = async () => { const tab = await context.newPage(); await tab.goto(base); await openSettings(tab); await shell(tab); return tab }
  const read = (tab, path, bundlePath) => tab.evaluate(async ({ path, bundlePath }) => {
    const response = await fetch(new URL(path, location.href), { cache: 'no-store', headers: { 'X-Fluentia-Bundle': bundlePath } })
    return { status: response.status, version: response.headers.get('X-Fluentia-Content'), body: await response.text() }
  }, { path, bundlePath })
  const records = tab => tab.evaluate(name => new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result, tx = db.transaction('records', 'readonly'), all = tx.objectStore('records').getAll()
      tx.oncomplete = () => { db.close(); resolve(all.result) }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }), dbName)
  const pointer = async (tab, id) => (await records(tab)).find(record => record.key === 'published:' + id)
  const has = (tab, name) => tab.evaluate(name => caches.has(name), name)
  const a = await open()
  await button(a, 'Descargar contenido').click()
  await ready(a)
  const previous = await pointer(a, old.contentId)
  assert.ok(previous)
  const b = await open()
  await ready(b)
  await closeSettings(a)
  await a.getByLabel('Idioma objetivo').selectOption('fr')
  await a.getByLabel('Buscar tema').fill('saludos')
  await a.getByRole('button', { name: /^Flashcards:/ }).first().click()
  await a.getByRole('button', { name: /^Añadir 10 minutos al temporizador/ }).click()
  await a.locator('.study-timer-btn.is-running').waitFor()
  await a.evaluate(async () => {
    localStorage.setItem('fluentia:review-cards:v1', '{"fixture":["1"]}')
    await (await caches.open('other-project-test')).put('/sentinel', new Response('keep'))
  })
  root = second
  failInstall = true
  await a.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update())
  await openSettings(a)
  await a.getByText('No se pudo actualizar.', { exact: false }).waitFor({ timeout: 30000 })
  const before = hits
  assert.deepEqual(await read(b, deck.path, old.bundlePath), { status: 200, version: old.contentId, body: original })
  assert.equal(hits, before, 'Old page read newer network deck instead of its published version')
  failInstall = false
  await a.getByRole('button', { name: 'Buscar actualizaciones' }).click()
  await a.getByText('Nueva versión disponible.', { exact: true }).waitFor({ timeout: 30000 })
  await b.getByText('Nueva versión disponible.', { exact: true }).waitFor()
  await a.getByRole('button', { name: 'Ver cambios' }).click()
  await a.getByRole('button', { name: 'Ocultar cambios' }).waitFor()
  await a.getByRole('button', { name: 'Ocultar cambios' }).click()
  assert.ok(await a.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting), 'Viewing changes must not activate the new worker')
  await context.setOffline(true)
  assert.deepEqual(await read(b, deck.path, old.bundlePath), { status: 200, version: old.contentId, body: original })
  for (const entry of old.resources.filter(entry => entry.type === 'index')) {
    assert.equal((await read(b, entry.path, old.bundlePath)).version, old.contentId)
  }
  await closeSettings(a)
  await a.locator('.study-timer-btn.is-running').waitFor()
  await a.getByRole('button', { name: '← Regresar', exact: true }).waitFor()
  await context.setOffline(false)
  await a.close()
  assert.ok(await b.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting))
  await b.close()
  let fresh
  for (let i = 0; i < 15; i++) {
    const tab = await open()
    if (await tab.locator('script[src="' + prefix + next.bundlePath + '"]').count()) { fresh = tab; break }
    await tab.close()
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  assert.ok(fresh, 'New shell did not activate naturally')
  await state(fresh, 'Contenido no descargado')
  assert.deepEqual(await pointer(fresh, old.contentId), previous)
  await context.setOffline(true)
  assert.equal((await read(fresh, deck.path, next.bundlePath)).status, 503, 'Old package was served to new build')
  await context.setOffline(false)
  failPayload = true
  await button(fresh, 'Actualizar contenido').click()
  await state(fresh, 'No se pudo descargar el contenido correcto. Inténtalo de nuevo.')
  await state(fresh, 'Contenido no descargado')
  assert.deepEqual(await pointer(fresh, old.contentId), previous)
  assert.ok(await has(fresh, previous.cacheName))
  assert.equal(await pointer(fresh, next.contentId), undefined)
  failPayload = false
  await button(fresh, 'Reintentar descarga').click()
  await ready(fresh)
  const cdp = await context.newCDPSession(fresh)
  const origin = new URL(base).origin
  const overlap = (await cdp.send('Storage.getUsageAndQuota', { origin })).usage
  const current = await pointer(fresh, next.contentId)
  assert.ok(current && current.cacheName !== previous.cacheName)
  assert.ok(await has(fresh, previous.cacheName))
  assert.deepEqual(await read(fresh, deck.path, next.bundlePath), { status: 200, version: next.contentId, body: JSON.stringify(changed) + '\n' })
  const secondTab = await open()
  await ready(secondTab)
  const clean = async () => {
    await button(fresh, 'Eliminar versiones anteriores').click()
    await fresh.getByRole('dialog', { name: '¿Eliminar versiones anteriores?' }).getByRole('button', { name: 'Eliminar versiones', exact: true }).click()
  }
  await clean()
  await state(fresh, 'Cierra las otras pestañas o ventanas de Fluentia e inténtalo de nuevo.')
  await ready(fresh)
  assert.ok(await has(fresh, previous.cacheName))
  await secondTab.close()
  // A second window appearing while cleanup waits for readers must also block deletion.
  await fresh.evaluate(() => new Promise(resolve => {
    void navigator.locks.request('fluentia-app-content-v1:readers', { mode: 'shared' }, () => new Promise(release => {
      window.releaseReadLease = release
      resolve()
    }))
  }))
  let lateTab
  try {
    await clean()
    await fresh.waitForFunction(async () => (await navigator.locks.query()).pending.some(lock =>
      lock.name === 'fluentia-app-content-v1:readers' && lock.mode === 'exclusive'))
    lateTab = await open()
  } finally { await fresh.evaluate(() => window.releaseReadLease()) }
  await state(fresh, 'Cierra las otras pestañas o ventanas de Fluentia e inténtalo de nuevo.')
  await ready(fresh)
  assert.ok(await has(fresh, previous.cacheName))
  await lateTab.close()
  await clean()
  await state(fresh, 'Versiones anteriores eliminadas. Se conserva el contenido actual.')
  await ready(fresh)
  assert.equal(await pointer(fresh, old.contentId), undefined)
  assert.ok(!await has(fresh, previous.cacheName))
  assert.deepEqual(await pointer(fresh, next.contentId), current)
  console.log(JSON.stringify({ metric: 'version overlap', payloadBytes: old.payloadBytes + next.payloadBytes, overlapUsage: overlap,
    afterCleanupUsage: (await cdp.send('Storage.getUsageAndQuota', { origin })).usage }))
  assert.equal(await fresh.evaluate(() => localStorage.getItem('fluentia_target_lang')), 'fr')
  assert.equal(await fresh.evaluate(() => localStorage.getItem('fluentia:review-cards:v1')), '{"fixture":["1"]}')
  assert.ok(await has(fresh, 'other-project-test'))
  await context.setOffline(true)
  await fresh.reload()
  await openSettings(fresh)
  await shell(fresh)
  await ready(fresh)
  assert.equal((await read(fresh, deck.path, next.bundlePath)).version, next.contentId)
  console.log('Content update verified: changed deck/indexes, failed install/download, postponed activation, two clients, offline/version isolation and explicit selective cleanup')
} finally {
  await browser?.close()
  server?.close()
  rmSync(folder, { recursive: true, force: true })
}
