// Metadata is independent of the shell and user preferences. A pointer is the only publication marker.
export const CONTENT_DB = 'fluentia-app-content-v1'
export const CONTENT_LOCK = 'fluentia-app-content-v1:operations'
export const CONTENT_READ_LOCK = 'fluentia-app-content-v1:readers'
const STORE = 'records'
const cacheName = (contentId, generation) => CONTENT_DB + ':' + contentId + ':' + generation
const pointerKey = contentId => 'published:' + contentId
const generationKey = name => 'generation:' + name
const isPointer = record => record?.kind === 'pointer' || (typeof record?.key === 'string' && record.key.startsWith('published:'))
const referencedNames = (records, exceptKey = null) => new Set(records.filter(record => isPointer(record) && record.key !== exceptKey).map(record => record.cacheName))
const request = req => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error)
})
export function openContentDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CONTENT_DB, 1)
    let blocked = false
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'key' })
    req.onblocked = () => { blocked = true; reject(new Error('Content database blocked')) }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      if (blocked) db.close()
      else { db.onversionchange = () => db.close(); resolve(db) }
    }
  })
}

async function transact(db, mode, action) {
  const tx = db.transaction(STORE, mode)
  const done = new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error || new Error('Content transaction aborted'))
    tx.onerror = () => reject(tx.error || new Error('Content transaction failed'))
  })
  // Observe rejection immediately, including while an individual request is pending.
  void done.catch(() => {})
  try {
    const result = await action(tx.objectStore(STORE))
    await done
    return result
  } catch (error) {
    try { tx.abort() } catch { /* already completed or aborted */ }
    await done.catch(() => {})
    throw error
  }
}

function validGeneration(record) {
  return record?.kind === 'generation' && typeof record.contentId === 'string' && /^[a-f0-9]{64}$/.test(record.contentId)
    && typeof record.generation === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(record.generation)
    && record.cacheName === cacheName(record.contentId, record.generation) && record.key === generationKey(record.cacheName)
}

export class InvalidPublication extends Error {}

export function getPublished(db, contentId) {
  return transact(db, 'readonly', async store => {
    const pointer = await request(store.get(pointerKey(contentId)))
    if (!pointer) return null
    if (pointer.kind !== 'pointer' || pointer.contentId !== contentId || typeof pointer.cacheName !== 'string') throw new InvalidPublication('Invalid publication pointer')
    const generation = await request(store.get(generationKey(pointer.cacheName)))
    if (!validGeneration(generation)
      || generation.contentId !== contentId || generation.state !== 'published' || pointer.generation !== generation.generation) {
      throw new InvalidPublication('Invalid publication metadata')
    }
    return generation
  })
}
export function createStaging(db, contentId) {
  const generation = crypto.randomUUID()
  const name = cacheName(contentId, generation)
  const record = { key: generationKey(name), kind: 'generation', state: 'staging', contentId, generation, cacheName: name }
  return transact(db, 'readwrite', async store => {
    await request(store.add(record))
    return record
  })
}

export function publishContent(db, staging) {
  return transact(db, 'readwrite', async store => {
    const current = await request(store.get(staging.key))
    if (!validGeneration(current) || current.state !== 'staging' || current.cacheName !== staging.cacheName) throw new Error('Staging generation lost')
    const key = pointerKey(staging.contentId)
    const previous = await request(store.get(key))
    if (typeof previous?.cacheName === 'string') {
      const record = await request(store.get(generationKey(previous.cacheName)))
      // Retire only an exact known record; readers protect it until cleanup.
      if (validGeneration(record) && record.contentId === staging.contentId && record.state === 'published') {
        await request(store.put({ ...record, state: 'retired' }))
      }
    }
    await request(store.put({ ...current, state: 'published' }))
    await request(store.put({ key, kind: 'pointer', contentId: staging.contentId, generation: staging.generation, cacheName: staging.cacheName }))
  })
}

// Must hold CONTENT_LOCK. Never infer ownership from the cache prefix alone.
export async function discardStaging(db, onlyName = null) {
  const records = await transact(db, 'readonly', store => request(store.getAll()))
  const referenced = referencedNames(records)
  for (const record of records) {
    if (!validGeneration(record) || record.state !== 'staging' || referenced.has(record.cacheName)
      || (onlyName !== null && record.cacheName !== onlyName)) continue
    await caches.delete(record.cacheName)
    await transact(db, 'readwrite', store => request(store.delete(record.key)))
  }
}

// Must hold both the operations and exclusive reader locks.
async function deleteRetired(db, contentId) {
  const records = await transact(db, 'readonly', store => request(store.getAll()))
  const referenced = referencedNames(records)
  for (const record of records) {
    if (!validGeneration(record) || record.contentId !== contentId || record.state !== 'retired' || referenced.has(record.cacheName)) continue
    await caches.delete(record.cacheName)
    await transact(db, 'readwrite', store => request(store.delete(record.key)))
  }
}

// Do not delay a successful publication if a reader is still using a retired generation.
export async function discardRetired(db, contentId) {
  await navigator.locks.request(CONTENT_READ_LOCK, { ifAvailable: true }, async lock => {
    if (lock) await deleteRetired(db, contentId)
  })
}

export async function removePreviousVersions(db, contentId) {
  const records = await transact(db, 'readonly', store => request(store.getAll()))
  const ids = new Set(records.filter(record => validGeneration(record) && record.contentId !== contentId).map(record => record.contentId))
  for (const id of ids) await removeContent(db, id)
  await deleteRetired(db, contentId)
}

// Explicit deletion is restricted to the current content identity, never the shell or another version.
// Atomically remove the pointer and journal exact generations before touching Cache Storage.
export async function removeContent(db, contentId) {
  await transact(db, 'readwrite', async store => {
    const records = await request(store.getAll())
    const key = pointerKey(contentId)
    const protectedNames = referencedNames(records, key)
    const generations = records.filter(record => validGeneration(record) && record.contentId === contentId)
    if (generations.some(record => protectedNames.has(record.cacheName))) throw new Error('Content generation referenced by another version')
    await request(store.delete(key))
    for (const record of generations) await request(store.put({ ...record, state: 'deleting' }))
  })
  await finishContentDeletion(db, contentId)
}

// Must hold operations and exclusive reader locks; a crash after unpublishing leaves a retryable deletion journal.
export async function finishContentDeletion(db, contentId) {
  const records = await transact(db, 'readonly', store => request(store.getAll()))
  const referenced = referencedNames(records)
  for (const record of records) {
    if (!validGeneration(record) || record.contentId !== contentId || record.state !== 'deleting') continue
    if (referenced.has(record.cacheName)) throw new Error('Deletion generation still referenced')
    await caches.delete(record.cacheName)
    await transact(db, 'readwrite', store => request(store.delete(record.key)))
  }
}

export function contentMetadata(db, contentId) {
  return transact(db, 'readonly', async store => {
    const records = await request(store.getAll())
    const generations = new Map(records.filter(validGeneration).map(record => [record.cacheName, record]))
    const referenced = referencedNames(records)
    return {
      obsoleteVersions: [...generations.values()].some(record => record.contentId !== contentId || (record.state === 'retired' && !referenced.has(record.cacheName))),
      deletionPending: [...generations.values()].some(record => record.contentId === contentId && record.state === 'deleting'),
      previousVersion: records.some(record => {
        const generation = generations.get(record.cacheName)
        return record.kind === 'pointer' && record.key === pointerKey(record.contentId) && record.contentId !== contentId
          && generation?.contentId === record.contentId && generation?.generation === record.generation && generation?.state === 'published'
      }),
    }
  })
}
