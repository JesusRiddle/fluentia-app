import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const base = 'http://127.0.0.1:4173/fluentia-app/'
const browser = await chromium.launch()
try {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  // Serve the actual source modules in an isolated fixture on the preview origin.
  await context.route(base + '__learning_test__/**', async route => {
    const file = new URL(route.request().url()).pathname.split('/').at(-1)
    if (file === 'index.html') return route.fulfill({ contentType: 'text/html', body: '<title>Storage fixture</title>' })
    if (!['learningStorage.js', 'learningProgress.js', 'handsFreeCheckpoint.js'].includes(file)) return route.abort()
    return route.fulfill({ contentType: 'text/javascript', body: readFileSync('src/utils/' + file, 'utf8') })
  })
  const page = await context.newPage()
  await page.goto(base + '__learning_test__/index.html')
  const results = await page.evaluate(async () => {
    const db = await import('./learningStorage.js')
    const scope = { moduleId: 'fixture', targetLang: 'en', mode: 'hands-free' }
    const key = { moduleId: scope.moduleId, cardId: 'a', targetLang: 'en', track: 'recall' }
    const attempt = { ...key, attemptId: 'one', at: 1000, outcome: 'correct' }
    const statuses = []
    const check = async promise => { const result = await promise; statuses.push(result.status); return result }
    await check(db.readProgress(scope.moduleId, 'en'))
    const concurrent = await Promise.all([db.saveProgress(attempt), db.saveProgress(attempt)])
    statuses.push(...concurrent.map(r => r.status).sort())
    await check(db.saveProgress({ ...attempt, attemptId: 'old', at: 999 }))
    await check(db.saveProgress({ ...attempt, track: 'recognition', outcome: 'assisted' }))
    await check(db.saveProgress({ ...attempt, targetLang: 'fr' }))
    // Corrupt one record externally: healthy records must remain readable.
    const raw = await new Promise((resolve, reject) => {
      const req = indexedDB.open(db.LEARNING_DB)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise((resolve, reject) => {
      const tx = raw.transaction('progress', 'readwrite')
      tx.objectStore('progress').put({ ...key, cardId: 'damaged', stage: 99 })
      tx.oncomplete = resolve; tx.onabort = () => reject(tx.error)
    })
    raw.close()
    await check(db.saveProgress({ ...attempt, cardId: 'damaged' }))
    const snapshot = await db.readProgress(scope.moduleId, 'en')
    const french = await db.readProgress(scope.moduleId, 'fr')
    const record = { ...scope, sessionId: 's1', kind: 'review',
      settings: { minutes: 1, recallSeconds: 0, betweenSeconds: 0, includeExamples: false },
      updatedAt: 1000, deadline: 61000, round: 1, cardIds: ['a', 'b'], nextCardId: 'a' }
    await check(db.startCheckpoint(record))
    await check(db.advanceCheckpoint(scope, 's1', { round: 1, nextCardId: 'b', updatedAt: 2000 }))
    const checkpoint = (await db.readCheckpoint(scope, 2000)).record
    await check(db.claimCheckpoint(scope, record, 'obsolete', 3000))
    const claimed = await check(db.claimCheckpoint(scope, checkpoint, 's2', 3000))
    await check(db.finishCheckpoint(scope, 's1'))
    await check(db.advanceCheckpoint(scope, 's1', { round: 2, nextCardId: 'a', updatedAt: 4000 }))
    await check(db.readCheckpoint(scope, 61000))
    await check(db.finishCheckpoint(scope, 's2'))
    await check(db.readCheckpoint(scope, 5000))
    // A writer that loses its claimed checkpoint must signal ownership loss and
    // never finish/delete the replacement, even when its own session is stopped.
    const { createCheckpointWriter } = await import('./handsFreeCheckpoint.js')
    const initial = { ...record, sessionId: 'writer-a', updatedAt: 6000, deadline: 66000 }
    const started = await db.startCheckpoint(initial)
    let writer
    const lost = new Promise(resolve => {
      writer = createCheckpointWriter(scope, initial, Promise.resolve(started), (status, ownershipLost) => {
        if (ownershipLost) resolve(status)
      })
    })
    const replaced = await db.claimCheckpoint(scope, initial, 'writer-b', 7000)
    writer.advance({ round: 1, nextCardId: 'b', updatedAt: 8000 })
    let lossTimer
    const writerLoss = await Promise.race([lost, new Promise((_, reject) => {
      lossTimer = setTimeout(() => reject(new Error('Checkpoint owner did not stop')), 5000)
    })]).finally(() => clearTimeout(lossTimer))
    writer.finish()
    const preserved = await db.readCheckpoint(scope, 8000)
    await db.finishCheckpoint(scope, 'writer-b')
    // Resource deletion is separate from the learning database.
    localStorage.setItem('fluentia:review-cards:v1', 'fixture')
    const cache = await caches.open('fluentia-test-content')
    await cache.put('./fixture', new Response('resource'))
    await caches.delete('fluentia-test-content')
    const after = await db.readProgress(scope.moduleId, 'en')
    const savedMark = localStorage.getItem('fluentia:review-cards:v1')
    const originalOpen = indexedDB.open
    indexedDB.open = () => { throw new DOMException('denied', 'SecurityError') }
    await check(db.readProgress(scope.moduleId, 'en'))
    await check(db.saveProgress({ ...attempt, cardId: 'denied' }))
    indexedDB.open = originalOpen
    return { statuses, snapshot, french, checkpoint, claimed, after, savedMark, writerLoss, replaced, preserved }
  })
  assert.deepEqual(results.statuses, ['ok','duplicate','saved','stale','saved','saved','corrupt',
    'saved','saved','superseded','saved','superseded','superseded','expired','saved','empty','unavailable','unavailable'])
  assert.equal(results.snapshot.records.length, 2)
  assert.equal(results.snapshot.records.find(r => r.track === 'recall').stage, 1)
  assert.equal(results.snapshot.records.find(r => r.track === 'recognition').stage, 0)
  assert.equal(results.snapshot.corruptKeys.length, 1)
  assert.equal(results.french.records.length, 1)
  assert.equal(results.checkpoint.nextCardId, 'b')
  assert.equal(results.claimed.record.deadline, 61000)
  assert.deepEqual(results.after, results.snapshot)
  assert.equal(results.savedMark, 'fixture')
  assert.equal(results.writerLoss, 'superseded')
  assert.equal(results.replaced.status, 'saved')
  assert.deepEqual(results.preserved.record, results.replaced.record)
  // Inject a quota exception only on the actual progress write, without relying on
  // Chromium's quota accounting for tiny IndexedDB transactions.
  const quota = await page.evaluate(async () => {
    const db = await import('./learningStorage.js')
    const originalPut = IDBObjectStore.prototype.put
    let rejected = 0
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'progress' && args[0]?.cardId === 'quota') {
        rejected++
        throw new DOMException('Quota exhausted', 'QuotaExceededError')
      }
      return originalPut.apply(this, args)
    }
    try {
      const result = await db.saveProgress({ moduleId: 'fixture', cardId: 'quota', targetLang: 'en',
        track: 'recall', attemptId: 'quota-attempt', at: 5000, outcome: 'correct' })
      return { status: result.status, rejected }
    } finally {
      IDBObjectStore.prototype.put = originalPut
    }
  })
  assert.deepEqual(quota, { status: 'unavailable', rejected: 1 }, 'Quota failure must abort the learning DB write')
  const afterQuota = await page.evaluate(async () => {
    const db = await import('./learningStorage.js')
    return db.readProgress('fixture', 'en')
  })
  assert.deepEqual(afterQuota, results.snapshot, 'Failed quota write must preserve confirmed learning records')
  console.log('Learning IndexedDB concurrency, scope, corruption, recovery, expiry, denial, injected quota failure and resource isolation verified')
} finally { await browser.close() }
