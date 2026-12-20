import { openSettings, closeSettings, verifySettingsLayout } from './settings-test-helpers.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readPrecache, verifyContentDescriptor } from './content-build.mjs'

const { descriptor } = await verifyContentDescriptor(readPrecache())
const base = 'http://127.0.0.1:4173/fluentia-app/'
const origin = new URL(base).origin
const browser = await chromium.launch()
try {
  const context = await browser.newContext({ viewport: { width: 320, height: 800 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const start = performance.now()
  await page.goto(base)
  await openSettings(page)
  const shell = page.getByText('App lista para abrir sin internet', { exact: true })
  await shell.waitFor()
  const startupMs = performance.now() - start
  const control = page.getByRole('region', { name: 'Contenido sin conexión' })
  const ready = control.getByText('Contenido descargado', { exact: true })
  const cdp = await context.newCDPSession(page)
  const usage = () => cdp.send('Storage.getUsageAndQuota', { origin }).then(result => result.usage)
  const baselineUsage = await usage()
  const downloadStart = performance.now()
  await control.getByRole('button', { name: 'Descargar contenido', exact: true }).click()
  await ready.waitFor({ timeout: 60000 })
  const downloadedMs = performance.now() - downloadStart
  const downloadedUsage = await usage()
  const samples = []
  for (let i = 0; i < 3; i++) {
    const t = performance.now()
    const status = await page.evaluate(({ bundlePath, contentId }) => new Promise(resolve => {
      const channel = new MessageChannel()
      channel.port1.onmessage = e => { channel.port1.close(); resolve(e.data) }
      navigator.serviceWorker.controller.postMessage({ type: 'FLUENTIA_CONTENT_STATUS', bundlePath, contentId }, [channel.port2])
    }), descriptor)
    assert.equal(status.state, 'ready')
    samples.push(Math.round(performance.now() - t))
  }
  const bounds = descriptor.resources.map(entry => entry.bytes).sort((a,b) => b-a)
  console.log(JSON.stringify({ metric: 'content storage and verification', payloadBytes: descriptor.payloadBytes, startupMs: Math.round(startupMs),
    downloadMs: Math.round(downloadedMs), baselineUsage, downloadedUsage, verificationMs: samples,
    threeLargestPayloadBytes: bounds.slice(0, 3).reduce((a,b) => a+b, 0), largestIndexBytes: bounds[0] }))
  // Accessible names, focus, target size, actual contrast and layout in both themes.
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (let theme = 0; theme < 2; theme++) {
      await closeSettings(page)
      await page.getByRole('button', { name: 'Cambiar tema claro u oscuro' }).click()
      await verifySettingsLayout(page)
      const result = await control.evaluate(element => {
        const luma = color => {
          const [r,g,b] = color.match(/[\d.]+/g).slice(0,3).map(Number).map(v => v/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4)
          return .2126*r+.7152*g+.0722*b
        }
        const contrast = (fg,bg) => { const a=luma(fg), b=luma(bg); return (Math.max(a,b)+.05)/(Math.min(a,b)+.05) }
        const background = getComputedStyle(element).backgroundColor
        const texts = [...element.querySelectorAll('.content-info h2, .content-info p')]
        const buttons = [...element.querySelectorAll(':scope > .content-actions > button:not(:disabled)')]
        return { overflow: document.documentElement.scrollWidth > innerWidth,
          minContrast: Math.min(...texts.map(node => contrast(getComputedStyle(node).color, background)), ...buttons.map(node => contrast(getComputedStyle(node).color, getComputedStyle(node).backgroundColor))),
          minHeight: Math.min(...buttons.map(node => node.getBoundingClientRect().height)) }
      })
      assert.equal(result.overflow, false)
      assert.ok(result.minContrast >= 4.5, JSON.stringify(result))
      assert.ok(result.minHeight >= 44, JSON.stringify(result))
    }
  }
  const remove = control.getByRole('button', { name: 'Eliminar contenido', exact: true })
  assert.ok(await remove.evaluate(element => element.classList.contains('content-danger')))
  await remove.focus()
  await remove.press('Enter')
  const dialog = page.getByRole('dialog', { name: '¿Eliminar contenido descargado?' })
  await dialog.waitFor()
  assert.ok(await dialog.getByRole('button', { name: 'Conservar' }).evaluate(element => document.activeElement === element))
  assert.ok(await dialog.getByRole('button', { name: 'Eliminar descarga' }).evaluate(element => element.classList.contains('content-danger')))
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(await remove.evaluate(element => document.activeElement === element))
  await ready.waitFor()
  await closeSettings(page)
  await page.getByRole('button', { name: 'Palabras y frases', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Buscar palabras y frases' }).fill('hola')
  const cards = page.getByRole('button', { name: /^Abrir tarjeta:/ })
  await cards.first().waitFor()
  const heaps = []
  for (const lang of ['en','fr','it','pt','de']) {
    await page.getByLabel('Idioma objetivo').selectOption(lang)
    await page.locator('.home-card-translation[lang="' + lang + '"]').first().waitFor()
    // JS heap is sampled for the page, not total browser/worker memory.
    const { usedSize } = await cdp.send('Runtime.getHeapUsage')
    heaps.push({ language: lang, pageHeapBytes: usedSize })
  }
  console.log(JSON.stringify({ metric: 'search heap samples', heaps }))
  assert.deepEqual(errors, [])
  console.log('Content quality verified: timings, storage, heap observations, contrast, target size, responsive themes, keyboard focus and five-language search')
} finally { await browser.close() }
