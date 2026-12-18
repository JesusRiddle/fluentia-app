import { setCacheNameDetails, clientsClaim, cacheNames } from 'workbox-core'
import { precacheAndRoute, createHandlerBoundToURL, getCacheKeyForURL } from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'

setCacheNameDetails({ prefix: 'fluentia-app', suffix: 'shell-v1' })
const manifest = self.__WB_MANIFEST
precacheAndRoute(manifest, { cleanURLs: false, directoryIndex: null })
const root = new URL(self.registration.scope)
const escapeRegex = (value) => value.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&')
registerRoute(new NavigationRoute(createHandlerBoundToURL(new URL('index.html', root).href), {
  allowlist: [new RegExp('^' + escapeRegex(root.pathname) + '(?:index\\.html)?(?:\\?.*)?$')],
}))
clientsClaim()

// Repair only bytes belonging to this worker's build. No reload or cache deletion.
let repairing
async function validResponse(response, integrity) {
  if (!response?.ok || !integrity) return false
  const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())
  return integrity === 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(digest)))
}
async function inspectShell(repair = false) {
  try {
    const names = await caches.keys()
    if (!repair && !names.includes(cacheNames.precache)) return false
    const cache = await caches.open(cacheNames.precache)
    const missing = []
    for (const entry of manifest) {
      const key = getCacheKeyForURL(entry.url)
      if (!await validResponse(await cache.match(key), entry.integrity)) missing.push({ entry, key })
    }
    if (!missing.length) return true
    if (!repair) return false
    // Fetch all missing entries before writing any. Integrity rejects a newer deployment.
    const responses = await Promise.all(missing.map(async ({ entry, key }) => {
      const response = await fetch(new URL(entry.url, root), { cache: 'no-store', integrity: entry.integrity })
      if (!await validResponse(response, entry.integrity)) throw new Error('Invalid shell resource')
      return { key, response }
    }))
    for (const { key, response } of responses) await cache.put(key, response)
    return inspectShell()
  } catch { return false }
}
self.addEventListener('message', event => {
  const type = event.data?.type
  if (!event.ports[0] || !['FLUENTIA_CHECK_SHELL', 'FLUENTIA_REPAIR_SHELL'].includes(type)) return
  if (type === 'FLUENTIA_REPAIR_SHELL') {
    repairing ??= inspectShell(true).finally(() => { repairing = null })
  }
  event.waitUntil((repairing || inspectShell()).then(result => event.ports[0].postMessage(result)))
})
