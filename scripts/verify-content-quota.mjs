import { openSettings, closeSettings } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readPrecache, verifyContentDescriptor } from './content-build.mjs'

const { descriptor } = await verifyContentDescriptor(readPrecache())
const base = 'http://127.0.0.1:4173/fluentia-app/'
const origin = new URL(base).origin
const name = 'fluentia-app-content-v1'
const key = 'published:' + descriptor.contentId
const browser = await chromium.launch()
try {
  const context = await browser.newContext()
  const page = await context.newPage()
  // Observe the explicit persistence gesture; use the browser's real decision on retry.
  await page.addInitScript(() => {
    const persist = navigator.storage.persist.bind(navigator.storage)
    window.persistenceCalls = 0
    navigator.storage.persist = () => ++window.persistenceCalls === 1 ? Promise.resolve(false) : persist()
    navigator.storage.persisted = () => Promise.resolve(false)
  })
  await page.goto(base)
  await openSettings(page)
  const control = page.getByRole('region', { name: 'Contenido sin conexión' })
  const state = text => control.getByText(text, { exact: true }).waitFor({ timeout: 60000 })
  const button = text => control.getByRole('button', { name: text, exact: true })
  const focus = () => page.evaluate(() => window.dispatchEvent(new Event('focus')))
  const cdp = await context.newCDPSession(page)
  const quota = quotaSize => cdp.send('Storage.overrideQuotaForOrigin', quotaSize === undefined ? { origin } : { origin, quotaSize })
  const records = (writes = [], deletes = []) => page.evaluate(({ name, writes, deletes }) => new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result, tx = db.transaction('records', writes.length || deletes.length ? 'readwrite' : 'readonly')
      const store = tx.objectStore('records')
      for (const record of writes) store.put(record)
      for (const key of deletes) store.delete(key)
      const all = store.getAll()
      tx.oncomplete = () => { db.close(); resolve(all.result) }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }), { name, writes, deletes })
  const pointer = async () => (await records()).find(record => record.key === key)
  const cacheExists = cacheName => page.evaluate(cacheName => caches.has(cacheName), cacheName)
  const download = text => button(text).click()
  const ready = () => state('Contenido disponible sin conexión')
  const missing = () => state('Contenido no descargado')
  const incomplete = () => state('Contenido incompleto o dañado')
  const quotaError = () => state('No hay espacio suficiente. Libera almacenamiento e inténtalo de nuevo.')
  const shell = () => page.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor()
  await shell()
  await missing()
  assert.equal(await page.evaluate(() => window.persistenceCalls), 0)
  await closeSettings(page)
  await page.getByLabel('Idioma objetivo').selectOption('de')
  await openSettings(page)
  await page.evaluate(async () => {
    await (await caches.open('other-project-test')).put('/sentinel', new Response('keep'))
    localStorage.setItem('fluentia:review-cards:v1', '{"fixture":["1"]}')
    localStorage.setItem('fluentia_target_lang', 'de')
    // The advisory estimate can be wrong: unknown, low, or stale; do not disable the operation.
    navigator.storage.estimate = () => Promise.resolve({ quota: 1, usage: 1 })
  })
  await focus()
  await control.getByText(/Puede faltar espacio/).waitFor()
  assert.ok(await button('Descargar contenido').isEnabled())
  // Actual Chromium Cache Storage quota failure, not a mocked DOMException.
  await quota(1)
  assert.equal(await page.evaluate(async () => {
    try { await (await caches.open('quota-probe')).put('/probe', new Response('x'.repeat(1024))); return false }
    catch (error) { return error.name === 'QuotaExceededError' }
  }), true)
  // Allow metadata and a few writes, but not the complete staging package.
  const { usage } = await cdp.send('Storage.getUsageAndQuota', { origin })
  await quota(usage + 512 * 1024)
  await download('Descargar contenido')
  await quotaError()
  await missing()
  assert.equal(await pointer(), undefined)
  assert.ok(!(await records()).some(record => record.state === 'staging'))
  await quota()
  await download('Reintentar descarga')
  await ready()
  const first = await pointer()
  assert.ok(first)
  assert.equal(await page.evaluate(() => window.persistenceCalls), 0)
  await button('Solicitar almacenamiento persistente').click()
  await state('El navegador no concedió persistencia. El contenido puede ser eliminado por el sistema.')
  await button('Solicitar almacenamiento persistente').click()
  await control.getByText(/Almacenamiento persistente concedido|El navegador no concedió persistencia|No se pudo solicitar persistencia/).waitFor()
  assert.equal(await page.evaluate(() => window.persistenceCalls), 2)

  // Corrupt one response. A quota-limited repair must preserve the published pointer and cache.
  await page.evaluate(async ({ cacheName, path }) => {
    await (await caches.open(cacheName)).put(new URL(path, location.href), new Response('bad', { headers: { 'Content-Type': 'application/json' } }))
    navigator.storage.estimate = () => Promise.reject(new Error('unavailable'))
  }, { cacheName: first.cacheName, path: descriptor.resources[0].path })
  await focus()
  await incomplete()
  await control.getByText(/Espacio libre estimado no disponible/).waitFor()
  const occupied = await cdp.send('Storage.getUsageAndQuota', { origin })
  await quota(occupied.usage + 512 * 1024)
  await download('Reparar contenido')
  await quotaError()
  await incomplete()
  assert.deepEqual(await pointer(), first)
  assert.ok(await cacheExists(first.cacheName))
  assert.ok(!(await records()).some(record => record.state === 'staging'))
  await quota()
  await download('Reparar contenido')
  await ready()
  const repaired = await pointer()
  assert.notEqual(repaired.cacheName, first.cacheName)

  // Cache loss with retained metadata, then malformed pointer.
  await page.evaluate(cacheName => caches.delete(cacheName), repaired.cacheName)
  await focus()
  await incomplete()
  assert.deepEqual(await pointer(), repaired)
  await download('Reparar contenido')
  await ready()
  const beforeMalformed = await pointer()
  await records([{ ...beforeMalformed, generation: 'invalid' }])
  await focus()
  await incomplete()
  await download('Reparar contenido')
  await ready()
  const beforeDbLoss = await pointer()
  // Lose the ownership database while preserving Cache Storage (independent eviction).
  await page.evaluate(name => new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name)
    req.onsuccess = resolve
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('Database deletion blocked'))
  }), name)
  await focus()
  await missing()
  assert.ok(await cacheExists(beforeDbLoss.cacheName))
  assert.equal(await pointer(), undefined)
  await download('Descargar contenido')
  await ready()
  const latest = await pointer()
  assert.notEqual(latest.cacheName, beforeDbLoss.cacheName)

  // Interrupted deleting journal: unpublish first, then retry explicit cleanup.
  const current = (await records()).find(record => record.cacheName === latest.cacheName && record.kind === 'generation')
  const oldId = 'a'.repeat(64), generation = await page.evaluate(() => crypto.randomUUID())
  const oldCache = name + ':' + oldId + ':' + generation
  const old = { key: 'generation:' + oldCache, kind: 'generation', state: 'published', contentId: oldId, generation, cacheName: oldCache }
  await page.evaluate(cacheName => caches.open(cacheName).then(cache => cache.put('/sentinel', new Response('old'))), oldCache)
  await records([{ ...current, state: 'deleting' }, old, { ...old, key: 'published:' + oldId, kind: 'pointer' }], [key])
  await focus()
  await state('Eliminación pendiente')
  await button('Reintentar eliminación').click()
  await page.getByRole('dialog', { name: '¿Eliminar contenido descargado?' }).getByRole('button', { name: 'Eliminar descarga', exact: true }).click()
  await missing()
  assert.equal(await pointer(), undefined)
  assert.ok(!(await cacheExists(latest.cacheName)))
  assert.ok(await cacheExists(beforeDbLoss.cacheName), 'Unregistered cache was deleted')
  assert.ok(await cacheExists(oldCache))
  assert.ok((await records()).some(record => record.key === 'published:' + oldId))
  assert.equal(await page.evaluate(async () => (await (await caches.open('other-project-test')).match('/sentinel')).text()), 'keep')
  assert.equal(await page.evaluate(() => localStorage.getItem('fluentia:review-cards:v1')), '{"fixture":["1"]}')
  assert.equal(await page.evaluate(() => localStorage.getItem('fluentia_target_lang')), 'de')
  await shell()
  await context.setOffline(true)
  await page.reload()
  await openSettings(page)
  await shell()
  await missing()
  console.log('Content quota verified: real quota failures, advisory space, explicit persistence, independent eviction, corrupt pointer, deletion journal and selective recovery')
} finally { await browser.close() }
