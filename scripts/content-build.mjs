import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { collectContent } from './content-inventory.mjs'
import { CONTENT_SCHEMA, DESCRIPTOR_PATH, contentIdentity, shellIdentity, validateContentManifest } from '../src/pwa/contentManifest.js'

const root = new URL('../', import.meta.url)
const read = (path, base = root) => readFileSync(new URL('dist/' + path, base))
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
export const integrity = bytes => 'sha256-' + createHash('sha256').update(bytes).digest('base64')

// Workbox embeds one literal JSON array. Fail closed if its emitted format changes.
export function readPrecache(base = root) {
  const sw = read('sw.js', base).toString()
  const matches = [...sw.matchAll(/\[(?:\{[^{}]*"url":"[^"]+"[^{}]*\},?)+\]/g)]
    .map(match => JSON.parse(match[0])).filter(entries => entries.some(entry => entry.url === 'index.html'))
  assert.equal(matches.length, 1, 'Expected exactly one injected precache manifest')
  return matches[0]
}

export async function describeContent(entries, base = root) {
  const report = collectContent(base)
  const html = read('index.html', base).toString()
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="\/fluentia-app\/(assets\/[^"]+\.js)"[^>]*>/g)]
  assert.equal(scripts.length, 1, 'Expected one application entry bundle')
  const bundlePath = scripts[0][1]
  assert.ok(entries.some(entry => entry.url === bundlePath), 'Application bundle not in shell')
  const { resources, payloadBytes, images, catalog: { entries: catalogEntries, decks, pending, cards } } = report
  const descriptor = await validateContentManifest({
    schemaVersion: CONTENT_SCHEMA,
    contentId: await contentIdentity(resources),
    shellId: await shellIdentity(entries),
    bundlePath, payloadBytes, resources,
    catalog: { entries: catalogEntries, decks, pending, cards },
    images: Object.fromEntries(Object.entries(images).map(([key, image]) => [key, image.urls])),
  })
  const bytes = Buffer.from(JSON.stringify(descriptor) + '\n')
  return { descriptor, bytes, path: 'content/manifest-' + sha256(bytes) + '.json' }
}

export async function addContentDescriptor(entries) {
  const shell = entries.map(entry => ({ ...entry, integrity: integrity(read(entry.url)) }))
  assert.ok(!shell.some(entry => DESCRIPTOR_PATH.test(entry.url)), 'Unexpected descriptor in shell glob')
  const { bytes, path } = await describeContent(shell)
  mkdirSync(new URL('dist/content/', root), { recursive: true })
  writeFileSync(new URL('dist/' + path, root), bytes)
  return { manifest: [...shell, { url: path, revision: null, integrity: integrity(bytes) }], warnings: [] }
}

export async function verifyContentDescriptor(entries, base = root) {
  const anchors = entries.filter(entry => DESCRIPTOR_PATH.test(entry.url))
  assert.equal(anchors.length, 1, 'Missing/duplicate descriptor anchor')
  const anchor = anchors[0]
  const bytes = read(anchor.url, base)
  assert.equal(anchor.integrity, integrity(bytes), 'Descriptor anchor digest mismatch')
  assert.equal(anchor.url, 'content/manifest-' + sha256(bytes) + '.json', 'Descriptor filename mismatch')
  const descriptor = await validateContentManifest(JSON.parse(bytes))
  const expected = await describeContent(entries.filter(entry => entry !== anchor), base)
  assert.ok(bytes.equals(expected.bytes), 'Descriptor differs from build inventory')
  assert.deepEqual(readdirSync(new URL('dist/content/', base)), [anchor.url.split('/').at(-1)], 'Unexpected descriptor files')
  return { descriptor, path: anchor.url }
}
