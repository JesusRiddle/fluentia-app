import { isId, isLanguage, isTime, learningStatus, validProgress } from './learningProgress.js'

function difficult(record) {
  return record?.lastOutcome === 'wrong' || record?.lastOutcome === 'assisted'
}

// A plan is scoped to the current deck, language and direction. Unknown history
// must never be interpreted as new vocabulary or a completed review.
export function buildLearningPlan(cards, {
  moduleId, targetLang, track = 'recall', snapshot, markedIds = new Set(),
  recognitionTieBreak = false, now = Date.now()
} = {}) {
  const historyAvailable = snapshot?.status === 'ok' && isId(moduleId) &&
    isLanguage(targetLang) && isTime(now)
  const records = new Map(), recognition = new Map(), corrupt = new Set()
  if (historyAvailable) {
    for (const record of snapshot.records ?? []) {
      if (!validProgress(record) || record.moduleId !== moduleId || record.targetLang !== targetLang) continue
      if (record.track === track) records.set(record.cardId, record)
      if (record.track === 'recognition') recognition.set(record.cardId, record)
    }
    for (const [module, cardId, lang, direction] of snapshot.corruptKeys ?? []) {
      if (module === moduleId && lang === targetLang && direction === track) corrupt.add(cardId)
    }
  }

  const counts = { unassessed: 0, due: 0, scheduled: 0, unavailable: 0, marked: 0, review: 0 }
  const entries = [], seen = new Set()
  let clockSkew = false
  for (const card of cards ?? []) {
    if (!isId(card?.id) || seen.has(card.id) || !isId(card.es) || !isId(card.translations?.[targetLang])) continue
    seen.add(card.id)
    const record = records.get(card.id)
    const future = record && record.lastAt > now
    if (future) clockSkew = true
    const status = !historyAvailable || corrupt.has(card.id) || future ? 'unavailable' : learningStatus(record, now)
    const marked = markedIds.has(card.id)
    const recognized = recognition.get(card.id)
    const secondary = recognitionTieBreak && track === 'recall' &&
      recognized && recognized.dueAt <= now && difficult(recognized)
    counts[status]++
    if (marked) counts.marked++
    if (marked || status === 'due') counts.review++
    entries.push({ card, record, status, marked, secondary: Boolean(secondary), index: entries.length })
  }
  return { entries, counts, clockSkew }
}

function priority(entry, kind) {
  if (kind === 'review') {
    if (entry.status === 'due') return 0
    if (entry.marked) return 1
    if (entry.status === 'unassessed') return 2
    return entry.status === 'scheduled' ? 3 : 4
  }
  if (entry.status === 'unassessed') return 0
  if (entry.status === 'due') return 1
  return entry.status === 'scheduled' ? 2 : 3
}

// Freeze the returned card IDs when starting a sequence; never reorder in response
// to a concurrent write or a timer while a card is being studied.
export function orderLearningCards(plan, kind = 'vocabulary') {
  if (kind === 'catalog') return plan.entries.map(entry => entry.card)
  return [...plan.entries].sort((a, b) => {
    const group = priority(a, kind) - priority(b, kind)
    if (group) return group
    if (kind === 'review' && a.status === 'due' && b.status === 'due') {
      const difficulty = Number(difficult(b.record)) - Number(difficult(a.record))
      if (difficulty) return difficulty
      const date = a.record.dueAt - b.record.dueAt
      if (date) return date
    }
    // Marked cards form their own group; date ordering applies to upcoming reviews only.
    if (kind === 'review' && !a.marked && !b.marked && a.status === 'scheduled' && b.status === 'scheduled') {
      const date = a.record.dueAt - b.record.dueAt
      if (date) return date
    }
    return Number(b.secondary) - Number(a.secondary) || a.index - b.index
  }).map(entry => entry.card)
}
