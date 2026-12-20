import { isId } from './learningProgress.js'
import { filterCardsByNumberRange } from './numberRanges.js'

// Keep editorial alternatives intact. Only the exact " / " delimiter splits them.
export function normalizedAlternatives(text) {
  if (!isId(text)) return new Set()
  return new Set(text.split(' / ').map(value =>
    value.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()).filter(Boolean))
}

const overlaps = (a, b) => [...a].some(value => b.has(value))

function shuffle(items, random) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function createPracticeQuestions(moduleData, targetLang, range = 'all', {
  orderedIds, random = Math.random
} = {}) {
  const entries = new Map(), signaturesByPrompt = new Map()
  // Inspect the entire deck, even when a numeric filter narrows the displayed pool.
  for (const card of moduleData?.cards ?? []) {
    if (!isId(card?.id)) continue
    const spanish = normalizedAlternatives(card.es)
    const target = normalizedAlternatives(card.translations?.[targetLang])
    if (!spanish.size || !target.size) continue
    const signature = JSON.stringify([...spanish].sort())
    if (!entries.has(card.id)) entries.set(card.id, { card, spanish, target })
    for (const prompt of target) {
      if (!signaturesByPrompt.has(prompt)) signaturesByPrompt.set(prompt, new Set())
      signaturesByPrompt.get(prompt).add(signature)
    }
  }

  const ids = [...new Set(filterCardsByNumberRange(moduleData, range).map(card => card?.id).filter(isId))]
  const pool = ids.map(id => entries.get(id)).filter(Boolean)
  const eligible = pool.filter(entry =>
    [...entry.target].every(prompt => signaturesByPrompt.get(prompt)?.size === 1))
  const eligibleById = new Map(eligible.map(entry => [entry.card.id, entry]))
  const ordered = orderedIds ? [...new Set(orderedIds)].map(id => eligibleById.get(id)).filter(Boolean)
    : shuffle(eligible, random)
  const questions = []
  for (const correct of ordered) {
    const options = [correct]
    for (const candidate of shuffle(pool, random)) {
      if (options.length >= 4) break
      if (options.some(option => overlaps(option.spanish, candidate.spanish) || overlaps(option.target, candidate.target))) continue
      options.push(candidate)
    }
    if (options.length >= 2) questions.push({
      correctCard: correct.card, options: shuffle(options.map(entry => entry.card), random)
    })
  }
  return { questions, omitted: ids.length - questions.length }
}
