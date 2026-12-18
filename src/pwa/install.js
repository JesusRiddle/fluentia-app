// Capture the browser event before React mounts; one subscription source.
const display = window.matchMedia('(display-mode: standalone)')
const listeners = new Set()
let pending = null
let installed = false
let busy = false
let message = ''
const standalone = () => display.matches || navigator.standalone === true
const snapshot = () => installed || standalone() ? 'installed' : busy ? 'busy' : pending ? 'available' : 'manual'
let state = { status: snapshot(), message }
function publish() {
  state = { status: snapshot(), message }
  listeners.forEach(listener => listener())
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  if (!installed && !standalone()) {
    pending = event
    message = ''
    publish()
  }
})
window.addEventListener('appinstalled', () => {
  installed = true
  pending = null
  message = 'Fluentia se ha instalado.'
  publish()
})
display.addEventListener('change', publish)
export const subscribeInstall = listener => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const getInstallState = () => state
export async function requestInstall() {
  if (!pending || busy || installed || standalone()) return
  const event = pending
  pending = null
  busy = true
  message = ''
  publish()
  try {
    // Keep prompt synchronous with the user gesture.
    await event.prompt()
    const choice = await event.userChoice
    if (!installed) message = choice.outcome === 'accepted'
      ? 'Solicitud aceptada. El navegador completará la instalación.'
      : 'Instalación cancelada. Puedes intentarlo desde el menú del navegador.'
  } catch {
    if (!installed) message = 'No se pudo abrir la instalación. Usa el menú del navegador.'
  } finally {
    busy = false
    publish()
  }
}
