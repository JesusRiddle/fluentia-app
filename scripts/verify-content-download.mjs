import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { readPrecache, verifyContentDescriptor } from './content-build.mjs'

const { descriptor } = await verifyContentDescriptor(readPrecache())
const payloads = new Set(descriptor.resources.map(entry => entry.path))
const target = descriptor.resources[0].path
const dist = resolve('dist')
const prefix = '/fluentia-app/'
const dbName = 'fluentia-app-content-v1'
const profile = mkdtempSync(join(tmpdir(), 'fluentia-download-'))
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml' }
// Test the actual client adapter through a fixture-only module; no download UI is exposed in the built app.
const clientSource = readFileSync('src/pwa/contentClient.js', 'utf8').replace('import.meta.env.BASE_URL', JSON.stringify(prefix))
let mode = 'normal', requests = 0, context, page
const held = new Set()
const server = createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname
  if (!pathname.startsWith(prefix)) return res.writeHead(404).end()
  const relative = pathname.slice(prefix.length) || 'index.html'
  if (relative === 'test-content-client.js') return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(clientSource)
  const file = resolve(dist, relative)
  if (!file.startsWith(dist + '/')) return res.writeHead(404).end()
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
  try { res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(readFileSync(file)) }
  catch { res.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port + prefix

async function connect(tab, offline = false) {
  await tab.goto(base)
  await tab.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor({ timeout: 30000 })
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
      const { connectContentWorker } = await import(new URL('test-content-client.js', location.href).href)
      window.contentClient = await connectContentWorker()
      if (!window.contentClient) throw new Error('No compatible content worker')
    })
  }
}
const status = tab => tab.evaluate(() => window.contentClient.status())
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
  await start(page)
  assert.equal((await result(page)).generation, first.generation)
  assert.equal(requests, before, 'Ready package was downloaded again')

  // A failed repair leaves the old pointer and other version intact; successful repair replaces atomically.
  await page.evaluate(async ({ cacheName, target }) => {
    const cache = await caches.open(cacheName)
    await cache.put(new URL(target, location.href), new Response('bad', { headers: { 'Content-Type': 'application/json' } }))
  }, { cacheName: first.cacheName, target })
  assert.equal((await status(page)).state, 'incomplete')
  mode = '503'
  await start(page)
  assert.equal((await result(page)).state, 'error')
  assert.deepEqual(await published(page), first)
  mode = 'normal'
  await start(page)
  assert.equal((await result(page)).state, 'ready')
  const repaired = await published(page)
  assert.notEqual(repaired.generation, first.generation)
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
  await connect(page, true)
  assert.equal((await status(page)).state, 'ready', 'Published package not persistent across restart')
  assert.deepEqual(await published(page), repaired)
  console.log('Content motor verified: initial visit, network/status/MIME/hash/redirect failure, cancel, two clients, crash journal, atomic publication, progress, retry, isolated caches and persistent restart')
} finally {
  await context?.close()
  for (const res of held) res.destroy()
  server.close()
  rmSync(profile, { recursive: true, force: true })
}
