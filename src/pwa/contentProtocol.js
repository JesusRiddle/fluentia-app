export const BUNDLE_HEADER = 'X-Fluentia-Bundle'
export const VERSION_HEADER = 'X-Fluentia-Content'
export const ERROR_HEADER = 'X-Fluentia-Content-Error'

export function currentBundlePath() {
  const script = document.querySelector('script[type=module][src]')
  if (!script) return null
  const scope = new URL(import.meta.env.BASE_URL, location.origin)
  const url = new URL(script.src)
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) || url.search || url.hash) return null
  return url.pathname.slice(scope.pathname.length)
}
