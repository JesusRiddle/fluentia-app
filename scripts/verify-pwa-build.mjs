import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { integrity, readPrecache, verifyContentDescriptor } from './content-build.mjs'

const release = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
const releaseNotes = JSON.parse(readFileSync(new URL('../src/pwa/release-notes.json', import.meta.url), 'utf8'))
assert.ok(Object.hasOwn(releaseNotes, release), 'Missing notes for the current release: ' + release)
for (const [version, changes] of Object.entries(releaseNotes)) {
  assert.match(version, /^\d+\.\d+\.\d+$/)
  assert.ok(Array.isArray(changes) && changes.length > 0 && changes.every(change => typeof change === 'string' && change.trim()), 'Invalid release notes: ' + version)
}
const read = path => readFileSync(new URL('../dist/' + path, import.meta.url))
const html = read('index.html').toString()
const manifest = JSON.parse(read('manifest.webmanifest'))
const sw = read('sw.js').toString()
assert.equal(manifest.scope, '/fluentia-app/')
assert.equal(manifest.start_url, manifest.scope)
assert.equal(manifest.id, manifest.scope)
assert.equal((html.match(/rel=["']manifest["']/g) || []).length, 1)
assert.ok(html.includes('/fluentia-app/manifest.webmanifest'))
assert.ok(!html.includes('registerSW') && !html.includes('serviceWorker.register'))
assert.ok(!sw.includes('__WB_MANIFEST'))
assert.ok(sw.includes('fluentia-app') && sw.includes('shell-v1'))
assert.ok(!existsSync(new URL('../dist/registerSW.js', import.meta.url)))

const entries = readPrecache()
const { path, descriptor } = await verifyContentDescriptor(entries)
const assets = readdirSync(new URL('../dist/assets/', import.meta.url))
const shellPaths = new Set(['index.html', 'favicon.svg', 'manifest.webmanifest', ...manifest.icons.map(icon => icon.src), 'icons/apple-touch-icon.png', ...assets.filter(asset => /\.(js|css)$/.test(asset)).map(asset => 'assets/' + asset), path])
assert.deepEqual(entries.map(entry => entry.url).sort(), [...shellPaths].sort(), 'Unexpected or missing precache entries')
let total = 0
for (const entry of entries) {
  const bytes = read(entry.url)
  total += bytes.length
  assert.equal(entry.integrity, integrity(bytes), 'Wrong integrity: ' + entry.url)
}
assert.ok(total < 1024 * 1024, 'Shell exceeds 1 MiB budget')
console.log('Shell budget: ' + total + ' bytes; all SHA-256 values verified')
console.log('PWA build verified: exact scoped shell, descriptor and explicit registration; ' + descriptor.resources.length + ' payloads excluded')
