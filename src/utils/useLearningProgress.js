import { useCallback, useEffect, useRef, useState } from 'react'
import { createAttemptLog } from './learningProgress.js'
import { readProgress, saveProgress } from './learningStorage.js'

// The caller mounts a new session when the module, language or mode changes.
export function useLearningProgress(moduleId, targetLang, track) {
  const [log] = useState(() => createAttemptLog(moduleId, targetLang, track))
  const [attempts, setAttempts] = useState(() => new Map())
  const [snapshot, setSnapshot] = useState({ status: 'loading' })
  const [now, setNow] = useState(() => Date.now())
  const active = useRef(false)
  const generation = useRef(0)

  const refresh = useCallback(async () => {
    const id = ++generation.current
    const result = await readProgress(moduleId, targetLang)
    if (active.current && id === generation.current) {
      setSnapshot(result)
      setNow(Date.now())
    }
  }, [moduleId, targetLang])

  useEffect(() => {
    active.current = true
    void refresh()
    const onFocus = () => { setNow(Date.now()); void refresh() }
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    window.addEventListener('focus', onFocus)
    return () => {
      active.current = false
      generation.current++
      window.removeEventListener('focus', onFocus)
      window.clearInterval(timer)
    }
  }, [refresh])

  const recordOutcome = (cardId, outcome) => {
    const event = log.record(cardId, outcome)
    if (!event) return
    const update = status => setAttempts(previous => new Map(previous).set(cardId, { outcome, status }))
    update('saving')
    void saveProgress(event).then(result => {
      if (!active.current) return
      update(result.status)
      void refresh()
    })
  }

  const statuses = [...attempts.values()].map(attempt => attempt.status)
  const warning = statuses.includes('stale')
    ? 'Hay un resultado no guardado por ser anterior a otro. Comprueba la hora del dispositivo.'
    : statuses.some(status => ['unavailable', 'corrupt', 'invalid'].includes(status))
      ? 'Hay resultados no guardados. Puedes seguir estudiando en esta sesión.'
      : ['unavailable', 'invalid'].includes(snapshot.status)
        ? 'Historial de estudio no disponible. Puedes seguir estudiando.'
        : snapshot.corruptKeys?.some(key => key[3] === track)
          ? 'No se pudo leer parte del historial. Los demás datos se conservan.'
          : null

  return { attempts, snapshot, now, recordOutcome, warning }
}
