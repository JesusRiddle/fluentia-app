// Pedagogical evidence is independent of deck versions, navigation and exposure.
export const LEARNING_INTERVALS = Object.freeze([10 * 60000, ...[1, 3, 7, 14, 30].map(days => days * 86400000)])
const LANGUAGES = ['en', 'fr', 'it', 'pt', 'de']
const TRACKS = ['recall', 'recognition']
const OUTCOMES = ['correct', 'wrong', 'assisted']

export const isId = value => typeof value === 'string' && value.trim().length > 0
export const isLanguage = value => LANGUAGES.includes(value)
export const isTime = value => Number.isSafeInteger(value) && value >= 0 &&
  value <= Number.MAX_SAFE_INTEGER - LEARNING_INTERVALS.at(-1)

export function progressKey(value) {
  if (!isId(value?.moduleId) || !isId(value.cardId) ||
      !isLanguage(value.targetLang) || !TRACKS.includes(value.track)) return null
  return [value.moduleId, value.cardId, value.targetLang, value.track]
}

export function validProgress(value) {
  return Boolean(progressKey(value) && Number.isInteger(value.stage) &&
    value.stage >= 0 && value.stage < LEARNING_INTERVALS.length &&
    isTime(value.lastAt) && Number.isSafeInteger(value.dueAt) &&
    value.dueAt > value.lastAt && value.dueAt - value.lastAt <= LEARNING_INTERVALS[value.stage] &&
    isId(value.lastAttemptId) && OUTCOMES.includes(value.lastOutcome) &&
    (value.lastOutcome === 'correct' || value.stage === 0))
}

export function validAttempt(value) {
  return Boolean(progressKey(value) && isId(value.attemptId) &&
    isTime(value.at) && OUTCOMES.includes(value.outcome))
}

// Pure transition. Call inside the same readwrite transaction that reads the record.
export function applyAttempt(previous, attempt) {
  if (!validAttempt(attempt)) return { status: 'invalid' }
  if (previous !== undefined && (!validProgress(previous) ||
      progressKey(previous).some((part, i) => part !== progressKey(attempt)[i]))) {
    return { status: 'corrupt' }
  }
  if (previous?.lastAttemptId === attempt.attemptId) return { status: 'duplicate', record: previous }
  if (previous && attempt.at <= previous.lastAt) return { status: 'stale', record: previous }

  const { moduleId, cardId, targetLang, track, at, attemptId, outcome } = attempt
  const early = outcome === 'correct' && previous && at < previous.dueAt
  const stage = outcome !== 'correct' ? 0 : early ? previous.stage :
    Math.min((previous?.stage ?? 0) + 1, LEARNING_INTERVALS.length - 1)
  return { status: 'saved', record: {
    moduleId, cardId, targetLang, track, stage,
    dueAt: early ? previous.dueAt : at + LEARNING_INTERVALS[stage],
    lastAt: at, lastAttemptId: attemptId, lastOutcome: outcome
  } }
}

export function learningStatus(record, now = Date.now()) {
  if (record === undefined) return 'unassessed'
  if (!validProgress(record)) return 'unavailable'
  return record.dueAt <= now ? 'due' : 'scheduled'
}

export function newSessionId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

// Keep the first explicit outcome per card in memory; a retry uses the same event.
export function createAttemptLog(moduleId, targetLang, track, { sessionId = newSessionId(), now = Date.now } = {}) {
  const attempts = new Map()
  return {
    record(cardId, outcome) {
      if (attempts.has(cardId)) return null
      const event = { moduleId, cardId, targetLang, track, attemptId: sessionId, at: now(), outcome }
      if (!validAttempt(event)) return null
      Object.freeze(event)
      attempts.set(cardId, event)
      return event
    },
    get: cardId => attempts.get(cardId)
  }
}
