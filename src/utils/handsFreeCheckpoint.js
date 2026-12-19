import { advanceCheckpoint, finishCheckpoint } from './learningStorage.js'

// One in-flight checkpoint operation and one latest boundary. A slow or denied
// store must not hold up playback or accumulate a queue of card writes.
export function createCheckpointWriter(scope, initial, startResult, onStatus = () => {}) {
  let latest = initial, saved = initial, ready = false, disabled = false
  let running = false, ending = false, completed = false

  function disable(status) {
    disabled = true
    // A confirmed replacement is not a storage outage: the former owner must stop.
    if (status === 'superseded') completed = true
    onStatus(status, status === 'superseded')
  }

  async function drain() {
    if (!ready || running || completed || (disabled && !ending)) return
    running = true
    try {
      while (!completed) {
        if (ending) {
          const result = await finishCheckpoint(scope, initial.sessionId)
          completed = true
          onStatus(result.status === 'saved' ? 'finished' : result.status)
          break
        }
        if (disabled || latest === saved) break
        const checkpoint = latest
        const result = await advanceCheckpoint(scope, initial.sessionId, checkpoint)
        if (result.status !== 'saved') { disable(result.status); continue }
        saved = checkpoint
      }
    } finally {
      running = false
    }
  }

  void startResult.then(result => {
    if (!['saved', 'duplicate'].includes(result.status)) { disable(result.status); return }
    ready = true
    onStatus('saved')
    void drain()
  })

  return {
    advance(boundary) {
      if (ending) return
      latest = { ...latest, ...boundary }
      void drain()
    },
    finish() {
      ending = true
      void drain()
    }
  }
}
