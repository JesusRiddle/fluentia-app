// Versioned, deterministic descriptor shared by the build and service worker.
export const CONTENT_SCHEMA = 1
export const CONTENT_LANGUAGES = ['en', 'fr', 'it', 'pt', 'de']
export const DESCRIPTOR_PATH = /^content\/manifest-([a-f0-9]{64})\.json$/
const HEX = /^[a-f0-9]{64}$/
const BUNDLE = /^assets\/[a-zA-Z0-9_-]+\.js$/
const DECK = /^data\/[a-z0-9_-]+\.json$/
const INDEX = /^assets\/[a-zA-Z0-9_-]+\.json$/
const ID = /^[a-z0-9_-]+$/
const IMAGE_GROUPS = ['optionalLocalPresent', 'optionalLocalMissing', 'externalOrOutOfScope']
const encoder = new TextEncoder()
const fail = () => { throw new Error('Invalid content manifest') }
const exactKeys = (object, keys) => object && typeof object === 'object' && !Array.isArray(object)
  && Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object, key))
const orderedUnique = values => values.every((value, i) => typeof value === 'string' && (!i || values[i - 1] < value))
const matches = (pattern, value) => typeof value === 'string' && pattern.test(value)
const integer = value => Number.isSafeInteger(value) && value > 0

export async function sha256Hex(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('')
}
export function contentIdentity(resources) {
  const canonical = resources.map(({ path, type, moduleId, language, bytes, sha256 }) => ({
    path, type, ...(type === 'deck' ? { moduleId } : { language }), bytes, sha256,
  }))
  return sha256Hex(encoder.encode(JSON.stringify({ schemaVersion: CONTENT_SCHEMA, resources: canonical })))
}
export function shellIdentity(entries) {
  const shell = entries.filter(entry => !DESCRIPTOR_PATH.test(entry.url))
    .map(({ url, integrity }) => ({ url, integrity })).sort((a, b) => a.url < b.url ? -1 : a.url > b.url ? 1 : 0)
  return sha256Hex(encoder.encode(JSON.stringify(shell)))
}

export async function validateContentManifest(value) {
  if (!exactKeys(value, ['schemaVersion', 'contentId', 'shellId', 'bundlePath', 'payloadBytes', 'resources', 'catalog', 'images'])
    || value.schemaVersion !== CONTENT_SCHEMA || !matches(HEX, value.contentId) || !matches(HEX, value.shellId)
    || !matches(BUNDLE, value.bundlePath) || !Array.isArray(value.resources) || !integer(value.payloadBytes)) fail()
  const paths = [], modules = new Set(), languages = new Set()
  let total = 0
  for (const entry of value.resources) {
    const deck = entry?.type === 'deck'
    if (!exactKeys(entry, ['path', 'type', deck ? 'moduleId' : 'language', 'bytes', 'sha256'])
      || !integer(entry.bytes) || !matches(HEX, entry.sha256) || typeof entry.path !== 'string') fail()
    if (deck) {
      if (!DECK.test(entry.path) || !matches(ID, entry.moduleId) || modules.has(entry.moduleId)) fail()
      modules.add(entry.moduleId)
    } else {
      if (entry.type !== 'index' || !INDEX.test(entry.path) || !CONTENT_LANGUAGES.includes(entry.language) || languages.has(entry.language)) fail()
      languages.add(entry.language)
    }
    paths.push(entry.path)
    total += entry.bytes
  }
  const c = value.catalog
  if (!orderedUnique(paths) || total !== value.payloadBytes || !Number.isSafeInteger(total)
    || languages.size !== CONTENT_LANGUAGES.length || !modules.size
    || !exactKeys(c, ['entries', 'decks', 'pending', 'cards']) || c.decks !== modules.size
    || !Number.isSafeInteger(c.pending) || c.pending < 0 || !integer(c.cards) || c.entries !== c.decks + c.pending
    || !exactKeys(value.images, IMAGE_GROUPS) || !IMAGE_GROUPS.every(key => Array.isArray(value.images[key]) && orderedUnique(value.images[key]))
    || new Set(IMAGE_GROUPS.flatMap(key => value.images[key])).size !== IMAGE_GROUPS.reduce((sum, key) => sum + value.images[key].length, 0)
    || await contentIdentity(value.resources) !== value.contentId) fail()
  return value
}
