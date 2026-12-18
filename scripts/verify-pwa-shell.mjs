import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext()
const base = 'http://127.0.0.1:4173/fluentia-app/'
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
  assert.ok(inventory.urls.every(url => !new URL(url).pathname.endsWith('.json') && !new URL(url).pathname.includes('/data/')))
  await context.setOffline(true)
  await page.reload()
  await page.locator('.brand h1').waitFor()
  assert.equal(await page.title(), 'Fluentia')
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
  console.log('Browser shell verified: controlled, offline reload/reopen, query, content excluded, isolated cache, reconnect')
} finally {
  await browser.close()
}
