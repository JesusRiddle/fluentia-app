import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { contentIdentity, validateContentManifest } from '../src/pwa/contentManifest.js'
import { integrity, readPrecache, sha256, verifyContentDescriptor } from './content-build.mjs'

const entries = readPrecache()
const { descriptor, path } = await verifyContentDescriptor(entries)
const clone = () => structuredClone(descriptor)
const reject = async mutate => {
  const value = clone()
  mutate(value)
  if (Array.isArray(value.resources)) value.contentId = await contentIdentity(value.resources)
  await assert.rejects(validateContentManifest(value))
}
for (const route of ['../outside.json', '/data/test.json', 'data/../test.json', 'data/%2e%2e/test.json', 'data/test.json?x=1', 'data/test.json#x', 'https://example.invalid/a.json', 'data\\test.json']) {
  await reject(value => { value.resources.find(entry => entry.type === 'deck').path = route })
}
await reject(value => { value.schemaVersion = 2 })
await reject(value => { value.resources.push(value.resources[0]) })
await reject(value => { value.resources[0].bytes = -1 })
await reject(value => { value.resources[0].bytes++ })
await reject(value => { value.resources[0].sha256 = 'bad' })
await reject(value => { value.resources.reverse() })
await reject(value => { value.bundlePath = '../index.js' })
await reject(value => { value.catalog.decks++ })
await reject(value => { value.images.optionalLocalPresent = [...value.images.optionalLocalMissing] })
await assert.rejects(validateContentManifest({ ...descriptor, contentId: '0'.repeat(64) }))
await assert.rejects(verifyContentDescriptor(entries.filter(entry => entry.url !== path)), /anchor/)
await assert.rejects(verifyContentDescriptor(entries.map(entry => entry.url === path ? { ...entry, integrity: 'sha256-invalid' } : entry)), /digest/)

// A clean isolated copy exercises actual Vite/Workbox builds without editing educational source.
const folder = mkdtempSync(join(tmpdir(), 'fluentia-content-'))
const base = pathToFileURL(folder + '/')
const build = () => {
  const result = spawnSync('npm', ['run', 'build'], { cwd: folder, stdio: 'inherit' })
  assert.equal(result.status, 0, 'Fixture build failed')
}
try {
  for (const file of ['src', 'scripts', 'public', 'index.html', 'vite.config.js', 'package.json', 'package-lock.json']) {
    cpSync(file, join(folder, file), { recursive: true })
  }
  symlinkSync(resolve('node_modules'), join(folder, 'node_modules'), 'dir')
  build()
  const same = await verifyContentDescriptor(readPrecache(base), base)
  assert.equal(same.path, path, 'Identical builds produced different descriptor')
  assert.deepEqual(same.descriptor, descriptor)
  const deck = descriptor.resources.find(entry => entry.type === 'deck')
  const deckSource = join(folder, 'public', deck.path)
  writeFileSync(deckSource, readFileSync(deckSource).toString() + '\n')
  build()
  const changedEntries = readPrecache(base)
  const changed = await verifyContentDescriptor(changedEntries, base)
  assert.notEqual(changed.descriptor.contentId, descriptor.contentId, 'Changed deck bytes did not invalidate content')
  assert.equal(changed.descriptor.shellId, descriptor.shellId, 'Only deck bytes changed')
  assert.notEqual(changed.path, path)
  assert.equal(changed.descriptor.payloadBytes, descriptor.payloadBytes + 1)

  // Descriptor with self-consistent but incorrect resource bytes and forged anchor must fail independent inventory verification.
  const forged = structuredClone(changed.descriptor)
  forged.resources[0].sha256 = '0'.repeat(64)
  forged.contentId = await contentIdentity(forged.resources)
  const bytes = Buffer.from(JSON.stringify(forged) + '\n')
  const forgedPath = 'content/manifest-' + sha256(bytes) + '.json'
  rmSync(join(folder, 'dist/content'), { recursive: true })
  mkdirSync(join(folder, 'dist/content'))
  writeFileSync(join(folder, 'dist', forgedPath), bytes)
  const forgedEntries = changedEntries.map(entry => entry.url === changed.path ? { url: forgedPath, revision: null, integrity: integrity(bytes) } : entry)
  await assert.rejects(verifyContentDescriptor(forgedEntries, base), /differs from build inventory/)
  // A missing descriptor (even with a valid anchor) is rejected.
  assert.equal(readdirSync(join(folder, 'dist/content')).length, 1)
  rmSync(join(folder, 'dist', forgedPath))
  await assert.rejects(verifyContentDescriptor(forgedEntries, base))
  // Restore the real anchor and verify copied deck mismatch and duplicate card IDs.
  writeFileSync(join(folder, 'dist', changed.path), JSON.stringify(changed.descriptor) + '\n')
  const delivered = join(folder, 'dist', deck.path)
  const original = readFileSync(delivered)
  writeFileSync(delivered, '{}')
  await assert.rejects(verifyContentDescriptor(changedEntries, base), /Copied deck differs/)
  const invalidDeck = JSON.parse(original)
  invalidDeck.cards[1].id = invalidDeck.cards[0].id
  const invalidBytes = JSON.stringify(invalidDeck)
  writeFileSync(deckSource, invalidBytes)
  writeFileSync(delivered, invalidBytes)
  await assert.rejects(verifyContentDescriptor(changedEntries, base), /Invalid\/duplicate card/)
  writeFileSync(delivered, original)
  writeFileSync(deckSource, original)
  const partial = JSON.parse(original)
  delete partial.cards[1].translations.en
  const partialBytes = JSON.stringify(partial)
  writeFileSync(deckSource, partialBytes)
  writeFileSync(delivered, partialBytes)
  await assert.rejects(verifyContentDescriptor(changedEntries, base), /Partial translation deck/)
  writeFileSync(delivered, original)
  writeFileSync(deckSource, original)
  const index = changed.descriptor.resources.find(entry => entry.type === 'index')
  const indexFile = join(folder, 'dist', index.path)
  const indexSource = join(folder, 'src/data/card-search', index.language + '.json')
  const rows = JSON.parse(readFileSync(indexFile))
  Object.values(rows)[0][0][0] = 'nonexistent_id'
  const badIndex = JSON.stringify(rows) + '\n'
  writeFileSync(indexFile, badIndex)
  writeFileSync(indexSource, badIndex)
  await assert.rejects(verifyContentDescriptor(changedEntries, base), /Index rows differ from cards/)
} finally {
  rmSync(folder, { recursive: true, force: true })
}
console.log('Content manifest verified: deterministic builds, changed payload, invalid schema/routes/digests/IDs, missing/forged anchor')
