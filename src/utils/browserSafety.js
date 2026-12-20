export function readPreference(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
export function writePreference(key, value) {
  try { localStorage.setItem(key, value) } catch { /* Storage may be unavailable. */ }
}
export const speechAvailable = () => !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function'

// Optional browser APIs may be absent or throw on access (restricted contexts).
export function getServiceWorker() {
  try { return navigator.serviceWorker ?? null } catch { return null }
}
export function getStorageManager() {
  try { return navigator.storage ?? null } catch { return null }
}
