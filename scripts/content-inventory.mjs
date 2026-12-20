import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { statSync, readFileSync, readdirSync } from 'node:fs'
import { MODULES, LEVELS } from '../src/data/modules.js'
import { CONTENT_LANGUAGES } from '../src/pwa/contentManifest.js'

// Classify image URLs using the same scope in source generation and actual dist audit.
export function classifyContentImage(value, root, directory) {
  const url = new URL(value, 'https://example.invalid/fluentia-app/')
  if (url.origin !== 'https://example.invalid' || !url.pathname.startsWith('/fluentia-app/')) return 'externalOrOutOfScope'
  return statSync(new URL(directory + '/' + url.pathname.slice('/fluentia-app/'.length), root), { throwIfNoEntry: false })?.isFile()
    ? 'optionalLocalPresent' : 'optionalLocalMissing'
}

export function collectContent(root = new URL('../', import.meta.url)) {
  const read = path => readFileSync(new URL(path, root))
  const json = path => JSON.parse(read(path))
  const hash = bytes => createHash('sha256').update(bytes).digest('hex')
  const sorted = values => [...values].sort()
  const languages = CONTENT_LANGUAGES
  const present = value => typeof value === 'string' && Boolean(value.trim())
  const available = MODULES.filter(module => module.available)
  const files = available.map(module => module.file)
  assert.equal(new Set(MODULES.map(module => module.id)).size, MODULES.length, 'Duplicate module ID')
  assert.equal(new Set(files).size, files.length, 'Duplicate deck file')
  assert.deepEqual(sorted(readdirSync(new URL('dist/data/', root)).filter(file => file.endsWith('.json'))), sorted(files), 'Dist deck inventory differs from catalog')
  assert.deepEqual(sorted(readdirSync(new URL('public/data/', root)).filter(file => file.endsWith('.json'))), sorted(files), 'Source deck inventory differs from catalog')

  const resources = []
  const counts = json('src/data/cardCounts.json')
  const coverage = Object.fromEntries(languages.map(lang => [lang, {
    translations: 0, examples: 0, partialExamples: 0, partialDecks: [], unavailableDecks: [], firstCardMissing: [],
  }]))
  const levels = Object.fromEntries(LEVELS.map(({ id }) => [id, { decks: 0, cards: 0 }]))
  const decks = new Map()
  const images = Object.fromEntries(['optionalLocalPresent', 'optionalLocalMissing', 'externalOrOutOfScope'].map(kind => [kind, { references: 0, urls: new Set() }]))
  const titleDifferences = []
  const repeatedGlobalIds = new Set()
  const globalIds = new Set()
  const reviewKeys = new Set()
  let cards = 0
  let colorCards = 0

  function resource(path, type, metadata = {}) {
    const bytes = read('dist/' + path)
    resources.push({ path, type, ...metadata, bytes: bytes.length, sha256: hash(bytes) })
    return bytes
  }
  function image(value) {
    if (!present(value)) return
    const kind = classifyContentImage(value, root, 'dist')
    images[kind].references++
    images[kind].urls.add(value)
  }

  for (const module of available) {
    assert.match(module.file, /^[a-z0-9_-]+\.json$/)
    const bytes = resource('data/' + module.file, 'deck', { moduleId: module.id })
    assert.ok(bytes.equals(read('public/data/' + module.file)), 'Copied deck differs: ' + module.id)
    const deck = JSON.parse(bytes)
    assert.equal(deck.level, module.level, 'Level mismatch: ' + module.id)
    assert.ok(present(deck.module), 'Missing deck title: ' + module.id)
    if (deck.module !== module.title) titleDifferences.push(module.id)
    const reviewKey = JSON.stringify([deck.level, deck.module])
    assert.ok(!reviewKeys.has(reviewKey), 'Duplicate deck review identity: ' + module.id)
    reviewKeys.add(reviewKey)
    assert.ok(Array.isArray(deck.cards) && deck.cards.length, 'Empty deck: ' + module.id)
    assert.equal(counts[module.file], deck.cards.length, 'Stale card count: ' + module.id)
    const ids = new Set()
    for (const card of deck.cards) {
      assert.ok(present(card.id) && present(card.es) && !ids.has(card.id), 'Invalid/duplicate card: ' + module.id)
      ids.add(card.id)
      if (globalIds.has(card.id)) repeatedGlobalIds.add(card.id)
      globalIds.add(card.id)
      image(card.image_url)
      if (card.hex) colorCards++
    }
    decks.set(module.id, deck.cards)
    cards += deck.cards.length
    levels[module.level].decks++
    levels[module.level].cards += deck.cards.length
    for (const lang of languages) {
      const stats = coverage[lang]
      const translated = deck.cards.filter(card => present(card.translations?.[lang]))
      stats.translations += translated.length
      if (!translated.length) stats.unavailableDecks.push(module.id)
      else if (translated.length !== deck.cards.length) stats.partialDecks.push({ moduleId: module.id, translated: translated.length, total: deck.cards.length })
      if (!present(deck.cards[0].translations?.[lang])) stats.firstCardMissing.push(module.id)
      for (const card of deck.cards) {
        const example = card.examples?.[lang]
        if (present(example?.es) && present(example?.text)) stats.examples++
        else if (present(example?.es) || present(example?.text)) stats.partialExamples++
      }
    }
  }
  assert.deepEqual(sorted(Object.keys(counts)), sorted(files), 'Card count inventory differs')
  // Until per-card availability is supported end-to-end, fail closed on partial decks.
  for (const lang of languages) assert.equal(coverage[lang].partialDecks.length, 0,
    'Partial translation deck (' + lang + '): ' + JSON.stringify(coverage[lang].partialDecks))

  const assets = readdirSync(new URL('dist/assets/', root))
  const bundle = assets.filter(file => file.endsWith('.js')).map(file => read('dist/assets/' + file).toString()).join('\n')
  const indexPaths = sorted(new Set(Array.from(bundle.matchAll(/\/fluentia-app\/(assets\/[^"'\s]+\.json)/g), match => match[1])))
  assert.deepEqual(indexPaths, sorted(assets.filter(file => file.endsWith('.json')).map(file => 'assets/' + file)), 'Index URLs differ from build')
  assert.equal(indexPaths.length, languages.length)
  for (const lang of languages) {
    // Identify index by actual compiled URL and exact generated bytes, not by a guessed hash.
    const source = read('src/data/card-search/' + lang + '.json')
    const matches = indexPaths.filter(path => read('dist/' + path).equals(source))
    assert.equal(matches.length, 1, 'Missing/ambiguous index: ' + lang)
    const index = JSON.parse(resource(matches[0], 'index', { language: lang }))
    const expected = {}
    for (const [id, deckCards] of decks) {
      const rows = deckCards.filter(card => present(card.translations?.[lang])).map(card => {
        const row = [card.id, card.es, card.translations[lang]]
        const example = card.examples?.[lang]
        if (present(example?.es) && present(example?.text)) row.push(example.es, example.text)
        return row
      })
      if (rows.length) expected[id] = rows
    }
    assert.ok(isDeepStrictEqual(index, expected), 'Index rows differ from cards: ' + lang)
  }
  assert.equal(new Set(resources.map(entry => entry.path)).size, resources.length)
  resources.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  const payloadBytes = resources.reduce((total, entry) => total + entry.bytes, 0)
  assert.deepEqual(json('src/data/optionalMissingImages.json'), sorted(images.optionalLocalMissing.urls), 'Generated missing-image inventory differs from dist')
  return {
    schemaVersion: 1,
    catalog: { entries: MODULES.length, decks: available.length, pending: MODULES.length - available.length, cards, levels },
    coverage, repeatedGlobalIds: sorted(repeatedGlobalIds), titleDifferences, colorCards,
    images: Object.fromEntries(Object.entries(images).map(([kind, { references, urls }]) => [kind, { references, urls: sorted(urls) }])),
    payloadBytes,
    deckBytes: resources.filter(entry => entry.type === 'deck').reduce((total, entry) => total + entry.bytes, 0),
    indexBytes: resources.filter(entry => entry.type === 'index').reduce((total, entry) => total + entry.bytes, 0),
    contentId: hash(JSON.stringify(resources)),
    resources,
  }
}
