import { BUNDLE_HEADER, VERSION_HEADER, ERROR_HEADER, currentBundlePath } from '../pwa/contentProtocol.js'

import { getServiceWorker } from './browserSafety.js'

export const getContentController = () => getServiceWorker()?.controller ?? null
export function subscribeContentController(listener) {
  const worker = getServiceWorker()
  worker?.addEventListener('controllerchange', listener)
  return () => worker?.removeEventListener('controllerchange', listener)
}

// No controller (dev, initial load, unsupported browser) retains online-only F2 access.
export async function loadContentJson(url, { signal, expectedVersion } = {}) {
  const controller = getContentController()
  const bundle = controller && currentBundlePath()
  const response = await fetch(url, { signal, cache: 'no-store', ...(bundle ? { headers: { [BUNDLE_HEADER]: bundle } } : {}) })
  if (!response.ok) {
    const code = response.headers.get(ERROR_HEADER)
    if (code) throw Object.assign(new Error('Content read failed'), { contentError: code })
    throw new Error('HTTP ' + response.status)
  }
  const version = bundle ? response.headers.get(VERSION_HEADER) : null
  const data = await response.json()
  if (controller !== getContentController() || (expectedVersion !== undefined && expectedVersion !== version)) {
    throw Object.assign(new Error('Content version changed'), { contentError: 'incompatible' })
  }
  return { data, version }
}
