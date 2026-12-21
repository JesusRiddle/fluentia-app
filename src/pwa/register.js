import { getServiceWorker } from '../utils/browserSafety.js'

let registrationState = 'pending'
let updateState = 'idle'
let registration = null
let checking = null
let versionWorker = null
let waitingRelease = null
let requestedWorker = null
const listeners = new Set()
const updateListeners = new Set()
export const getRegistrationState = () => registrationState
export const getUpdateState = () => updateState
export const getWaitingRelease = () => waitingRelease
function subscribe(set, listener) {
  set.add(listener)
  return () => set.delete(listener)
}
export const subscribeRegistration = listener => subscribe(listeners, listener)
export const subscribeUpdate = listener => subscribe(updateListeners, listener)
function publish(state) {
  registrationState = state
  listeners.forEach(listener => listener())
}
function publishUpdate(state) {
  if (updateState === state) return
  updateState = state
  updateListeners.forEach(listener => listener())
}
function inspectWaitingRelease(worker) {
  if (worker === versionWorker) return
  versionWorker = worker
  waitingRelease = worker ? { status: 'loading' } : null
  updateListeners.forEach(listener => listener())
  if (!worker) return
  const channel = new MessageChannel()
  const finish = value => {
    clearTimeout(timer)
    channel.port1.close()
    if (versionWorker !== worker) return
    const version = value?.version
    const valid = typeof version === 'string' && /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(version)
    const changes = valid && Array.isArray(value.changes) ? value.changes.filter(change => typeof change === 'string' && change.trim()) : []
    waitingRelease = { status: 'ready', version: valid ? version : null, changes }
    updateListeners.forEach(listener => listener())
  }
  const timer = setTimeout(() => finish(null), 4000)
  channel.port1.onmessage = event => finish(event.data)
  try { worker.postMessage({ type: 'FLUENTIA_GET_APP_VERSION' }, [channel.port2]) }
  catch { finish(null) }
}
function observeRegistration(reg, container) {
  const observed = new WeakSet()
  const refresh = () => {
    if (requestedWorker) return
    inspectWaitingRelease(container.controller ? reg.waiting : null)
    if (reg.waiting && container.controller) publishUpdate('waiting')
    else if (reg.installing && container.controller) publishUpdate('installing')
    else if (updateState !== 'failed') publishUpdate('idle')
  }
  const observe = () => {
    const worker = reg.installing
    if (worker && !observed.has(worker)) {
      observed.add(worker)
      const wasUpdate = !!reg.active
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && wasUpdate && !reg.waiting) publishUpdate('failed')
        else refresh()
      })
    }
    refresh()
  }
  reg.addEventListener('updatefound', observe)
  container.addEventListener('controllerchange', () => {
    if (requestedWorker && container.controller === requestedWorker) {
      window.location.reload()
      return
    }
    refresh()
  })
  window.addEventListener('online', () => void checkForUpdate())
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void checkForUpdate()
  })
  observe()
}
// Only an explicit, guarded request may activate a waiting worker.
export function applyUpdate() {
  const worker = registration?.waiting
  if (!worker || requestedWorker) return Promise.resolve('failed')
  requestedWorker = worker
  publishUpdate('applying')
  return new Promise(resolve => {
    const channel = new MessageChannel()
    const finish = result => {
      channel.port1.close()
      if (result !== 'accepted') {
        requestedWorker = null
        publishUpdate(registration?.waiting ? 'waiting' : 'failed')
      }
      resolve(result)
    }
    channel.port1.onmessage = event => finish(event.data)
    try {
      worker.postMessage({ type: 'FLUENTIA_APPLY_UPDATE' }, [channel.port2])
    } catch { finish('failed') }
  })
}
export async function checkForUpdate() {
  if (!navigator.onLine) return 'offline'
  if (!registration?.active || !getServiceWorker()?.controller) return 'unavailable'
  if (registration.waiting) return 'waiting'
  if (registration.installing || requestedWorker) return 'installing'
  if (checking) return checking
  if (updateState === 'failed') publishUpdate('idle')
  checking = (async () => {
    try {
      await registration.update()
      if (registration.waiting) return 'waiting'
      if (registration.installing) return 'installing'
      return updateState === 'failed' ? 'failed' : 'current'
    } catch {
      if (registration.active && !registration.waiting) publishUpdate('failed')
      return 'failed'
    } finally { checking = null }
  })()
  return checking
}
export async function registerShell() {
  const worker = getServiceWorker()
  if (!import.meta.env.PROD || !window.isSecureContext || !worker) {
    publish('unsupported')
    return null
  }
  try {
    registration = await worker.register(import.meta.env.BASE_URL + 'sw.js', {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    })
    observeRegistration(registration, worker)
    publish('registered')
    return registration
  } catch {
    publish('failed')
    return null
  }
}
