import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MODULES } from '../src/data/modules.js'
import { prepareCardSearch, cardSearchPage } from '../src/utils/cardSearch.js'
import { readPrecache, verifyContentDescriptor } from './content-build.mjs'

const modules = [{ id: 'fixture', title: 'Viajes' }]
const rows = [
  ['a', 'Hola', 'Hello'],
  ['b', 'Hola amigo', 'Hello friend'],
  ['c', 'Holanda', 'Netherlands'],
  ['d', 'Saludo', 'Greeting', 'Dile hola', 'Say hello'],
  ['e', 'Buenos días', 'Good morning', 'Hola amigo', 'Hello friend'],
  ...Array.from({ length: 12 }, (_, i) => ['x' + i, 'Hola', 'Hello']),
]
const index = prepareCardSearch({ fixture: rows }, modules)
const query = (query, page = 1) => cardSearchPage({ index, query, page })
const first = query('HÓLA'), second = query('hola', 2), third = query('hola', 3)
assert.equal(first.count, 17)
assert.deepEqual(first.rows.map(row => row.id), ['a','x0','x1','x2','x3','x4','x5','x6'])
assert.deepEqual(second.rows.map(row => row.id), ['x7','x8','x9','x10','x11','b','c','d'])
assert.deepEqual(third.rows.map(row => row.id), ['e'])
assert.ok(third.rows[0].showExample)
assert.equal(query('viajes').count, 0)
assert.equal(query('hola viajes').count, 17)
assert.equal(query('hola', 0).current, 1)
assert.equal(query('hola', 999).current, 3)
assert.equal(query('h').count, 0)

const { descriptor } = await verifyContentDescriptor(readPrecache())
for (const entry of descriptor.resources.filter(entry => entry.type === 'index')) {
  const started = performance.now()
  const prepared = prepareCardSearch(JSON.parse(readFileSync('dist/' + entry.path)), MODULES.filter(module => module.available))
  assert.equal(prepared.length, descriptor.catalog.cards)
  const preparedMs = performance.now() - started
  const samples = []
  for (const term of ['hola', 'de', 'viaje', 'año']) {
    const start = performance.now()
    const result = cardSearchPage({ index: prepared, query: term, page: 1 })
    samples.push(Math.round((performance.now() - start) * 100) / 100)
    assert.ok(result.rows.length <= 8 && result.rows.every((row, i, a) => i === 0 || row.score <= a[i - 1].score))
    if (term === 'hola') assert.ok(result.count > 0)
  }
  console.log(JSON.stringify({ language: entry.language, bytes: entry.bytes, rows: prepared.length, prepareMs: Math.round(preparedMs), queryMs: samples }))
}
console.log('Card search verified: stable score order, page boundaries, normalization, topic narrowing, examples and five real indexes')
