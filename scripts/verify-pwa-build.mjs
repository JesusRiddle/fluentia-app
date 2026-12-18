import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, existsSync } from 'node:fs'

const read = (path) => readFileSync(new URL('../dist/' + path, import.meta.url), 'utf8')
const html = read('index.html')
const manifest = JSON.parse(read('manifest.webmanifest'))
const sw = read('sw.js')
assert.equal(manifest.scope, '/fluentia-app/')
assert.equal(manifest.start_url, manifest.scope)
assert.equal(manifest.id, manifest.scope)
assert.equal((html.match(/rel=["']manifest["']/g) || []).length, 1)
assert.ok(html.includes('/fluentia-app/manifest.webmanifest'))
assert.ok(!html.includes('registerSW') && !html.includes('serviceWorker.register'))
assert.ok(!sw.includes('__WB_MANIFEST'))
for (const path of ['index.html', 'favicon.svg', 'manifest.webmanifest', ...manifest.icons.map(icon => icon.src), 'icons/apple-touch-icon.png']) {
  assert.ok(sw.includes(path), 'Missing precache entry: ' + path)
}
const assets = readdirSync(new URL('../dist/assets/', import.meta.url))
for (const asset of assets) {
  if (/\.(js|css)$/.test(asset)) assert.ok(sw.includes(asset), 'Missing shell asset: ' + asset)
  if (asset.endsWith('.json')) assert.ok(!sw.includes(asset), 'Unexpected content index: ' + asset)
}
assert.ok(!sw.includes('data/'))
assert.ok(sw.includes('fluentia-app') && sw.includes('shell-v1'))
assert.ok(!existsSync(new URL('../dist/registerSW.js', import.meta.url)))
const shellPaths = ['index.html', 'favicon.svg', 'manifest.webmanifest', ...manifest.icons.map(icon => icon.src), 'icons/apple-touch-icon.png', ...assets.filter(asset => /\.(js|css)$/.test(asset)).map(asset => 'assets/' + asset)]
let total = 0
for (const path of new Set(shellPaths)) {
  const bytes = readFileSync(new URL('../dist/' + path, import.meta.url))
  total += bytes.length
  const integrity = 'sha256-' + createHash('sha256').update(bytes).digest('base64')
  assert.ok(sw.includes(integrity), 'Missing matching integrity: ' + path)
}
assert.ok(total < 1024 * 1024, 'Shell exceeds 1 MiB budget')
console.log('Shell budget: ' + total + ' bytes; all SHA-256 values verified')
console.log('PWA build verified: scoped shell inventory, explicit registration only')
