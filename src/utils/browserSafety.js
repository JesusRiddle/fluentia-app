export function readPreference(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
export function writePreference(key, value) {
  try { localStorage.setItem(key, value) } catch { /* Storage may be unavailable. */ }
}
export const speechAvailable = () => !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function'
