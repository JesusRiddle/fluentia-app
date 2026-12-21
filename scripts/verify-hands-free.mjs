import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { buildHandsFreeSequence } from '../src/utils/handsFreeSequence.js'
import { createHandsFreeSession } from '../src/utils/handsFreeSession.js'
import { createTtsEngine } from '../src/utils/ttsEngine.js'

const cards = [
  { es: 'hola', translations: { en: 'hello' }, examples: { en: { es: 'hola a todos', text: 'hello everyone' } } },
  { es: 'adiós', translations: { en: 'goodbye' } },
  { es: 'incompleta' }
]
const steps = buildHandsFreeSequence(cards, 'en', { recallSeconds: 1, betweenSeconds: 2, includeExamples: true })
assert.deepEqual(steps.map(s => s.text ?? s.ms), ['hola', 1000, 'hello', 'hola a todos', 1000, 'hello everyone', 2000, 'adiós', 1000, 'goodbye'])
assert.deepEqual(buildHandsFreeSequence(cards, 'xx'), [])
assert.equal(buildHandsFreeSequence(cards, 'en')[1].ms, 3000)
assert.equal(buildHandsFreeSequence(cards, 'en', { recallSeconds: NaN })[1].ms, 3000)

let voices = ['es-MX', 'en-US'].map(lang => ({ lang, localService: true }))
let callbacks, state
const spoken = []
const engine = createTtsEngine({
  available: true, getVoices: () => voices, cancel() {}, pause() {}, resume() {},
  speak(request, events) { spoken.push(request.text); callbacks = events; events.start() }
})
const session = createHandsFreeSession(engine, value => { state = value })
const first = steps.slice(0, 3)
const flush = async () => { await Promise.resolve(); mock.timers.tick(0) }
mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 })
try {
  session.start(first)
  assert.equal(state.status, 'playing')
  assert.equal(spoken.at(-1), 'hola')
  callbacks.end()
  await flush()
  assert.equal(state.index, 1)
  assert.equal(state.status, 'playing')
  mock.timers.tick(1000)
  await flush()
  assert.equal(spoken.at(-1), 'hello')
  callbacks.end()
  await flush()
  assert.equal(state.status, 'finished')
  assert.equal(state.index, 3)

  session.start(first)
  const stale = callbacks
  session.pause()
  stale.end()
  assert.equal(state.index, 0)
  session.resume()
  assert.equal(spoken.at(-1), 'hola')
  callbacks.pause()
  assert.equal(state.status, 'paused')
  session.resume()
  callbacks.error({ error: 'interrupted' })
  await flush()
  assert.equal(state.status, 'error')
  assert.equal(state.index, 0)

  session.start(first)
  callbacks.end()
  await flush()
  const other = Symbol()
  engine.speak({ owner: other, text: 'preview', locale: 'en-US' })
  assert.equal(state.status, 'error')
  assert.equal(engine.getState().owner, other)
  engine.cancel(other)

  session.start(first, 1)
  session.pause()
  mock.timers.tick(60000)
  assert.equal(state.status, 'finished')
  session.resume()
  assert.equal(state.status, 'finished')
  session.start(first)
  session.stop()
  callbacks.end()
  await flush()
  assert.equal(state.index, 0)
  // A single card loops with a positive round pause, even with zero configured pauses.
  const boundaries = []
  const single = buildHandsFreeSequence([{ id: 'one', es: 'hola', translations: { en: 'hello' } }], 'en', { recallSeconds: 0, betweenSeconds: 0 })
  session.start(single, 1, { repeat: true, nextCardId: 'one', roundPauseMs: 0, onBoundary: b => boundaries.push(b) })
  callbacks.end()
  await flush()
  mock.timers.tick(0)
  await flush()
  assert.equal(spoken.at(-1), 'hello')
  callbacks.end()
  await flush()
  assert.equal(boundaries[0].round, 2)
  assert.equal(boundaries[0].nextCardId, 'one')
  mock.timers.tick(999)
  assert.equal(state.round, 1)
  mock.timers.tick(1)
  await flush()
  assert.equal(state.round, 2)
  assert.equal(spoken.at(-1), 'hola')
  session.stop()
  session.start(single, 1, { repeat: true, deadline: Date.now() + 100, round: 3, nextCardId: 'one' })
  assert.equal(state.round, 3)
  mock.timers.tick(100)
  assert.equal(state.status, 'finished')
  // Simulate sixty minutes with a short deck without extending the original deadline.
  const hourStart = Date.now()
  const hourSpoken = spoken.length
  session.start(single, 60, { repeat: true, roundPauseMs: 60000 })
  for (let round = 1; round <= 60; round++) {
    assert.equal(state.status, 'playing')
    assert.equal(state.round, round)
    assert.equal(state.deadline, hourStart + 3600000)
    assert.equal(spoken.at(-1), 'hola')
    callbacks.end()
    await flush()
    mock.timers.tick(0)
    await flush()
    assert.equal(spoken.at(-1), 'hello')
    callbacks.end()
    await flush()
    mock.timers.tick(round === 60 ? 59999 : 60000)
    await flush()
  }
  assert.equal(state.status, 'playing')
  assert.equal(spoken.length - hourSpoken, 120)
  mock.timers.tick(1)
  assert.equal(state.status, 'finished')
  assert.equal(Date.now(), hourStart + 3600000)
  voices = voices.slice(0, 1)
  session.start(first)
  assert.equal(state.error, 'local-voice-unavailable')
} finally {
  session.stop()
  mock.timers.reset()
}
console.log('Hands-free sequence, natural completion, interruption, controls, deadline and local voices verified')
