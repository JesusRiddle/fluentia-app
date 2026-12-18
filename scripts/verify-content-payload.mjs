import assert from 'node:assert/strict'
import { sha256Hex } from '../src/pwa/contentManifest.js'
import { verifiedBytes } from '../src/pwa/contentPayload.js'

const text = new TextEncoder().encode('{"cards":["hola"]}')
const entry = { bytes: text.length, sha256: await sha256Hex(text) }
const response = (bytes, status = 200, type = 'application/json') => new Response(bytes, { status, headers: { 'Content-Type': type } })
assert.deepEqual(await verifiedBytes(response(text), entry), text)
for (const [value, code] of [
  [response(text, 503), 'invalid-response'],
  [response(text, 200, 'text/html'), 'invalid-response'],
  [response(text.slice(0, -1)), 'integrity'],
  [response(new Uint8Array(text.length + 1)), 'integrity'],
  [response(new Uint8Array(text.length)), 'integrity'],
]) await assert.rejects(verifiedBytes(value, entry), { code })
const controller = new AbortController()
controller.abort()
await assert.rejects(verifiedBytes(response(text), entry, controller.signal), { name: 'AbortError' })
const pending = new AbortController()
let cancelled = false
const stalled = new ReadableStream({ cancel() { cancelled = true } })
const reading = verifiedBytes(new Response(stalled, { headers: { 'Content-Type': 'application/json' } }), entry, pending.signal)
pending.abort()
await assert.rejects(reading, { name: 'AbortError' })
assert.ok(cancelled, 'Cancellation did not release a stalled stream')
console.log('Content payload verified: status, MIME, decoded size, digest and cancellation')
