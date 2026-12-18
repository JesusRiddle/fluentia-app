export const REVIEW_STORAGE_KEY = 'fluentia:review-cards:v1'

export function readReviews() {
  try {
    const value = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null
  } catch {
    return null
  }
}

export function reviewModuleKey(moduleData, targetLang) {
  return JSON.stringify([moduleData?.level || 'A1', moduleData?.module || '', targetLang])
}

export function markedCardIds(reviews, moduleData, targetLang) {
  const marked = reviews?.[reviewModuleKey(moduleData, targetLang)]
  return new Set(Array.isArray(marked) ? marked.map(String) : [])
}
