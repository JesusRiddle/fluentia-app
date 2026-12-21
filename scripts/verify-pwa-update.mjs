import { openSettings, closeSettings, checkShell, verifySettingsLayout } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, extname } from 'node:path'

const temp = mkdtempSync(join(tmpdir(), 'fluentia-update-'))
const source = 'package.json'
const original = readFileSync(source, 'utf8')
const currentVersion = JSON.parse(original).version
const nextVersion = '99.0.0'
const notesPath = 'src/pwa/release-notes.json'
const originalNotes = readFileSync(notesPath, 'utf8')
const nextChanges = ['Primera mejora de prueba.', 'Segunda mejora de prueba.']
const first = join(temp, 'first')
const second = join(temp, 'second')
const prefix = '/fluentia-app/'
let server, browser
try {
  cpSync('dist', first, { recursive: true })
  // Generate a real second build with distinct content hashes.
  try {
    writeFileSync(source, original.replace(`"version": "${currentVersion}"`, `"version": "${nextVersion}"`))
    writeFileSync(notesPath, JSON.stringify({ ...JSON.parse(originalNotes), [nextVersion]: nextChanges }, null, 2) + '\n')
    const build = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' })
    assert.equal(build.status, 0)
    cpSync('dist', second, { recursive: true })
  } finally {
    writeFileSync(source, original)
    writeFileSync(notesPath, originalNotes)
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
  await openSettings(a)
  await a.getByText('Versión actual: ' + currentVersion, { exact: true }).waitFor()
  assert.equal(await a.getByRole('button', { name: 'Actualizar ahora', exact: true }).count(), 0)
  assert.equal(await a.getByRole('button', { name: 'Ver cambios', exact: true }).count(), 0)
  await a.getByRole('button', { name: 'Buscar actualizaciones', exact: true }).click()
  await a.getByText('Fluentia está al día.', { exact: true }).waitFor()
  await context.setOffline(true)
  await a.getByText('Conéctate a internet para buscar actualizaciones.', { exact: true }).waitFor()
  assert.equal(await a.getByRole('button', { name: 'Buscar actualizaciones', exact: true }).isDisabled(), true)
  await context.setOffline(false)
  await closeSettings(a)
  const b = await context.newPage()
  await b.goto(base)
  await openSettings(b)
  await b.getByText('App lista para abrir sin internet', { exact: true }).waitFor()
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
  await a.getByText('No se pudo actualizar.', { exact: false }).waitFor({ timeout: 30000 })
  await closeSettings(a)
  await a.locator('.study-timer-btn.is-running').waitFor()
  await a.getByRole('button', { name: '← Regresar', exact: true }).waitFor()
  failAssets = false
  await openSettings(a)
  await a.getByRole('button', { name: 'Buscar actualizaciones' }).click()
  await a.getByText('Nueva versión disponible.', { exact: true }).waitFor({ timeout: 30000 })
  await b.getByText('Nueva versión disponible.', { exact: true }).waitFor({ timeout: 30000 })
  await a.getByText('Versión actual: ' + currentVersion, { exact: true }).waitFor()
  await a.getByText('Versión disponible: ' + nextVersion, { exact: true }).waitFor()
  await b.getByText('Versión disponible: ' + nextVersion, { exact: true }).waitFor()
  assert.ok(await a.getByRole('button', { name: 'Buscar actualizaciones', exact: true }).isVisible())
  assert.equal(await a.locator('.update-version').count(), 2)
  const formats = await a.locator('.update-version strong').evaluateAll(nodes => nodes.map(node => {
    const style = getComputedStyle(node)
    return [style.fontSize, style.fontWeight, style.color, style.textAlign]
  }))
  assert.deepEqual(formats[0], formats[1], 'Version numbers must use identical formatting')
  assert.equal(await a.getByRole('button', { name: 'Actualizar ahora' }).isDisabled(), true, 'Active study and timer must block activation')
  await a.getByRole('button', { name: 'Ver cambios' }).click()
  for (const change of nextChanges) await a.getByText(change, { exact: true }).waitFor()
  assert.equal(await a.getByRole('button', { name: 'Actualizar ahora' }).isDisabled(), true)
  await a.getByRole('button', { name: 'Ocultar cambios' }).click()
  await a.getByText(nextChanges[0], { exact: true }).waitFor({ state: 'hidden' })
  await a.getByRole('button', { name: 'Ver cambios' }).waitFor()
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
  await a.getByText('La app necesita reparación', { exact: true }).waitFor()
  await a.getByRole('button', { name: 'Reparar app' }).click()
  await a.getByText('No se pudo reparar la app.', { exact: false }).waitFor({ timeout: 35000 })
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
  // Explicit update in a separate isolated origin state: block other clients,
  // then reload the requesting idle app and retain its content and preferences.
  root = first
  const explicitContext = await browser.newContext()
  const client = await explicitContext.newPage()
  await client.goto(base)
  await openSettings(client)
  const control = client.getByRole('region', { name: 'Contenido sin conexión' })
  await control.getByRole('button', { name: 'Descargar contenido', exact: true }).click()
  await control.getByText('Contenido descargado', { exact: true }).waitFor({ timeout: 60000 })
  await closeSettings(client)
  await client.getByLabel('Idioma objetivo').selectOption('it')
  await client.evaluate(() => localStorage.setItem('fluentia:review-cards:v1', '{"explicit":["2"]}'))
  const other = await explicitContext.newPage()
  await other.goto(base)
  await checkShell(other)
  root = second
  await client.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update())
  await openSettings(client)
  const updateButton = client.getByRole('button', { name: 'Actualizar ahora', exact: true })
  await updateButton.waitFor()
  await client.getByText('Versión disponible: ' + nextVersion, { exact: true }).waitFor()
  assert.ok(await client.getByRole('button', { name: 'Buscar actualizaciones', exact: true }).isDisabled())
  const originalViewport = client.viewportSize()
  // Test the actual waiting worker with content downloaded, including short and tall mobile viewports.
  for (const viewport of [{ width: 390, height: 780 }, { width: 320, height: 568 }]) {
    await client.setViewportSize(viewport)
    await verifySettingsLayout(client, { fit: viewport.width === 390 })
    const separated = await client.locator('.settings-update button').evaluateAll(nodes => {
      const rects = nodes.map(node => node.getBoundingClientRect())
      return rects.length === 3 && rects.every(rect => rect.height >= 44) &&
        rects.every((a, i) => rects.slice(i + 1).every(b =>
          a.right + 5 <= b.left || b.right + 5 <= a.left ||
          a.bottom + 5 <= b.top || b.bottom + 5 <= a.top))
    })
    assert.ok(separated, 'Waiting update buttons must not overlap and must have adequate touch targets')
    await client.getByRole('button', { name: 'Ver cambios', exact: true }).click()
    for (const change of nextChanges) await client.getByText(change, { exact: true }).waitFor()
    await verifySettingsLayout(client)
    await client.getByRole('button', { name: 'Ocultar cambios', exact: true }).click()
  }
  await client.setViewportSize(originalViewport)
  await updateButton.click()
  await client.getByText('Cierra las otras ventanas de Fluentia e inténtalo de nuevo.', { exact: true }).waitFor()
  assert.ok(await client.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting))
  await other.close()
  await closeSettings(client)
  const timer = client.getByRole('button', { name: /^Añadir 10 minutos al temporizador/ })
  await timer.click()
  await openSettings(client)
  assert.equal(await updateButton.isDisabled(), true, 'Timer alone must block activation')
  await closeSettings(client)
  await timer.press('Delete')
  await client.getByRole('dialog').getByRole('button', { name: 'Sí', exact: true }).click()
  await openSettings(client)
  const secondScript = readFileSync(join(second, 'index.html'), 'utf8').match(/src="([^"]+\.js)"/)[1]
  await Promise.all([client.waitForEvent('framenavigated', { predicate: frame => frame === client.mainFrame() }), updateButton.click()])
  await client.locator('script[src="' + secondScript + '"]').waitFor({ state: 'attached' })
  await openSettings(client)
  await client.getByText('Versión actual: ' + nextVersion, { exact: true }).waitFor()
  assert.ok(await client.getByRole('button', { name: 'Buscar actualizaciones', exact: true }).isVisible())
  assert.equal(await client.getByRole('button', { name: 'Actualizar ahora', exact: true }).count(), 0)
  assert.equal(await client.getByRole('button', { name: 'Ver cambios', exact: true }).count(), 0)
  await control.getByText('Contenido descargado', { exact: true }).waitFor()
  assert.equal(await client.getByLabel('Idioma objetivo').inputValue(), 'it')
  assert.equal(await client.evaluate(() => localStorage.getItem('fluentia:review-cards:v1')), '{"explicit":["2"]}')
  await explicitContext.close()
  console.log('Update verified: two real builds, failed install, waiting, release notes, active study/timer, two clients, natural and explicit guarded activation, preferences and cache isolation')
} finally {
  await browser?.close()
  server?.close()
  rmSync(temp, { recursive: true, force: true })
}
