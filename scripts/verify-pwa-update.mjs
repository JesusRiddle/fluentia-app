import { openSettings, closeSettings, checkShell } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, extname } from 'node:path'

const temp = mkdtempSync(join(tmpdir(), 'fluentia-update-'))
const source = 'src/components/UpdateNotice.jsx'
const original = readFileSync(source, 'utf8')
const first = join(temp, 'first')
const second = join(temp, 'second')
const prefix = '/fluentia-app/'
let server, browser
try {
  cpSync('dist', first, { recursive: true })
  // Generate a real second build with distinct content hashes.
  try {
    writeFileSync(source, original.replace('Nueva versión disponible.', 'Nueva versión disponible (segunda compilación).'))
    const build = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' })
    assert.equal(build.status, 0)
    cpSync('dist', second, { recursive: true })
  } finally {
    writeFileSync(source, original)
    rmSync('dist', { recursive: true, force: true })
    cpSync(first, 'dist', { recursive: true })
  }
  const descriptor = folder => JSON.parse(readFileSync(join(folder, 'content', readdirSync(join(folder, 'content'))[0]), 'utf8'))
  const oldContent = descriptor(first), newContent = descriptor(second)
  assert.equal(oldContent.contentId, newContent.contentId, 'UI change invalidated unchanged payload')
  assert.notEqual(oldContent.shellId, newContent.shellId, 'UI change did not change shell identity')
  assert.notEqual(oldContent.bundlePath, newContent.bundlePath)
  let root = first
  let failAssets = false
  const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml' }
  server = createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname
    if (!pathname.startsWith(prefix)) { res.writeHead(404).end(); return }
    const relative = pathname.slice(prefix.length) || 'index.html'
    const path = resolve(root, relative)
    if (!path.startsWith(root + '/') || (failAssets && relative.startsWith('assets/') && relative.endsWith('.js'))) {
      res.writeHead(503).end(); return
    }
    try {
      res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
      res.end(readFileSync(path))
    } catch { res.writeHead(404).end() }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port + prefix
  browser = await chromium.launch()
  const context = await browser.newContext()
  const a = await context.newPage()
  await a.goto(base)
  await checkShell(a)
  const b = await context.newPage()
  await b.goto(base)
  await openSettings(b)
  await b.getByText('Aplicación base disponible sin conexión', { exact: true }).waitFor()
  await a.getByLabel('Idioma objetivo').selectOption('fr')
  await a.getByLabel('Buscar tema').fill('saludos')
  await a.getByRole('button', { name: /^Flashcards:/ }).first().click()
  await a.getByRole('button', { name: '← Regresar', exact: true }).waitFor()
  await a.getByRole('button', { name: /^Añadir 10 minutos al temporizador/ }).click()
  await a.locator('.study-timer-btn.is-running').waitFor()
  await a.evaluate(async () => {
    localStorage.setItem('fluentia:review-cards:v1', '{"test":["1"]}')
    await (await caches.open('other-project-test')).put('/sentinel', new Response('keep'))
  })
  root = second
  failAssets = true
  await a.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update())
  await openSettings(a)
  await a.getByText('No se pudo comprobar o preparar la actualización.', { exact: false }).waitFor({ timeout: 30000 })
  await closeSettings(a)
  await a.locator('.study-timer-btn.is-running').waitFor()
  await a.getByRole('button', { name: '← Regresar', exact: true }).waitFor()
  failAssets = false
  await openSettings(a)
  await a.getByRole('button', { name: 'Reintentar actualización' }).click()
  await a.getByText('Nueva versión disponible.', { exact: true }).waitFor({ timeout: 30000 })
  await b.getByText('Nueva versión disponible.', { exact: true }).waitFor({ timeout: 30000 })
  await a.getByRole('button', { name: 'Más tarde' }).click()
  await a.getByRole('button', { name: 'Ver cómo actualizar' }).waitFor()
  await closeSettings(a)
  await a.locator('.study-timer-btn.is-running').waitFor()
  await a.getByRole('button', { name: '← Regresar', exact: true }).waitFor()
  // A missing old index must not be repaired with bytes from the new build.
  await a.evaluate(async () => {
    const name = (await caches.keys()).find(name => name.startsWith('fluentia-app-'))
    const cache = await caches.open(name)
    const keys = (await cache.keys()).filter(key => key.url.includes('/index.html'))
    // Identify the exact old index by the running document's script hash.
    const script = document.querySelector('script[type=module][src]').getAttribute('src')
    for (const key of keys) {
      const response = await cache.match(key)
      if ((await response.text()).includes(script)) await cache.delete(key)
    }
    window.dispatchEvent(new Event('focus'))
  })
  await openSettings(a)
  await a.getByText('Almacenamiento offline no verificado', { exact: true }).waitFor()
  await a.getByRole('button', { name: 'Reparar aplicación offline' }).click()
  await a.getByText('No se pudo reparar esta versión.', { exact: false }).waitFor({ timeout: 35000 })
  await closeSettings(a)
  await a.locator('.study-timer-btn.is-running').waitFor()
  await a.close()
  assert.ok(await b.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting))
  await b.close()
  // Opening a client too soon may keep the old worker alive; poll with all pages closed between attempts.
  let activated = false
  for (let i = 0; i < 15; i++) {
    const page = await context.newPage()
    await page.goto(base)
    await page.locator('.brand h1').waitFor()
    const state = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration()
      return { waiting: !!reg?.waiting, installing: !!reg?.installing, active: !!reg?.active }
    })
    if (state.active && !state.waiting && !state.installing) {
      await checkShell(page)
      assert.equal(await page.getByLabel('Idioma objetivo').inputValue(), 'fr')
      assert.equal(await page.evaluate(() => localStorage.getItem('fluentia:review-cards:v1')), '{"test":["1"]}')
      assert.equal(await page.evaluate(async () => (await (await caches.open('other-project-test')).match('/sentinel')).text()), 'keep')
      // The document must reference the second build's hashed JS.
      const html = readFileSync(join(second, 'index.html'), 'utf8')
      const script = html.match(/src="([^"]+\.js)"/)[1]
      assert.ok(await page.locator('script[src="' + script + '"]').count())
      const obsolete = readFileSync(join(first, 'index.html'), 'utf8').match(/src="([^"]+\.js)"/)[1]
      assert.notEqual(obsolete, script)
      assert.ok(await page.evaluate(async path => {
        const name = (await caches.keys()).find(name => name.startsWith('fluentia-app-'))
        const keys = await (await caches.open(name)).keys()
        return !keys.some(key => new URL(key.url).pathname === path)
      }, obsolete), 'Old hashed JS must be removed after activation')
      activated = true
      break
    }
    await page.close()
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  assert.ok(activated, 'New worker did not activate after all clients closed')
  console.log('Update verified: two real builds, failed install, waiting, postponement, active study/timer, two clients, natural activation, preferences and cache isolation')
} finally {
  await browser?.close()
  server?.close()
  rmSync(temp, { recursive: true, force: true })
}
