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

self.addEventListener('message', event => {
  if (event.data?.type !== 'FLUENTIA_CHECK_SHELL' || !event.ports[0]) return
  event.waitUntil((async () => {
    try {
      const names = await caches.keys()
      if (!names.includes(cacheNames.precache)) return event.ports[0].postMessage(false)
      const cache = await caches.open(cacheNames.precache)
      const results = await Promise.all(manifest.map(entry => cache.match(getCacheKeyForURL(entry.url))))
      event.ports[0].postMessage(results.every(response => response?.ok))
    } catch { event.ports[0].postMessage(false) }
  })())
})
