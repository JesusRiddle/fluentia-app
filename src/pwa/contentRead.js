import { ContentError, fetchContentPayload, verifiedBytes } from './contentPayload.js'
import { CONTENT_READ_LOCK, openContentDB, getPublished } from './contentStorage.js'
import { VERSION_HEADER, ERROR_HEADER } from './contentProtocol.js'
export const contentReadError = (code, status = 409) => new Response(null, {
  status, headers: { [ERROR_HEADER]: code, 'Cache-Control': 'no-store' },
})

async function readPublished(root, descriptor, entry, signal) {
  let db
  try {
    db = await openContentDB()
    const record = await getPublished(db, descriptor.contentId)
    if (!record) return null
    // match by exact name without opening/creating a cache during concurrent deletion.
    return await verifiedBytes(await caches.match(new URL(entry.path, root), { cacheName: record.cacheName }), entry, signal)
  } catch {
    signal.throwIfAborted()
    return null
  } finally { db?.close() }
}

// A read only trusts the exact published version and validates the individual bytes.
// Network recovery does not mutate or advertise a package as complete.
export async function readContent(root, descriptor, entry, signal) {
  try {
    let bytes = null
    try {
      if (navigator.locks) bytes = await navigator.locks.request(CONTENT_READ_LOCK, { mode: 'shared', ifAvailable: true }, lock =>
        lock ? readPublished(root, descriptor, entry, signal) : null)
    } catch { signal.throwIfAborted() }
    signal.throwIfAborted()
    const response = bytes ? new Response(bytes) : await fetchContentPayload(root, entry, signal)
    return new Response(response.body, { headers: {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
      [VERSION_HEADER]: descriptor.contentId,
    } })
  } catch (error) {
    const code = error instanceof ContentError ? (error.status >= 500 ? 'server' : error.code) : 'network'
    return contentReadError(code, ['integrity', 'invalid-response'].includes(code) ? 409 : 503)
  }
}
