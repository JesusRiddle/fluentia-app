import { applyAttempt, isId, isLanguage, isTime, progressKey, validAttempt, validProgress } from './learningProgress.js'

export const LEARNING_DB = 'fluentia-app-learning'
const VERSION = 1
const OPEN_TIMEOUT = 5000
const TRANSACTION_TIMEOUT = 10000
const PROGRESS_KEY = ['moduleId', 'cardId', 'targetLang', 'track']
const SESSION_KEY = ['moduleId', 'targetLang', 'mode']

function openLearningDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(LEARNING_DB, VERSION)
    let settled = false
    const fail = error => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    }
    const timer = setTimeout(() => fail(new Error('learning-db-timeout')), OPEN_TIMEOUT)
    request.onblocked = () => fail(new Error('learning-db-blocked'))
    request.onerror = () => fail(request.error)
    request.onupgradeneeded = event => {
      if (settled) { request.transaction.abort(); return }
      if (event.oldVersion === 0) {
        request.result.createObjectStore('progress', { keyPath: PROGRESS_KEY })
        request.result.createObjectStore('sessions', { keyPath: SESSION_KEY })
      }
    }
    request.onsuccess = () => {
      const db = request.result
      if (settled) { db.close(); return }
      settled = true
      clearTimeout(timer)
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

// Schedule any dependent requests synchronously in onsuccess; no await within a transaction.
// Confirm writes on transaction completion, not on individual request success.
async function transact(name, mode, work) {
  let db
  try {
    db = await openLearningDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(name, mode)
      let result
      const timer = setTimeout(() => {
        try { tx.abort() } catch { /* Already completed; wait for its confirmation. */ }
      }, TRANSACTION_TIMEOUT)
      tx.oncomplete = () => { clearTimeout(timer); resolve(result) }
      tx.onabort = () => { clearTimeout(timer); reject(tx.error ?? new Error('learning-transaction-aborted')) }
      const abort = () => tx.abort()
      const on = (request, handle) => {
        request.onsuccess = () => {
          try { handle(request.result) } catch { abort() }
        }
      }
      try { work(tx.objectStore(name), on, value => { result = value }) }
      catch { abort() }
    })
  } catch {
    return { status: 'unavailable' }
  } finally {
    db?.close()
  }
}

export function saveProgress(attempt) {
  if (!validAttempt(attempt)) return Promise.resolve({ status: 'invalid' })
  const event = { ...attempt }
  return transact('progress', 'readwrite', (store, on, done) => {
    on(store.get(progressKey(event)), previous => {
      const result = applyAttempt(previous, event)
      if (result.status === 'saved') store.put(result.record)
      done(result)
    })
  })
}

// Scope reads to one module. A damaged record is isolated and is never treated as new.
export function readProgress(moduleId, targetLang) {
  if (!isId(moduleId) || !isLanguage(targetLang)) return Promise.resolve({ status: 'invalid' })
  return transact('progress', 'readonly', (store, on, done) => {
    const range = IDBKeyRange.bound([moduleId], [moduleId, []], false, true)
    on(store.getAll(range), rows => {
      const records = [], corruptKeys = []
      for (const row of rows) {
        if (row.targetLang !== targetLang) continue
        if (validProgress(row)) records.push(row)
        else corruptKeys.push(progressKey(row) ?? [row.moduleId, row.cardId, row.targetLang, row.track])
      }
      done({ status: 'ok', records, corruptKeys })
    })
  })
}

const sessionKey = value => isId(value?.moduleId) && isLanguage(value.targetLang) && value.mode === 'hands-free'
  ? [value.moduleId, value.targetLang, value.mode] : null
const inRange = (value, min, max) => Number.isFinite(value) && value >= min && value <= max
const validCardIds = (ids, next) => Array.isArray(ids) && ids.length > 0 &&
  ids.every(isId) && new Set(ids).size === ids.length && ids.includes(next)

function validCheckpoint(value) {
  const settings = value?.settings
  return Boolean(sessionKey(value) && isId(value.sessionId) && ['vocabulary', 'review'].includes(value.kind) &&
    inRange(settings?.minutes, 1, 60) && inRange(settings.recallSeconds, 0, 60) &&
    inRange(settings.betweenSeconds, 0, 60) && typeof settings.includeExamples === 'boolean' &&
    isTime(value.updatedAt) && isTime(value.deadline) && value.deadline > value.updatedAt &&
    value.deadline - value.updatedAt <= Math.ceil(settings.minutes * 60000) &&
    Number.isSafeInteger(value.round) && value.round >= 1 && isId(value.nextCardId) &&
    (settings.range === undefined || isId(settings.range)) &&
    (value.cardIds === undefined || validCardIds(value.cardIds, value.nextCardId)))
}

