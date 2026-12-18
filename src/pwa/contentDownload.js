import { ContentError, fetchContentPayload, verifyContentCache } from './contentPayload.js'
import { CONTENT_LOCK, CONTENT_READ_LOCK, InvalidPublication, openContentDB, getPublished, createStaging, publishContent, discardStaging, discardRetired, removeContent, removePreviousVersions, finishContentDeletion, contentMetadata } from './contentStorage.js'

const CONCURRENCY = 3
let active = null, checking = null
const progress = job => ({ operationId: job.operationId, contentId: job.contentId, files: job.files, bytes: job.bytes,
  totalFiles: job.totalFiles, totalBytes: job.totalBytes, state: job.phase })
const failure = (error, job) => job.cancelled ? 'cancelled' : error instanceof ContentError ? error.code
  : error?.name === 'QuotaExceededError' ? 'quota' : 'storage'
const supported = () => Boolean(self.navigator?.locks && typeof indexedDB !== 'undefined' && typeof caches !== 'undefined'
  && typeof AbortSignal.any === 'function' && typeof AbortSignal.timeout === 'function')

async function publication(db, root, descriptor, signal) {
  let record
  try { record = await getPublished(db, descriptor.contentId) } catch (error) { if (error instanceof InvalidPublication) return { state: 'incomplete' }; throw error }
  if (!record) return { state: 'not-downloaded' }
  if (!(await caches.has(record.cacheName))) return { state: 'incomplete' }
  const cache = await caches.open(record.cacheName)
  if (!await verifyContentCache(cache, root, descriptor, signal)) return { state: 'incomplete' }
  return { state: 'ready', generation: record.generation }
}

// Status readers share one verification and hold a shared lock, so deleting cannot
// race CacheStorage.open or change the publication in the middle of its inventory check.
export async function contentStatus(root, descriptor) {
  if (!supported()) return { state: 'unsupported', contentId: descriptor.contentId }
  const busy = () => active && (active.contentId === descriptor.contentId ? progress(active) : { state: 'busy' })
  if (active) return busy()
  checking ??= (async () => {
    try {
      return await self.navigator.locks.request(CONTENT_LOCK, { mode: 'shared', ifAvailable: true }, async lock => {
        if (!lock) return { state: 'busy' }
        const db = await openContentDB()
        try {
          const metadata = await contentMetadata(db, descriptor.contentId)
          const result = metadata.deletionPending ? { state: 'cleanup-pending' } : await publication(db, root, descriptor)
          return { ...result, ...metadata }
        } finally { db.close() }
      })
    } catch { return { state: 'error', error: 'storage' } }
  })().finally(() => { checking = null })
  const result = await checking
  return { ...(busy() || result), contentId: descriptor.contentId }
}

async function downloadFiles(job, root, descriptor, cache, notify) {
  let next = 0, firstError
  const signal = job.controller.signal
  const lane = async () => {
    try {
      while (next < descriptor.resources.length) {
        signal.throwIfAborted()
        const entry = descriptor.resources[next++]
        const response = await fetchContentPayload(root, entry, signal)
        signal.throwIfAborted()
        await cache.put(new URL(entry.path, root), response)
        signal.throwIfAborted()
        job.files++
        job.bytes += entry.bytes
        notify(progress(job))
      }
    } catch (error) {
      firstError ??= error
      job.controller.abort()
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, lane))
  if (firstError) throw firstError
  signal.throwIfAborted()
}

