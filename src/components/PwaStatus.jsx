import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getServiceWorker } from '../utils/browserSafety.js'
import UpdateNotice from './UpdateNotice.jsx'
import { getRegistrationState, subscribeRegistration } from '../pwa/register.js'

function checkShell(controller, repair = false) {
  return new Promise(resolve => {
    if (!controller) return resolve(false)
    const channel = new MessageChannel()
    const finish = value => {
      clearTimeout(timer)
      channel.port1.close()
      resolve(value === true)
    }
    const timer = setTimeout(() => finish(false), repair ? 30000 : 5000)
    channel.port1.onmessage = event => finish(event.data)
    try { controller.postMessage({ type: repair ? 'FLUENTIA_REPAIR_SHELL' : 'FLUENTIA_CHECK_SHELL' }, [channel.port2]) }
    catch { finish(false) }
  })
}

export default function PwaStatus({ studyIdle, contentIdle, applying, onPrepareUpdate }) {
  const registration = useSyncExternalStore(subscribeRegistration, getRegistrationState)
  const [online, setOnline] = useState(navigator.onLine)
  const [shell, setShell] = useState('checking')
  const [repairing, setRepairing] = useState(false)
  const [repairError, setRepairError] = useState(false)
  const generation = useRef(0)
  async function repairShell() {
    setRepairing(true)
    setRepairError(false)
    const controller = getServiceWorker()?.controller
    const id = ++generation.current
    const ready = await checkShell(controller, true)
    if (id === generation.current && controller === getServiceWorker()?.controller) {
      setShell(ready ? 'ready' : 'missing')
      setRepairError(!ready)
    }
    setRepairing(false)
  }
  useEffect(() => {
    let alive = true
    const worker = getServiceWorker()
    const refresh = async () => {
      const id = ++generation.current
      setOnline(navigator.onLine)
      const controller = worker?.controller
      const ready = await checkShell(controller)
      if (alive && id === generation.current && controller === worker?.controller) setShell(ready ? 'ready' : controller ? 'missing' : 'pending')
    }
    void refresh()
    const visible = () => { if (!document.hidden) void refresh() }
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', visible)
    worker?.addEventListener('controllerchange', refresh)
    return () => {
      alive = false
      generation.current++
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', visible)
      worker?.removeEventListener('controllerchange', refresh)
    }
  }, [registration])
  const text = shell === 'ready' ? 'App lista para abrir sin internet'
    : registration === 'unsupported' ? 'Este navegador no permite usar la app sin internet'
    : registration === 'failed' ? 'No se pudo preparar el uso sin internet'
    : shell === 'missing' ? 'La app necesita reparación'
    : 'Preparando el uso sin internet…'
  return <>
    <section className="settings-connectivity" aria-label="Estado de conectividad">
      <div className="settings-status-row">
        <h3><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/></svg>Conexión</h3>
        <span className={`settings-status-pill${online ? ' is-online' : ''}`} role="status">{online ? 'En línea' : 'Sin conexión'}</span>
      </div>
      <p className={`settings-detail${shell === 'ready' ? ' settings-success' : ''}`} role="status">{text}</p>
      {shell === 'missing' && online && !applying && <div className="settings-repair" aria-label="Reparación offline">
        <button type="button" className="pill-btn" disabled={repairing} onClick={repairShell}>{repairing ? 'Reparando…' : 'Reparar app'}</button>
        {repairError && <p role="status">No se pudo reparar la app. Comprueba tu conexión e inténtalo de nuevo.</p>}
      </div>}
    </section>
    <UpdateNotice online={online} studyIdle={studyIdle} contentIdle={contentIdle && !repairing} onPrepareUpdate={onPrepareUpdate} />
  </>
}
