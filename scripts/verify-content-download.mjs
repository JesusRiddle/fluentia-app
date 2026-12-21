import { openSettings, closeSettings, checkShell, verifySettingsLayout } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { MODULES } from '../src/data/modules.js'
import { readPrecache, verifyContentDescriptor } from './content-build.mjs'

const { descriptor } = await verifyContentDescriptor(readPrecache())
const payloads = new Set(descriptor.resources.map(entry => entry.path))
const target = descriptor.resources[0].path
const dist = resolve('dist')
const prefix = '/fluentia-app/'
const dbName = 'fluentia-app-content-v1'
const profile = mkdtempSync(join(tmpdir(), 'fluentia-download-'))
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml' }
// Test the adapter through a fixture module, then exercise the actual production UI.
const clientSource = readFileSync('src/pwa/contentClient.js', 'utf8')
const browserSafetySource = readFileSync('src/utils/browserSafety.js', 'utf8')
const protocolSource = readFileSync('src/pwa/contentProtocol.js', 'utf8').replace('import.meta.env.BASE_URL', JSON.stringify(prefix))
let mode = 'normal', requests = 0, imageRequests = 0, context, page
const held = new Set()
const server = createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname
  if (!pathname.startsWith(prefix)) return res.writeHead(404).end()
  const relative = pathname.slice(prefix.length) || 'index.html'
  if (relative === 'test/pwa/contentClient.js') return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(clientSource)
  if (relative === 'test/pwa/contentProtocol.js') return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(protocolSource)
  if (relative === 'test/utils/browserSafety.js') return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(browserSafetySource)
  const file = resolve(dist, relative)
  if (!file.startsWith(dist + '/')) return res.writeHead(404).end()
  if (relative.startsWith('data/img/')) imageRequests++
  if (payloads.has(relative)) {
    requests++
    if (mode === '503') return res.writeHead(503).end('unavailable')
    if (mode === 'html') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<html>error</html>')
    if (mode === 'corrupt') return res.writeHead(200, { 'Content-Type': 'application/json' }).end(Buffer.alloc(readFileSync(file).length, 32))
    if (mode === 'redirect') return res.writeHead(302, { Location: prefix + 'index.html' }).end()
    if (mode === 'disconnect') return res.destroy()
    if (mode === 'hold' && relative === target) {
      held.add(res)
      res.on('close', () => held.delete(res))
      return
    }
  }
  try { res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', ...(mode === 'spoof-version' && payloads.has(relative) ? { 'X-Fluentia-Content': descriptor.contentId } : {}) }).end(readFileSync(file)) }
  catch { res.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port + prefix

async function connect(tab, offline = false) {
  await tab.goto(base)
  await checkShell(tab)
  // The test adapter is injected as a module from the test server only, not precached.
  if (offline) {
    await tab.evaluate(source => {
      // Use the worker protocol directly on fully offline restart, without network-loading the fixture module.
      window.contentClient = { status: () => new Promise(resolve => {
        const channel = new MessageChannel()
        channel.port1.onmessage = e => { channel.port1.close(); resolve(e.data) }
        navigator.serviceWorker.controller.postMessage({ type:'FLUENTIA_CONTENT_STATUS', bundlePath:source.bundlePath, contentId:source.contentId }, [channel.port2])
      }) }
    }, descriptor)
  } else {
    await tab.evaluate(async () => {
      const { connectContentWorker } = await import(new URL('test/pwa/contentClient.js', location.href).href)
      window.contentClient = await connectContentWorker()
      if (!window.contentClient) throw new Error('No compatible content worker')
    })
  }
}
const status = tab => tab.evaluate(() => window.contentClient.status())
// Exercise the actual scoped read route with build identity; no fixture modifies a deck.
function taggedRead(tab, path, bundlePath = descriptor.bundlePath) {
  return tab.evaluate(async ({ path, bundlePath }) => {
    const response = await fetch(new URL(path, location.href), { cache: 'no-store', headers: { 'X-Fluentia-Bundle': bundlePath } })
    return { status: response.status, version: response.headers.get('X-Fluentia-Content'),
      error: response.headers.get('X-Fluentia-Content-Error'), body: response.ok ? await response.text() : null }
  }, { path, bundlePath })
}

async function start(tab) {
  await tab.evaluate(() => {
    window.progressEvents = []
    window.operation = window.contentClient.start(update => window.progressEvents.push(update))
    // Avoid unhandled rejection if the browser is closed mid-operation.
    window.operation.result.catch(() => {})
  })
}
const result = tab => tab.evaluate(() => window.operation.result)
const waitPartial = tab => tab.waitForFunction(() => window.progressEvents?.some(event => event.files > 0 && event.files < event.totalFiles))
const records = tab => tab.evaluate(name => new Promise((resolve, reject) => {
  const req = indexedDB.open(name, 1)
  req.onerror = () => reject(req.error)
  req.onsuccess = () => {
    const db = req.result
    const tx = db.transaction('records', 'readonly')
    const all = tx.objectStore('records').getAll()
    all.onsuccess = () => resolve(all.result)
    all.onerror = () => reject(all.error)
    tx.oncomplete = () => db.close()
  }
}), dbName)
const published = async tab => (await records(tab)).find(record => record.key === 'published:' + descriptor.contentId)
async function assertNoPartial(tab) {
  assert.equal(await published(tab), undefined)
  assert.equal((await records(tab)).filter(record => record.state === 'staging').length, 0)
  assert.equal((await status(tab)).state, 'not-downloaded')
}

try {
  context = await chromium.launchPersistentContext(profile)
  page = context.pages()[0]
  await connect(page)
  assert.equal(requests, 0, 'First visit must not download content')
  assert.equal((await status(page)).state, 'not-downloaded')
  // Status checks respect the shared operation lock even if no job is active in this worker.
  await page.evaluate(() => new Promise(resolve => {
    void navigator.locks.request('fluentia-app-content-v1:operations', () => new Promise(release => {
      window.releaseContentLock = release
      resolve()
    }))
  }))
  assert.equal((await status(page)).state, 'busy')
  await page.evaluate(() => window.releaseContentLock())
  // Cancelling while queued behind a shared reader must finish before that reader releases.
  await page.evaluate(() => new Promise(resolve => {
    void navigator.locks.request('fluentia-app-content-v1:readers', { mode: 'shared' }, () => new Promise(release => {
      window.releaseReadLease = release
      resolve()
    }))
  }))
  await start(page)
  try {
    await page.waitForFunction(async () => (await navigator.locks.query()).pending.some(lock =>
      lock.name === 'fluentia-app-content-v1:readers' && lock.mode === 'exclusive'))
    assert.equal((await page.evaluate(() => window.operation.cancel())).state, 'cancelling')
    await page.waitForFunction(async () => !(await navigator.locks.query()).pending.some(lock =>
      lock.name === 'fluentia-app-content-v1:readers' && lock.mode === 'exclusive'))
    assert.equal((await result(page)).state, 'cancelled')
  } finally { await page.evaluate(() => window.releaseReadLease()) }
  await assertNoPartial(page)
  const originalRead = await taggedRead(page, target)
  assert.equal(originalRead.version, descriptor.contentId)
  assert.equal(originalRead.body, readFileSync(join(dist, target), 'utf8'))
  await page.evaluate(() => new Promise(resolve => {
    void navigator.locks.request('fluentia-app-content-v1:readers', () => new Promise(release => {
      window.releaseReadLease = release
      resolve()
    }))
  }))
  try {
    const readWhileBusy = await taggedRead(page, target)
    assert.deepEqual(readWhileBusy, originalRead, 'Reader lock blocked verified online study')
  } finally { await page.evaluate(() => window.releaseReadLease()) }
  assert.equal((await status(page)).state, 'not-downloaded', 'Network reading must not publish content')
  mode = 'spoof-version'
  const legacy = await taggedRead(page, target, 'assets/another-build.js')
  mode = 'normal'
  assert.equal(legacy.status, 200)
  assert.equal(legacy.version, null, 'Incompatible bundle claimed verified content')
  mode = 'corrupt'
  assert.equal((await taggedRead(page, target)).error, 'integrity', 'New deployment bytes accepted by old descriptor')
  mode = 'html'
  assert.equal((await taggedRead(page, target)).error, 'invalid-response')
  mode = 'normal'
  assert.equal((await taggedRead(page, 'data/not-in-inventory.json')).error, 'incompatible')
  for (const [fault, expected] of [['503','invalid-response'], ['html','invalid-response'], ['corrupt','integrity'], ['redirect','network'], ['disconnect','network']]) {
    mode = fault
    await start(page)
    const failed = await result(page)
    assert.equal(failed.state, 'error', fault)
    assert.equal(failed.error, expected, fault)
    await assertNoPartial(page)
  }
  mode = 'hold'
  await start(page)
  await waitPartial(page)
  assert.equal(await published(page), undefined, 'Partial generation published')
  assert.equal((await status(page)).state, 'downloading')
  assert.ok(held.size > 0)
  const other = await context.newPage()
  await connect(other)
  await start(other)
  assert.equal((await result(other)).state, 'busy')
  const ownerOperation = await page.evaluate(() => window.operation.operationId)
  const unauthorized = await other.evaluate(({ descriptor, operationId }) => new Promise(resolve => {
    const channel = new MessageChannel()
    channel.port1.onmessage = e => { channel.port1.close(); resolve(e.data) }
    navigator.serviceWorker.controller.postMessage({ type:'FLUENTIA_CONTENT_CANCEL', bundlePath:descriptor.bundlePath,
      contentId:descriptor.contentId, operationId }, [channel.port2])
  }), { descriptor, operationId: ownerOperation })
  assert.equal(unauthorized.state, 'not-running', 'Another client cancelled the owner operation')
  assert.equal((await page.evaluate(() => window.operation.cancel())).state, 'cancelling')
  assert.equal((await result(page)).state, 'cancelled')
  await assertNoPartial(page)
  await other.close()

  // Close the entire browser while a real fetch is held. On restart no partial pointer can appear.
  await start(page)
  await waitPartial(page)
  await context.close()
  context = null
  for (const res of held) res.destroy()
  mode = 'normal'
  context = await chromium.launchPersistentContext(profile)
  page = context.pages()[0]
  await connect(page)
  assert.notEqual((await status(page)).state, 'ready')
  assert.equal(await published(page), undefined)

  // Deterministic crash journal fixture: include an unregistered similar cache and another committed version.
  const sentinels = await page.evaluate(async name => {
    const foreign = name + ':unregistered'
    await (await caches.open(foreign)).put('/sentinel', new Response('keep'))
    await (await caches.open('other-project-test')).put('/sentinel', new Response('keep'))
    localStorage.setItem('fluentia:review-cards:v1', '{"fixture":["1"]}')
    const oldId = 'a'.repeat(64), orphanId = 'b'.repeat(64)
    const make = (contentId, state) => {
      const generation = crypto.randomUUID(), cacheName = name + ':' + contentId + ':' + generation
      return { key: 'generation:' + cacheName, kind: 'generation', state, contentId, generation, cacheName }
    }
    const old = make(oldId, 'published'), orphan = make(orphanId, 'staging')
    await (await caches.open(old.cacheName)).put('/sentinel', new Response('old'))
    await (await caches.open(orphan.cacheName)).put('/partial', new Response('partial'))
    await new Promise((resolve, reject) => {
      const req = indexedDB.open(name, 1)
      req.onerror = () => reject(req.error)
      req.onsuccess = () => {
        const db = req.result, tx = db.transaction('records', 'readwrite'), store = tx.objectStore('records')
        store.put(old); store.put(orphan)
        store.put({ key: 'published:' + oldId, kind:'pointer', contentId: oldId, generation: old.generation, cacheName: old.cacheName })
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    })
    return { old: old.cacheName, orphan: orphan.cacheName, foreign }
  }, dbName)
  await start(page)
  const completed = await result(page)
  assert.equal(completed.state, 'ready')
  assert.equal(completed.files, descriptor.resources.length)
  assert.equal(completed.bytes, descriptor.payloadBytes)
  const events = await page.evaluate(() => window.progressEvents)
  assert.ok(events.length >= descriptor.resources.length)
  assert.ok(events.every((event, i) => event.state !== 'ready' && (!i || event.bytes >= events[i-1].bytes && event.files >= events[i-1].files)))
  assert.equal(events.at(-1).state, 'committing')
  const first = await published(page)
  assert.ok(first && first.generation === completed.generation)
  assert.equal((await status(page)).state, 'ready')
  assert.ok(!(await page.evaluate(name => caches.has(name), sentinels.orphan)), 'Abandoned staging not cleaned')
  assert.equal((await records(page)).filter(record => record.state === 'staging').length, 0)
  const before = requests
  mode = '503'
  const cachedRead = await taggedRead(page, target)
  assert.equal(cachedRead.version, descriptor.contentId)
  assert.equal(cachedRead.body, originalRead.body)
  assert.equal(requests, before, 'Published content did not take priority over online network')
  mode = 'normal'
  await start(page)
  assert.equal((await result(page)).generation, first.generation)
  assert.equal(requests, before, 'Ready package was downloaded again')

  // A failed repair leaves the old pointer and other version intact; successful repair replaces atomically.
  await page.evaluate(async ({ cacheName, target }) => {
    const cache = await caches.open(cacheName)
    await cache.put(new URL(target, location.href), new Response('bad', { headers: { 'Content-Type': 'application/json' } }))
  }, { cacheName: first.cacheName, target })
  assert.equal((await status(page)).state, 'incomplete')
  const recoveredRead = await taggedRead(page, target)
  assert.equal(recoveredRead.body, originalRead.body)
  assert.equal((await status(page)).state, 'incomplete', 'Reading must not silently repair publication')
  await context.setOffline(true)
  assert.equal((await taggedRead(page, target)).status, 503, 'Corrupt cached bytes served offline')
  await context.setOffline(false)
  mode = '503'
  await start(page)
  assert.equal((await result(page)).state, 'error')
  assert.deepEqual(await published(page), first)
  mode = 'hold'
  await start(page)
  await waitPartial(page)
  // A live read lease must preserve the retired generation during publication.
  await page.evaluate(() => new Promise(resolve => {
    void navigator.locks.request('fluentia-app-content-v1:readers', { mode: 'shared' }, () => new Promise(release => {
      window.releaseReadLease = release
      resolve()
    }))
  }))
  mode = 'normal'
  for (const response of held) response.writeHead(200, { 'Content-Type': 'application/json' }).end(readFileSync(join(dist, target)))
  assert.equal((await result(page)).state, 'ready')
  const repaired = await published(page)
  assert.notEqual(repaired.generation, first.generation)
  assert.ok(await page.evaluate(name => caches.has(name), first.cacheName), 'Retired generation removed during a live reader')
  const cdp = await context.newCDPSession(page)
  const origin = new URL(base).origin
  const doubleUsage = (await cdp.send('Storage.getUsageAndQuota', { origin })).usage
  await page.evaluate(() => window.releaseReadLease())
  await start(page)
  assert.equal((await result(page)).generation, repaired.generation)
  assert.ok(!await page.evaluate(name => caches.has(name), first.cacheName), 'Retired generation not cleaned after reader release')
  const singleUsage = (await cdp.send('Storage.getUsageAndQuota', { origin })).usage
  console.log(JSON.stringify({ metric: 'repair storage', payloadBytes: descriptor.payloadBytes, overlappingUsage: doubleUsage, afterCleanupUsage: singleUsage }))
  const remaining = await page.evaluate(async ({ old, foreign }) => ({
    old: await (await (await caches.open(old)).match('/sentinel')).text(),
    foreign: await (await (await caches.open(foreign)).match('/sentinel')).text(),
    other: await (await (await caches.open('other-project-test')).match('/sentinel')).text(),
    marks: localStorage.getItem('fluentia:review-cards:v1'),
  }), sentinels)
  assert.deepEqual(remaining, { old: 'old', foreign: 'keep', other: 'keep', marks: '{"fixture":["1"]}' })
  await context.close()
  context = await chromium.launchPersistentContext(profile, { offline: true })
  page = context.pages()[0]
  await page.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: undefined }) })
  await connect(page, true)
  assert.equal((await status(page)).state, 'ready', 'Published package not persistent across restart')
  assert.deepEqual(await published(page), repaired)
  // Real app UI reading after full browser restart, with no network or speech API.
  const requestsBeforeStudy = requests
  await page.getByText('Pronunciación no disponible en este navegador.', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Palabras y frases', exact: true }).click()
  const search = page.getByRole('searchbox', { name: 'Buscar palabras y frases' })
  await search.fill('hola')
  const resultCard = page.locator('.home-topic').filter({ has: page.getByRole('button', { name: /^Abrir tarjeta:/ }) }).first()
  for (const lang of ['en', 'fr', 'it', 'pt', 'de']) {
    await page.getByLabel('Idioma objetivo').selectOption(lang)
    await resultCard.waitFor()
    const spanish = await resultCard.locator('h4').textContent()
    const translation = await resultCard.locator('.home-card-translation').textContent()
    await resultCard.getByRole('button', { name: /^Abrir tarjeta:/ }).click()
    await page.locator('.flashcard-container').waitFor()
    assert.equal(await page.locator('.flashcard-front h2').textContent(), spanish)
    await page.locator('.flashcard-container').press('Enter')
    await page.locator('.flashcard-inner.is-flipped').waitFor()
    assert.equal(await page.locator('.flashcard-back h2').textContent(), translation)
    if (lang === 'de') {
      await page.getByRole('button', { name: 'Marcar para repasar', exact: true }).click()
      await page.getByRole('checkbox', { name: 'Solo para repasar' }).check()
      assert.match(await page.locator('.progress-count').textContent(), /1\s*\/\s*1/)
    }
    await page.getByRole('button', { name: '← Regresar', exact: true }).click()
    assert.equal(await search.inputValue(), 'hola')
  }
  await page.getByRole('button', { name: 'Temas', exact: true }).click()
  const imageDeck = descriptor.resources.filter(entry => entry.type === 'deck').map(entry => {
    const data = JSON.parse(readFileSync(join(dist, entry.path), 'utf8'))
    return { entry, data, index: data.cards.findIndex(card => descriptor.images.optionalLocalMissing.includes(card.image_url)) }
  }).find(({ data, index }) => index === 0 && data.cards.length >= 4)
  assert.ok(imageDeck, 'Expected a deck with missing first-card image')
  const module = MODULES.find(module => module.id === imageDeck.entry.moduleId)
  await page.getByLabel('Buscar tema').fill(module.title)
  await page.getByRole('button', { name: 'Flashcards: ' + module.title, exact: true }).click()
  await page.locator('.flashcard-container').waitFor()
  assert.equal(await page.locator('.flashcard-front h2').textContent(), imageDeck.data.cards[0].es)
  assert.equal(await page.locator('.flashcard-front img').count(), 0, 'Known missing image requested')
  await page.getByRole('button', { name: '← Regresar', exact: true }).click()
  await page.getByRole('button', { name: 'Práctica: ' + module.title, exact: true }).click()
  const question = page.locator('.practice-written-question')
  await question.waitFor()
  const text = await question.textContent()
  const candidates = imageDeck.data.cards.filter(card => card.translations.de === text).map(card => card.es)
  assert.ok(candidates.length, 'Written question is not in selected deck')
  const options = await page.locator('.bubble-option').allTextContents()
  assert.ok(options.some(option => candidates.includes(option)))
  await page.getByRole('button', { name: /Pista/ }).click()
  await page.locator('.bubble-option[style]').click()
  await page.locator('.bubble-option.correct').waitFor()
  await page.getByRole('button', { name: '← Regresar', exact: true }).click()
  assert.equal(requests, requestsBeforeStudy, 'Offline study unexpectedly reached the server')
  assert.equal(imageRequests, 0, 'Missing optional image fetched')
  await page.reload()
  await checkShell(page)
  await page.getByRole('button', { name: 'Palabras y frases', exact: true }).click()
  await search.fill('hola')
  await resultCard.getByRole('button', { name: /^Abrir tarjeta:/ }).click()
  await page.getByRole('button', { name: 'Quitar de para repasar', exact: true }).waitFor()
  // Production download control: explicit deletion, cancel, retry, repair, offline and responsive UI.
  await page.getByRole('button', { name: '← Regresar', exact: true }).click()
  await openSettings(page)
  const control = page.getByRole('region', { name: 'Contenido sin conexión' })
  const ready = control.getByText('Contenido descargado', { exact: true })
  await ready.waitFor()
  const remove = control.getByRole('button', { name: 'Eliminar contenido', exact: true })
  await remove.focus()
  await remove.press('Enter')
  const confirm = page.getByRole('dialog', { name: '¿Eliminar contenido descargado?' })
  await confirm.waitFor()
  await page.keyboard.press('Escape')
  await confirm.waitFor({ state: 'hidden' })
  assert.deepEqual(await published(page), repaired, 'Dismissed deletion changed publication')
  await remove.click()
  await confirm.getByRole('button', { name: 'Conservar' }).click()
  assert.deepEqual(await published(page), repaired)
  await remove.click()
  await confirm.getByRole('button', { name: 'Eliminar descarga', exact: true }).click()
  await control.getByText('Contenido no descargado', { exact: true }).waitFor()
  await closeSettings(page)
  await page.getByRole('alert').filter({ hasText: 'sin conexión' }).waitFor()
  assert.equal(await page.getByRole('button', { name: /^Abrir tarjeta:/ }).count(), 0, 'Deleted index remained available in search')
  assert.equal(await published(page), undefined)
  assert.equal((await records(page)).filter(record => record.contentId === descriptor.contentId).length, 0)
  assert.ok(await page.evaluate(name => caches.has(name), sentinels.old))
  assert.ok(await page.evaluate(name => caches.has(name), sentinels.foreign))
  assert.ok(await page.evaluate(() => caches.has('other-project-test')))
  assert.equal(await page.evaluate(() => localStorage.getItem('fluentia_target_lang')), 'de')
  assert.ok(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('fluentia:review-cards:v1'))).length > 1))
  await openSettings(page)
  await page.getByText('App lista para abrir sin internet', { exact: true }).waitFor()
  const update = control.getByRole('button', { name: 'Actualizar contenido', exact: true })
  await update.waitFor()
  assert.ok(await update.isDisabled(), 'Download enabled while offline')
  await context.setOffline(false)
  mode = 'hold'
  await update.click()
  const progress = control.getByRole('progressbar', { name: 'Progreso de descarga' })
  await progress.waitFor()
  await page.waitForFunction(() => document.querySelector('.content-progress progress')?.value > 0)
  await closeSettings(page)
  await openSettings(page)
  await progress.waitFor()
  assert.equal(await published(page), undefined)
  await control.getByRole('button', { name: 'Cancelar descarga', exact: true }).click()
  await control.getByText('Descarga cancelada.', { exact: true }).waitFor()
  await control.getByText('Contenido no descargado', { exact: true }).waitFor()
  assert.equal(await published(page), undefined)
  const retry = control.getByRole('button', { name: 'Reintentar descarga', exact: true })
  mode = '503'
  await retry.click()
  await control.getByText('No se pudo descargar el contenido correcto. Inténtalo de nuevo.', { exact: true }).waitFor()
  await retry.waitFor()
  mode = 'normal'
  await retry.click()
  await ready.waitFor()
  const downloaded = await published(page)
  assert.ok(downloaded)
  await closeSettings(page)
  await resultCard.getByRole('button', { name: /^Abrir tarjeta:/ }).waitFor() // Failed search recovers on publication.
  await openSettings(page)
  await page.evaluate(async ({ cacheName, target }) => {
    await (await caches.open(cacheName)).put(new URL(target, location.href), new Response('bad', { headers: { 'Content-Type': 'application/json' } }))
    window.dispatchEvent(new Event('focus'))
  }, { cacheName: downloaded.cacheName, target })
  await control.getByText('El contenido necesita reparación', { exact: true }).waitFor()
  await control.getByRole('button', { name: 'Reparar contenido', exact: true }).click()
  await ready.waitFor()
  assert.notEqual((await published(page)).generation, downloaded.generation)
  await closeSettings(page)
  await page.setViewportSize({ width: 390, height: 780 })
  await verifySettingsLayout(page, { fit: true })
  await closeSettings(page)
  await page.getByRole('button', { name: 'Cambiar tema claro u oscuro' }).click()
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 390 ? 780 : 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Header overflow at ' + width)
    await verifySettingsLayout(page, { fit: width === 390 })
    await closeSettings(page)
  }
  console.log('Content motor verified: initial visit, network/status/MIME/hash/redirect failure, cancel, two clients, crash journal, atomic publication, progress, retry, isolated caches and persistent restart, verified reads, five-language offline search, review and written practice, production download controls, cancel/retry, repair, explicit deletion and responsive layout')
} finally {
  await context?.close()
  for (const res of held) res.destroy()
  server.close()
  rmSync(profile, { recursive: true, force: true })
}