export async function startContentDownload(root, identity, getDescriptor, notify) {
  if (!supported()) return { state: 'unsupported' }
  if (active) return { state: 'busy' }
  // Reserve synchronously, before the manifest/lock await, so early cancellation cannot be lost.
  const job = { ...identity, controller: new AbortController(), phase: 'preparing', files: 0, bytes: 0, totalFiles: 0, totalBytes: 0, cancelled: false }
  active = job
  const signal = job.controller.signal
  try {
    const descriptor = await getDescriptor()
    if (!descriptor || descriptor.contentId !== job.contentId) return { state: 'error', error: 'incompatible' }
    job.totalFiles = descriptor.resources.length
    job.totalBytes = descriptor.payloadBytes
    // A local status check may already hold a shared lock; wait for that check only.
    await checking
    signal.throwIfAborted()
    return await self.navigator.locks.request(CONTENT_LOCK, { ifAvailable: true }, async lock => {
      if (!lock) return { state: 'busy' }
      let db, staging
      try {
        db = await openContentDB()
        await navigator.locks.request(CONTENT_READ_LOCK, { signal }, () => finishContentDeletion(db, descriptor.contentId))
        signal.throwIfAborted()
        await discardStaging(db)
        signal.throwIfAborted()
        const previous = await publication(db, root, descriptor, signal)
        if (previous.state === 'ready') {
          await discardRetired(db, descriptor.contentId).catch(() => {})
          return { ...previous, files: job.totalFiles, bytes: job.totalBytes }
        }
        signal.throwIfAborted()
        staging = await createStaging(db, descriptor.contentId)
        const cache = await caches.open(staging.cacheName)
        job.phase = 'downloading'
        notify(progress(job))
        await downloadFiles(job, root, descriptor, cache, notify)
        job.phase = 'verifying'
        notify(progress(job))
        if (!await verifyContentCache(cache, root, descriptor, signal)) throw new ContentError('integrity')
        signal.throwIfAborted()
        // Commit is the linearization point: cancellation is no longer accepted once it begins.
        job.phase = 'committing'
        notify(progress(job))
        await publishContent(db, staging)
        await discardRetired(db, descriptor.contentId).catch(() => {})
        return { state: 'ready', generation: staging.generation, files: job.files, bytes: job.bytes }
      } finally {
        // On failure, remove only unpublished staging; a committed pointer protects its cache.
        if (db && staging) await discardStaging(db, staging.cacheName).catch(() => {})
        db?.close()
      }
    })
  } catch (error) { return { state: job.cancelled ? 'cancelled' : 'error', error: failure(error, job) } }
  finally { active = null }
}

export function cancelContentDownload(identity) {
  if (!active || active.clientId !== identity.clientId || active.operationId !== identity.operationId || active.contentId !== identity.contentId) return { state: 'not-running' }
  if (active.phase === 'committing' || active.phase === 'deleting') return { state: 'finishing' }
  active.cancelled = true
  active.controller.abort()
  return { state: 'cancelling' }
}

export async function deleteContent(root, identity, getDescriptor, canCleanPrevious) {
  if (!supported()) return { state: 'unsupported' }
  if (active) return { state: 'busy' }
  active = { ...identity, phase: 'deleting', files: 0, bytes: 0 }
  try {
    const descriptor = await getDescriptor()
    if (!descriptor || descriptor.contentId !== identity.contentId) return { state: 'error', error: 'incompatible' }
    await checking
    return await self.navigator.locks.request(CONTENT_LOCK, { ifAvailable: true }, async lock => {
      if (!lock) return { state: 'busy' }
      const db = await openContentDB()
      try {
        if (canCleanPrevious) {
          // Keep older publications until the current one is verified and the user explicitly cleans them.
          if ((await publication(db, root, descriptor)).state !== 'ready') return { state: 'error', error: 'integrity' }
          if (!await canCleanPrevious()) return { state: 'error', error: 'other-clients' }
          return await navigator.locks.request(CONTENT_READ_LOCK, async () => {
            if (!await canCleanPrevious()) return { state: 'error', error: 'other-clients' }
            await removePreviousVersions(db, descriptor.contentId)
            return { state: 'ready' }
          })
        }
        await navigator.locks.request(CONTENT_READ_LOCK, () => removeContent(db, descriptor.contentId))
        return { state: 'not-downloaded' }
      } finally { db.close() }
    })
  } catch { return { state: 'error', error: 'storage' } }
  finally { active = null }
}
