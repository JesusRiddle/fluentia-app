import { setCacheNameDetails, clientsClaim } from 'workbox-core'
import { precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'

setCacheNameDetails({ prefix: 'fluentia-app', suffix: 'shell-v1' })
precacheAndRoute(self.__WB_MANIFEST, { cleanURLs: false, directoryIndex: null })
const root = new URL(self.registration.scope)
const escapeRegex = (value) => value.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&')
registerRoute(new NavigationRoute(createHandlerBoundToURL(new URL('index.html', root).href), {
  allowlist: [new RegExp('^' + escapeRegex(root.pathname) + '(?:index\\.html)?(?:\\?.*)?$')],
}))
clientsClaim()
