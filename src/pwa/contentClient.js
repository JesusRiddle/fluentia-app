// Used by the download UI in 3.05; never initiates work unless start() is explicitly called.
const TIMEOUT = 15000
function request(controller, message, onProgress, long = false) {
  return new Promise((resolve, reject) => {
    if (!controller || navigator.serviceWorker?.controller !== controller) return reject(new Error('Incompatible controller'))
    const channel = new MessageChannel()
    let timer
    const finish = (error, result) => {
      clearTimeout(timer)
      channel.port1.close()
      navigator.serviceWorker.removeEventListener('controllerchange', changed)
      if (error) reject(error)
      else resolve(result)
    }
    const changed = () => finish(new Error('Controller changed'))
    const arm = () => {
      clearTimeout(timer)
      // A stalled operation can be reconciled by status/retry; a timeout never claims cancellation or readiness.
      timer = setTimeout(() => finish(new Error('Content worker did not respond')), long ? 120000 : TIMEOUT)
    }
    navigator.serviceWorker.addEventListener('controllerchange', changed)
    channel.port1.onmessage = event => {
      if (navigator.serviceWorker.controller !== controller) return changed()
      if (message.contentId && (event.data?.contentId !== message.contentId || event.data?.operationId !== message.operationId)) {
        return finish(new Error('Unexpected content response'))
      }
      if (event.data?.kind === 'progress') {
        arm()
        try { onProgress?.(event.data) } catch { /* observer failure must not interrupt the worker */ }
      } else finish(null, event.data)
    }
    arm()
    try { controller.postMessage(message, [channel.port2]) } catch (error) { finish(error) }
  })
}

export async function connectContentWorker() {
  const controller = navigator.serviceWorker?.controller
  const script = document.querySelector('script[type=module][src]')
  const scope = new URL(import.meta.env.BASE_URL, location.origin)
  if (!controller || !script) return null
  const url = new URL(script.src)
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) || url.search || url.hash) return null
  const bundlePath = url.pathname.slice(scope.pathname.length)
  const result = await request(controller, { type: 'FLUENTIA_GET_CONTENT_MANIFEST', bundlePath })
  if (!result?.descriptor || result.descriptor.bundlePath !== bundlePath || navigator.serviceWorker.controller !== controller) return null
  const { descriptor } = result
  const send = (type, operationId, onProgress, long) => request(controller, { type, bundlePath, contentId: descriptor.contentId, operationId }, onProgress, long)
  return {
    descriptor,
    status: () => send('FLUENTIA_CONTENT_STATUS'),
    start(onProgress) {
      const operationId = crypto.randomUUID()
      return {
        operationId,
        result: send('FLUENTIA_CONTENT_START', operationId, onProgress, true),
        cancel: () => send('FLUENTIA_CONTENT_CANCEL', operationId),
      }
    },
  }
}
