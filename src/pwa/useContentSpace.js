import { useEffect, useState } from 'react'
import { getStorageManager } from '../utils/browserSafety.js'

export function useContentSpace(state, contentId) {
  const [estimate, setEstimate] = useState(null)
  const [persistence, setPersistence] = useState('unknown')
  useEffect(() => {
    let alive = true
    if (!['not-downloaded', 'incomplete'].includes(state)) return
    const storage = getStorageManager()
    async function inspect() {
      try {
        const { usage, quota } = await storage?.estimate?.() ?? {}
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
        if (await getStorageManager()?.persisted?.() && alive) setPersistence(previous => previous === 'unknown' ? 'granted' : previous)
      } catch { /* persistence remains optional */ }
    }
    void inspect()
    return () => { alive = false }
  }, [])
  async function persist() {
    setPersistence('requesting')
    try {
      const storage = getStorageManager()
      if (typeof storage?.persist !== 'function') { setPersistence('unavailable'); return }
      setPersistence(await storage.persist() ? 'granted' : 'denied')
    } catch { setPersistence('unavailable') }
  }
  const free = estimate?.state === state && estimate.contentId === contentId ? estimate.free : null
  return { free, persistence, persist, canPersist: typeof getStorageManager()?.persist === 'function' }
}
