import { useEffect, useState } from 'react'

export function useContentSpace(state, contentId) {
  const [estimate, setEstimate] = useState(null)
  const [persistence, setPersistence] = useState('unknown')
  useEffect(() => {
    let alive = true
    if (!['not-downloaded', 'incomplete'].includes(state)) return
    const storage = navigator.storage
    async function inspect() {
      try {
        const { usage, quota } = await storage.estimate()
        if (alive) setEstimate({ state, contentId, free: Number.isFinite(usage) && Number.isFinite(quota) && usage >= 0 && quota >= 0 ? Math.max(0, quota - usage) : null })
      } catch { if (alive) setEstimate({ state, contentId, free: null }) }
    }
    void inspect()
    return () => { alive = false }
  }, [state, contentId])
  useEffect(() => {
    let alive = true
    async function inspect() {
      try {
        if (await navigator.storage?.persisted?.() && alive) setPersistence(previous => previous === 'unknown' ? 'granted' : previous)
      } catch { /* persistence remains optional */ }
    }
    void inspect()
    return () => { alive = false }
  }, [])
  async function persist() {
    setPersistence('requesting')
    try {
      setPersistence(await navigator.storage.persist() ? 'granted' : 'denied')
    } catch { setPersistence('unavailable') }
  }
  const free = estimate?.state === state && estimate.contentId === contentId ? estimate.free : null
  return { free, persistence, persist, canPersist: typeof navigator.storage?.persist === 'function' }
}
