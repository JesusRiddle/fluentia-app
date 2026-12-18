import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { createTtsEngine, TTS_LOCALES } from '../src/utils/ttsEngine.js'

let voices = Object.values(TTS_LOCALES).map(lang => ({ lang, name: lang, voiceURI: lang, localService: true }))
let events, request, saved
const adapter = {
  available: true,
  getVoices: () => voices,
  cancel() {},
  pause() {},
  resume() {},
  speak(value, callbacks) { request = value; events = callbacks; callbacks.start() }
}
const storage = { read: () => saved, write: (_, value) => { saved = value } }
const engine = createTtsEngine(adapter, storage)
const owner = Symbol()
for (const locale of Object.values(TTS_LOCALES)) {
  assert.equal(engine.speak({ owner, text: 'a / b', locale }), true)
  assert.equal(request.voice.lang, locale)
  assert.equal(request.text, 'a; b')
  events.end()
}
const alternate = { lang: 'en-GB', name: 'alternate', voiceURI: 'alternate', localService: true }
voices.push(alternate)
assert.equal(engine.setPreferredVoice('en-US', alternate), true)
assert.equal(createTtsEngine(adapter, storage).getPreferredVoice('en-US'), alternate)
assert.equal(engine.speak({ owner, text: 'hello', locale: 'en-US' }), true)
assert.equal(request.voice, alternate)
const stale = events
assert.equal(engine.cancel(Symbol()), false)
assert.equal(engine.pause(owner), true)
assert.equal(engine.getState().status, 'paused')
assert.equal(engine.resume(owner), true)
assert.equal(engine.speak({ owner, text: 'again', locale: 'en-US' }), true)
stale.end()
assert.equal(engine.getState().status, 'speaking')
events.error({ error: 'not-allowed' })
assert.equal(engine.getState().error, 'gesture-required')
voices = voices.filter(v => v !== alternate)
assert.equal(engine.speak({ owner, text: 'hello', locale: 'en-US' }), true)
assert.equal(request.voice.lang, 'en-US')
engine.cancel(owner)
voices = [{ lang: 'en-US', localService: false }]
assert.equal(engine.speak({ owner, text: 'hello', locale: 'en-US' }), false)
assert.equal(engine.getState().error, 'local-voice-unavailable')
assert.equal(createTtsEngine({ ...adapter, available: false }).speak({ owner, text: 'hello', locale: 'en-US' }), false)
assert.equal(createTtsEngine(adapter, { read() { throw Error() }, write() { throw Error() } }).getPreferredVoice('en-US'), null)
voices = [{ lang: 'en-US', localService: true }]
mock.timers.enable({ apis: ['setTimeout'] })
try {
  const stalled = createTtsEngine({ ...adapter, speak() {} }, storage)
  assert.equal(stalled.speak({ owner, text: 'hello', locale: 'en-US' }), true)
  mock.timers.tick(10000)
  assert.equal(stalled.getState().error, 'timeout')
  assert.equal(engine.speak({ owner, text: 'hello', locale: 'en-US' }), true)
  mock.timers.tick(15000)
  assert.equal(engine.getState().error, 'timeout')
  assert.equal(engine.speak({ owner, text: 'hello', locale: 'en-US' }), true)
  engine.pause(owner)
  mock.timers.tick(300000)
  assert.equal(engine.getState().status, 'paused')
  engine.resume(owner)
  events.end()
  assert.equal(engine.getState().status, 'idle')
} finally { mock.timers.reset() }
console.log('TTS engine regression verified')
