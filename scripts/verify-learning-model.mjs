import assert from 'node:assert/strict'
import { applyAttempt, createAttemptLog, LEARNING_INTERVALS, learningStatus } from '../src/utils/learningProgress.js'
import { buildLearningPlan, orderLearningCards } from '../src/utils/learningSelection.js'
import { createPracticeQuestions, normalizedAlternatives } from '../src/utils/practiceQuestions.js'

const scope = { moduleId: 'm', targetLang: 'en', track: 'recall' }
const event = (cardId, outcome, at, attemptId = String(at), extra = {}) =>
  ({ ...scope, cardId, outcome, at, attemptId, ...extra })
const result = (previous, ...args) => applyAttempt(previous, event(...args))
let r = result(undefined, 'a', 'wrong', 1000).record
assert.equal(r.stage, 0)
assert.equal(r.dueAt, 1000 + LEARNING_INTERVALS[0])
assert.equal(learningStatus(r, r.dueAt - 1), 'scheduled')
assert.equal(learningStatus(r, r.dueAt), 'due')
const early = result(r, 'a', 'correct', 2000).record
assert.equal(early.dueAt, r.dueAt)
assert.equal(early.stage, 0)
assert.equal(result(early, 'a', 'correct', 2000).status, 'duplicate')
assert.equal(result(early, 'a', 'wrong', 1001).status, 'stale')
for (let stage = 1; stage <= 6; stage++) {
  r = result(r, 'a', 'correct', r.dueAt).record
  assert.equal(r.stage, Math.min(stage, 5))
  assert.equal(r.dueAt - r.lastAt, LEARNING_INTERVALS[r.stage])
}
assert.equal(result(r, 'a', 'assisted', r.lastAt + 1).record.stage, 0)
assert.equal(result(undefined, 'a', 'correct', 1000).record.stage, 1)
assert.equal(result(r, 'a', 'correct', r.lastAt + 1, 'different', { track: 'recognition' }).status, 'corrupt')
assert.equal(result({ ...r, stage: 6 }, 'a', 'correct', r.lastAt + 1).status, 'corrupt')
const log = createAttemptLog('m', 'en', 'recognition', { sessionId: 's', now: () => 1000 })
assert.equal(log.record('a', 'assisted').outcome, 'assisted')
assert.equal(log.record('a', 'correct'), null)
assert.equal(log.record('b', 'correct').outcome, 'correct')

const card = (id, es = id, en = id) => ({ id, es, translations: { en } })
const cards = ['a', 'b', 'c', 'd', 'e'].map(id => card(id))
const now = 1000000
const records = [
  result(undefined, 'b', 'wrong', 1).record,
  result(undefined, 'd', 'correct', 1).record,
  result(undefined, 'c', 'assisted', 1, 'recognition', { track: 'recognition' }).record
]
const plan = buildLearningPlan([...cards, cards[0], { id: 'invalid' }], {
  ...scope, now, snapshot: { status: 'ok', records, corruptKeys: [['m', 'e', 'en', 'recall']] },
  markedIds: new Set(['b', 'd']), recognitionTieBreak: true
})
assert.deepEqual(plan.counts, { unassessed: 2, due: 1, scheduled: 1, unavailable: 1, marked: 2, review: 2 })
assert.deepEqual(orderLearningCards(plan).map(c => c.id), ['c', 'a', 'b', 'd', 'e'])
assert.deepEqual(orderLearningCards(plan, 'review').map(c => c.id), ['b', 'd', 'c', 'a', 'e'])
assert.equal(buildLearningPlan(cards, { ...scope, now, snapshot: { status: 'unavailable' } }).counts.unavailable, 5)
assert.equal(buildLearningPlan(cards, { ...scope, now: 0, snapshot: { status: 'ok', records } }).clockSkew, true)

assert.deepEqual([...normalizedAlternatives('  ÁRBOL / a/b  / Hola   mundo ')], ['árbol', 'a/b', 'hola mundo'])
for (let n = 0; n <= 4; n++) {
  const { questions } = createPracticeQuestions({ cards: cards.slice(0, n) }, 'en', 'all', { random: () => 0.5 })
  assert.equal(questions.length, n < 2 ? 0 : n)
  for (const q of questions) assert.equal(q.options.length, n)
}
const ambiguous = { module: 'Números', cards: [card('n1', 'uno', 'one / first'), card('n2', 'dos', 'two'), card('n11', 'primero', 'first')] }
assert.equal(createPracticeQuestions(ambiguous, 'en', '0-10').questions.some(q => q.correctCard.id === 'n1'), false)
const equivalents = { cards: [card('a','hola / buenas','hello'), card('b','Buenas / Hola','hello'), card('c','adiós','bye')] }
for (const q of createPracticeQuestions(equivalents, 'en').questions) {
  assert.equal(q.options.length, 2)
  assert.ok(!(q.options.some(c => c.id === 'a') && q.options.some(c => c.id === 'b')))
}
console.log('Learning intervals, first outcome, scope, selection and ambiguous alternatives verified')
