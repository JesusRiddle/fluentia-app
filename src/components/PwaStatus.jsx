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

export default function PwaStatus() {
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
  const text = shell === 'ready' ? 'Aplicación base disponible sin conexión'
    : registration === 'unsupported' ? 'Modo sin conexión no disponible en este entorno'
    : registration === 'failed' ? 'No se pudo preparar el modo sin conexión'
    : shell === 'missing' ? 'Almacenamiento offline no verificado'
    : 'Preparando disponibilidad sin conexión…'
  return <><div className="pwa-status" role="status" aria-label="Estado de conectividad">
    <span>{online ? 'Conexión detectada' : 'Sin conexión'}</span>
    <span>{text}</span>
    <span>Voces: disponibilidad sin conexión no verificada</span>
  </div>{shell === 'missing' && online && <section className="pwa-update" aria-label="Reparación offline">
    <button type="button" className="pill-btn" disabled={repairing} onClick={repairShell}>{repairing ? 'Reparando…' : 'Reparar aplicación offline'}</button>
    {repairError && <p role="status">No se pudo reparar esta versión. Comprueba la conexión o termina tu sesión y vuelve a abrir Fluentia cuando haya una actualización.</p>}
  </section>}<UpdateNotice /></>
}
