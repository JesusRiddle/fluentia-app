import { version as appVersion } from '../package.json'
import releaseNotes from './pwa/release-notes.json'
import { BUNDLE_HEADER, VERSION_HEADER, ERROR_HEADER } from './pwa/contentProtocol.js'
import { contentReadError, readContent } from './pwa/contentRead.js'
import { startContentDownload, cancelContentDownload, contentStatus, deleteContent } from './pwa/contentDownload.js'
import { DESCRIPTOR_PATH, sha256Hex, shellIdentity, validateContentManifest } from './pwa/contentManifest.js'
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
// Only the descriptor anchored by this active worker is exposed; never trust network metadata.
async function anchoredContentManifest() {
  try {
    const anchors = manifest.filter(entry => DESCRIPTOR_PATH.test(entry.url))
    if (anchors.length !== 1 || !(await caches.keys()).includes(cacheNames.precache)) return null
    const anchor = anchors[0]
    const cache = await caches.open(cacheNames.precache)
    const response = await cache.match(getCacheKeyForURL(anchor.url))
    if (response?.status !== 200 || !await validResponse(response, anchor.integrity)) return null
    const bytes = await response.arrayBuffer()
    if (anchor.url !== 'content/manifest-' + await sha256Hex(bytes) + '.json') return null
    const descriptor = await validateContentManifest(JSON.parse(new TextDecoder().decode(bytes)))
    if (descriptor.shellId !== await shellIdentity(manifest)
      || !manifest.some(entry => entry.url === descriptor.bundlePath)) return null
    return { path: anchor.url, descriptor }
  } catch { return null }
}
function scopedClient(clientURL) {
  try {
    const client = new URL(clientURL)
    return client.origin === root.origin && client.pathname.startsWith(root.pathname)
  } catch { return false }
}
async function inspectContentManifest(bundlePath, clientURL) {
  if (!scopedClient(clientURL)) return null
  const result = await anchoredContentManifest()
  return result?.descriptor.bundlePath === bundlePath ? result : null
}
// Online-only access never certifies a publication or trusts version headers from the network.
async function onlineContent(request) {
  try {
    const response = await fetch(request, { cache: 'no-store' })
    if (!response.headers.has(VERSION_HEADER) && !response.headers.has(ERROR_HEADER)) return response
    const headers = new Headers(response.headers)
    headers.delete(VERSION_HEADER)
    headers.delete(ERROR_HEADER)
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
  } catch { return contentReadError('network', 503) }
}
// Only app-tagged, same-origin educational GETs are candidates; never intercept navigation or other assets.
registerRoute(({ url, request }) => url.origin === root.origin && url.pathname.startsWith(root.pathname)
  && !url.search && request.headers.has(BUNDLE_HEADER)
  && /^(?:data\/[a-z0-9_-]+|assets\/[a-zA-Z0-9_-]+)\.json$/.test(url.pathname.slice(root.pathname.length)),
async ({ url, request, event }) => {
  const client = await self.clients.get(event.clientId)
  if (!scopedClient(client?.url)) return contentReadError('incompatible')
  const result = await anchoredContentManifest()
  if (!result) return onlineContent(request)
  const { descriptor } = result
  // A different bundle gets online-only legacy access, never this worker's stored package.
  if (request.headers.get(BUNDLE_HEADER) !== descriptor.bundlePath) return onlineContent(request)
  const entry = descriptor.resources.find(resource => resource.path === url.pathname.slice(root.pathname.length))
  if (!entry) return contentReadError('incompatible')
  return readContent(root, descriptor, entry, request.signal)
})
async function announceContentChange(identity, operation, phase, resultState) {
  try {
    for (const client of await self.clients.matchAll({ type: 'window' })) {
      if (scopedClient(client.url)) client.postMessage({ type: 'FLUENTIA_CONTENT_CHANGED', contentId: identity.contentId, own: client.id === identity.clientId, operation, phase, resultState })
    }
  } catch { /* focus/status refresh remains available */ }
}
function handleContentOperation(event) {
  const { type, bundlePath, contentId, operationId } = event.data
  const port = event.ports[0]
  const send = value => { try { port.postMessage(value) } catch { /* client closed */ } }
  let client
  try { client = new URL(event.source?.url) } catch { return }
  if (!event.source?.id || client.origin !== root.origin || !client.pathname.startsWith(root.pathname)
    || typeof contentId !== 'string' || !/^[a-f0-9]{64}$/.test(contentId)) return
  const identity = { clientId: event.source.id, operationId, contentId }
  const lookup = async () => (await inspectContentManifest(bundlePath, client.href))?.descriptor
  let task
  if (type === 'FLUENTIA_CONTENT_STATUS') {
    task = lookup().then(descriptor => descriptor?.contentId === contentId
      ? contentStatus(root, descriptor) : { state: 'error', error: 'incompatible' })
  } else {
    if (typeof operationId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(operationId)) return
    task = type === 'FLUENTIA_CONTENT_CANCEL'
      ? Promise.resolve(cancelContentDownload(identity))
      : ['FLUENTIA_CONTENT_DELETE', 'FLUENTIA_CONTENT_CLEAN_PREVIOUS'].includes(type)
        ? deleteContent(root, identity, lookup, type === 'FLUENTIA_CONTENT_CLEAN_PREVIOUS' ? async () =>
          (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
            .every(window => !scopedClient(window.url) || window.id === identity.clientId) : null)
        : startContentDownload(root, identity, lookup, update => send({ kind: 'progress', ...update }))
  }
  const mutation = ['FLUENTIA_CONTENT_START', 'FLUENTIA_CONTENT_DELETE', 'FLUENTIA_CONTENT_CLEAN_PREVIOUS'].includes(type)
  event.waitUntil(Promise.all([mutation && announceContentChange(identity, type, 'started'), task.then(async result => {
    send({ kind: 'result', ...result, contentId, operationId })
    if (mutation) await announceContentChange(identity, type, 'finished', result.state)
  })]))
}
self.addEventListener('message', event => {
  const type = event.data?.type
  if (!event.ports[0]) return
  if (type === 'FLUENTIA_GET_APP_VERSION') {
    if (scopedClient(event.source?.url)) event.ports[0].postMessage({ version: appVersion, changes: releaseNotes[appVersion] ?? [] })
    return
  }
  if (type === 'FLUENTIA_APPLY_UPDATE') {
    event.waitUntil((async () => {
      let result = 'failed'
      try {
        if (event.source?.id && scopedClient(event.source.url) && await inspectShell()) {
          const windows = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
            .filter(window => scopedClient(window.url))
          if (windows.length !== 1 || windows[0].id !== event.source.id) result = 'other-clients'
          else {
            await self.skipWaiting()
            result = 'accepted'
          }
        }
      } catch { /* leave natural activation available */ }
      event.ports[0].postMessage(result)
    })())
    return
  }
  if (type === 'FLUENTIA_GET_CONTENT_MANIFEST') {
    event.waitUntil(inspectContentManifest(event.data.bundlePath, event.source?.url).then(result => event.ports[0].postMessage(result)))
    return
  }
  if (['FLUENTIA_CONTENT_STATUS', 'FLUENTIA_CONTENT_START', 'FLUENTIA_CONTENT_CANCEL', 'FLUENTIA_CONTENT_DELETE', 'FLUENTIA_CONTENT_CLEAN_PREVIOUS'].includes(type)) {
    handleContentOperation(event)
    return
  }
  if (!['FLUENTIA_CHECK_SHELL', 'FLUENTIA_REPAIR_SHELL'].includes(type)) return
  if (type === 'FLUENTIA_REPAIR_SHELL') {
    repairing ??= inspectShell(true).finally(() => { repairing = null })
  }
  event.waitUntil((repairing || inspectShell()).then(result => event.ports[0].postMessage(result)))
})
