let registrationState = 'pending'
const listeners = new Set()
export const getRegistrationState = () => registrationState
export function subscribeRegistration(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
function publish(state) {
  registrationState = state
  listeners.forEach(listener => listener())
}
export async function registerShell() {
  if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator)) {
    publish('unsupported')
    return null
  }
  try {
    const registration = await navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    })
    publish('registered')
    return registration
  } catch {
    publish('failed')
    return null
  }
}