function cleanCheckpoint(value) {
  const { moduleId, targetLang, mode, sessionId, kind, deadline, round, nextCardId, updatedAt } = value
  const { minutes, recallSeconds, betweenSeconds, includeExamples, range = 'all' } = value.settings
  return { moduleId, targetLang, mode, sessionId, kind, deadline, round, nextCardId, updatedAt,
    settings: { minutes, recallSeconds, betweenSeconds, includeExamples, range },
    ...(value.cardIds ? { cardIds: [...value.cardIds] } : {}) }
}

export function readCheckpoint(scope, now = Date.now()) {
  const key = sessionKey(scope)
  if (!key || !isTime(now)) return Promise.resolve({ status: 'invalid' })
  return transact('sessions', 'readonly', (store, on, done) => {
    on(store.get(key), previous => {
      if (previous === undefined) done({ status: 'empty' })
      else if (!validCheckpoint(previous)) done({ status: 'corrupt' })
      else if (now >= previous.deadline) done({ status: 'expired', sessionId: previous.sessionId })
      else if (now < previous.updatedAt) done({ status: 'stale' })
      else done({ status: 'ok', record: previous })
    })
  })
}

// Only an explicit new start can replace a checkpoint owned by another session.
export function startCheckpoint(checkpoint) {
  if (!validCheckpoint(checkpoint)) return Promise.resolve({ status: 'invalid' })
  const record = cleanCheckpoint(checkpoint)
  return transact('sessions', 'readwrite', (store, on, done) => {
    on(store.get(sessionKey(record)), previous => {
      if (validCheckpoint(previous) && previous.sessionId === record.sessionId) {
        done({ status: 'duplicate', record: previous }); return
      }
      if (validCheckpoint(previous) && previous.updatedAt >= record.updatedAt) {
        done({ status: 'stale' }); return
      }
      store.put(record)
      done({ status: 'saved', record })
    })
  })
}

export function advanceCheckpoint(scope, sessionId, { round, nextCardId, updatedAt } = {}) {
  const key = sessionKey(scope)
  if (!key || !isId(sessionId) || !isTime(updatedAt) ||
      !Number.isSafeInteger(round) || round < 1 || !isId(nextCardId)) return Promise.resolve({ status: 'invalid' })
  return transact('sessions', 'readwrite', (store, on, done) => {
    on(store.get(key), previous => {
      if (!validCheckpoint(previous) || previous.sessionId !== sessionId) {
        done({ status: previous && !validCheckpoint(previous) ? 'corrupt' : 'superseded' }); return
      }
      if (updatedAt < previous.updatedAt || round < previous.round || updatedAt >= previous.deadline ||
          (previous.cardIds && (!previous.cardIds.includes(nextCardId) ||
            (round === previous.round && previous.cardIds.indexOf(nextCardId) < previous.cardIds.indexOf(previous.nextCardId))))) {
        done({ status: 'stale' }); return
      }
      const record = cleanCheckpoint({ ...previous, round, nextCardId, updatedAt })
      store.put(record)
      done({ status: 'saved', record })
    })
  })
}

// A recovered session claims the exact checkpoint it read, never a newer owner's state.
export function claimCheckpoint(scope, expected, sessionId, now = Date.now()) {
  const key = sessionKey(scope)
  if (!key || !isId(expected?.sessionId) || !isTime(expected.updatedAt) || !isId(sessionId) || !isTime(now)) {
    return Promise.resolve({ status: 'invalid' })
  }
  return transact('sessions', 'readwrite', (store, on, done) => {
    on(store.get(key), previous => {
      if (!validCheckpoint(previous) || previous.sessionId !== expected.sessionId ||
          previous.updatedAt !== expected.updatedAt || previous.round !== expected.round ||
          previous.nextCardId !== expected.nextCardId) { done({ status: 'superseded' }); return }
      if (now >= previous.deadline) { done({ status: 'expired' }); return }
      if (now < previous.updatedAt) { done({ status: 'stale' }); return }
      const record = cleanCheckpoint({ ...previous, sessionId, updatedAt: now })
      store.put(record)
      done({ status: 'saved', record })
    })
  })
}

export function finishCheckpoint(scope, sessionId) {
  const key = sessionKey(scope)
  if (!key || !isId(sessionId)) return Promise.resolve({ status: 'invalid' })
  return transact('sessions', 'readwrite', (store, on, done) => {
    on(store.get(key), previous => {
      if (previous?.sessionId !== sessionId) { done({ status: 'superseded' }); return }
      store.delete(key)
      done({ status: 'saved' })
    })
  })
}
