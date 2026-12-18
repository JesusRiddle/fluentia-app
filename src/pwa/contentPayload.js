import { sha256Hex } from './contentManifest.js'

export class ContentError extends Error {
  constructor(code, status) {
    super(code)
    this.code = code
    this.status = status
  }
}
const jsonType = /^application\/(?:json|[a-z0-9.+-]+\+json)(?:\s*;|$)/i

// Bound memory by the advertised decoded size, not Content-Length or compressed bytes.
export async function verifiedBytes(response, entry, signal) {
  if (response?.status !== 200 || !jsonType.test(response.headers.get('content-type') || '') || !response.body) {
    void response?.body?.cancel().catch(() => {})
    throw new ContentError('invalid-response', response?.status)
  }
  const reader = response.body.getReader()
  const bytes = new Uint8Array(entry.bytes)
  let length = 0
  const abort = () => { void reader.cancel(signal.reason).catch(() => {}) }
  signal?.addEventListener('abort', abort, { once: true })
  try {
    while (true) {
      signal?.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) break
      if (length + value.length > bytes.length) throw new ContentError('integrity')
      bytes.set(value, length)
      length += value.length
    }
    signal?.throwIfAborted()
    if (length !== bytes.length || await sha256Hex(bytes) !== entry.sha256) throw new ContentError('integrity')
    signal?.throwIfAborted()
    return bytes
  } finally {
    signal?.removeEventListener('abort', abort)
    // Cancel without waiting on a broken remote stream.
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export async function fetchContentPayload(root, entry, signal) {
  const url = new URL(entry.path, root)
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) || url.search || url.hash) {
    throw new ContentError('invalid-response')
  }
  const deadline = AbortSignal.timeout(30000)
  const combined = AbortSignal.any([signal, deadline])
  try {
    const response = await fetch(url, { cache: 'no-store', redirect: 'error', credentials: 'same-origin', signal: combined })
    if (response.url !== url.href || response.redirected || response.type !== 'basic') {
      void response.body?.cancel().catch(() => {})
      throw new ContentError('invalid-response')
    }
    const bytes = await verifiedBytes(response, entry, combined)
    return new Response(bytes, { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
  } catch (error) {
    if (deadline.aborted && !signal.aborted) throw new ContentError('timeout')
    if (error instanceof ContentError || signal.aborted) throw error
    throw new ContentError('network')
  }
}

export async function verifyContentCache(cache, root, descriptor, signal) {
  const keys = await cache.keys()
  const expected = new Set(descriptor.resources.map(entry => new URL(entry.path, root).href))
  if (keys.length !== expected.size || keys.some(key => !expected.has(key.url))) return false
  for (const entry of descriptor.resources) {
    signal?.throwIfAborted()
    try {
      await verifiedBytes(await cache.match(new URL(entry.path, root)), entry, signal)
    } catch (error) {
      if (signal?.aborted) throw error
      return false
    }
  }
  return true
}
