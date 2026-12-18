import { useEffect, useState, useSyncExternalStore } from 'react'
import UpdateNotice from './UpdateNotice.jsx'
import { getRegistrationState, subscribeRegistration } from '../pwa/register.js'

function checkShell(controller) {
  return new Promise(resolve => {
    if (!controller) return resolve(false)
    const channel = new MessageChannel()
    const finish = value => {
      clearTimeout(timer)
      channel.port1.close()
      resolve(value === true)
    }
    const timer = setTimeout(() => finish(false), 2500)
    channel.port1.onmessage = event => finish(event.data)
    try { controller.postMessage({ type: 'FLUENTIA_CHECK_SHELL' }, [channel.port2]) }
    catch { finish(false) }
  })
}

export default function PwaStatus() {
  const registration = useSyncExternalStore(subscribeRegistration, getRegistrationState)
  const [online, setOnline] = useState(navigator.onLine)
  const [shell, setShell] = useState('checking')
  useEffect(() => {
    let generation = 0
    let alive = true
    const worker = navigator.serviceWorker
    const refresh = async () => {
      const id = ++generation
      setOnline(navigator.onLine)
      const controller = worker?.controller
      const ready = await checkShell(controller)
      if (alive && id === generation) setShell(ready ? 'ready' : controller ? 'missing' : 'pending')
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
    <span>Mazos y voces: descarga aún no disponible</span>
  </div><UpdateNotice /></>
}
