import { openSettings, closeSettings } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readPrecache, sha256, verifyContentDescriptor } from './content-build.mjs'
const entries = readPrecache()
const { path: descriptorPath, descriptor } = await verifyContentDescriptor(entries)
const expectedPaths = entries.map(entry => '/fluentia-app/' + entry.url).sort()
const payloadPaths = new Set(descriptor.resources.map(entry => '/fluentia-app/' + entry.path))
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext()
const base = 'http://127.0.0.1:4173/fluentia-app/'
const requestedPayloads = []
context.on('request', request => { if (payloadPaths.has(new URL(request.url()).pathname)) requestedPayloads.push(request.url()) })
async function getDescriptor(page, wrongBundle = false) {
  return page.evaluate(wrong => new Promise(resolve => {
    const channel = new MessageChannel()
    const timer = setTimeout(() => { channel.port1.close(); resolve(null) }, 5000)
    channel.port1.onmessage = event => { clearTimeout(timer); channel.port1.close(); resolve(event.data) }
    const script = document.querySelector('script[type=module][src]')
    const bundlePath = wrong ? 'assets/other.js' : new URL(script.src).pathname.slice('/fluentia-app/'.length)
    navigator.serviceWorker.controller.postMessage({ type: 'FLUENTIA_GET_CONTENT_MANIFEST', bundlePath }, [channel.port2])
  }), wrongBundle)
}
try {
  const page = await context.newPage()
  await page.goto(base)
  await page.locator('.brand h1').waitFor()
  await page.evaluate(() => caches.open('other-project-test').then(cache => cache.put('/sentinel', new Response('keep'))))
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, { }, { timeout: 30000 })
  const inventory = await page.evaluate(async () => {
    const names = await caches.keys()
    const own = names.filter(name => name.startsWith('fluentia-app-'))
    return { names, urls: (await Promise.all(own.map(async name => (await (await caches.open(name)).keys()).map(r => r.url)))).flat() }
  })
  assert.ok(inventory.names.includes('other-project-test'))
  assert.ok(inventory.urls.some(url => url.includes('/fluentia-app/index.html')))
  assert.ok(inventory.urls.every(url => new URL(url).pathname.startsWith('/fluentia-app/')))
  assert.deepEqual(inventory.urls.map(url => new URL(url).pathname).sort(), expectedPaths)
  assert.deepEqual(requestedPayloads, [], 'First visit requested educational content')
  assert.deepEqual(await getDescriptor(page), { path: descriptorPath, descriptor })
  assert.equal(await getDescriptor(page, true), null, 'Wrong bundle accepted')
  const delivered = await page.request.get(base + descriptorPath)
  assert.equal(delivered.status(), 200)
  assert.match(delivered.headers()['content-type'], /application\/json/)
  assert.equal(sha256(await delivered.body()), descriptorPath.match(/[a-f0-9]{64}/)[0])
  // A corrupted or missing descriptor must not be exposed by the active worker.
  for (const corrupt of [true, false]) {
    await page.evaluate(async ({ path, corrupt }) => {
      const name = (await caches.keys()).find(name => name.startsWith('fluentia-app-') && name.includes('shell-v1'))
      const cache = await caches.open(name)
      const key = (await cache.keys()).find(request => new URL(request.url).pathname === '/fluentia-app/' + path)
      if (corrupt) await cache.put(key, new Response('{}'))
      else await cache.delete(key)
      window.dispatchEvent(new Event('focus'))
    }, { path: descriptorPath, corrupt })
    assert.equal(await getDescriptor(page), null)
    // Missing/invalid metadata must disable offline certification, not online study.
    const networkDeck = await page.evaluate(async ({ bundle, path }) => {
      const response = await fetch(path, { headers: { 'X-Fluentia-Bundle': bundle } })
      return { ok: response.ok, version: response.headers.get('X-Fluentia-Content'), cards: (await response.json()).cards.length }
    }, { bundle: descriptor.bundlePath, path: 'data/a1_saludos_despedidas.json' })
    assert.ok(networkDeck.ok && networkDeck.cards > 0)
    assert.equal(networkDeck.version, null)
    await page.getByLabel('Buscar tema').fill('saludos')
    await page.getByRole('button', { name: /^Flashcards:/ }).first().click()
    await page.locator('.flashcard-container').waitFor()
    await page.getByRole('button', { name: '← Regresar', exact: true }).click()
    await page.getByRole('button', { name: 'Palabras y frases', exact: true }).click()
    await page.getByRole('searchbox', { name: 'Buscar palabras y frases' }).fill('hola')
    await page.getByRole('button', { name: /^Abrir tarjeta:/ }).first().click()
    await page.locator('.flashcard-container').waitFor()
    await page.getByRole('button', { name: '← Regresar', exact: true }).click()
    await page.getByRole('button', { name: 'Temas', exact: true }).click()
    await openSettings(page)
    await page.getByRole('button', { name: 'Reparar aplicación offline' }).click()
    await page.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor({ timeout: 35000 })
    await closeSettings(page)
    assert.deepEqual(await getDescriptor(page), { path: descriptorPath, descriptor })
  }
  await context.setOffline(true)
  await page.reload()
  await page.locator('.brand h1').waitFor()
  assert.equal(await page.title(), 'Fluentia')
  assert.deepEqual(await getDescriptor(page), { path: descriptorPath, descriptor })
  const reopened = await context.newPage()
  await page.close()
  await reopened.goto(base + '?offline=1')
  await reopened.locator('.brand h1').waitFor()
  const result = await reopened.evaluate(async () => {
    const failed = async url => { try { const r = await fetch(url); return !r.ok && !(r.headers.get('content-type') || '').includes('text/html') } catch { return true } }
    return {
      deck: await failed('data/a1_saludos_despedidas.json'),
      outside: await failed('/other-project/sentinel'),
      kept: await (await (await caches.open('other-project-test')).match('/sentinel')).text(),
      scope: (await navigator.serviceWorker.getRegistration()).scope,
    }
  })
  assert.ok(result.deck && result.outside)
  assert.equal(result.kept, 'keep')
  assert.equal(result.scope, base)
  await context.setOffline(false)
  const response = await reopened.request.get(base + 'data/a1_saludos_despedidas.json')
  assert.ok(response.ok())
  console.log('Content descriptor verified: online/offline, anchor integrity, wrong bundle, corruption/eviction and repair, no first-visit payload requests')
  console.log('Browser shell verified: controlled, offline reload/reopen, query, content excluded, isolated cache, reconnect')
} finally {
  await browser.close()
}
