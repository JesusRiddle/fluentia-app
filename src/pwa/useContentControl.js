import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getServiceWorker } from '../utils/browserSafety.js'
import { connectContentWorker } from './contentClient.js'
import { getContentController, subscribeContentController } from '../utils/contentJson.js'

export const contentBusy = state => ['preparing', 'downloading', 'verifying', 'committing', 'deleting', 'cancelling', 'busy'].includes(state)

const errors = {
  network: 'Se interrumpió la conexión. Reconecta e inténtalo de nuevo.',
  timeout: 'La operación tardó demasiado. Comprueba el estado y reintenta.',
  quota: 'No hay espacio suficiente. Libera almacenamiento e inténtalo de nuevo.',
  integrity: 'El contenido no coincide con esta versión. Comprueba si hay una actualización.',
  'invalid-response': 'El servidor no entregó el contenido esperado. Reintenta.',
  incompatible: 'No se pudo verificar esta versión. Comprueba la aplicación base y vuelve a abrir Fluentia si hay una actualización.',
  'other-clients': 'Cierra las otras pestañas o ventanas de Fluentia e inténtalo de nuevo.',
  storage: 'No se pudo acceder al almacenamiento. Comprueba el estado e inténtalo de nuevo.',
}
const resultNotice = (result, deleting) => {
  if (result.state === 'error') return errors[result.error] || errors.storage
  if (result.state === 'cancelled') return 'Descarga cancelada.'
  if (result.state === 'busy') return 'Hay otra operación en curso.'
  if (result.state === 'unsupported') return 'Este navegador no admite la descarga segura de contenido.'
  if (deleting === 'previous' && result.state === 'ready') return 'Versiones anteriores eliminadas. Se conserva el contenido actual.'
  if (deleting && result.state === 'not-downloaded') return 'Contenido eliminado. Tus repasos y ajustes se conservan.'
  return ''
}

export function useContentControl() {
  const controller = useSyncExternalStore(subscribeContentController, getContentController)
  const session = useRef(null)
  const [view, setView] = useState({ state: 'checking', online: navigator.onLine })
  useEffect(() => {
    let alive = true, revision = 0, timer, client, owned = null, mutating = false, cancelling = false, notice = '', retry = false
    const update = values => { if (alive) setView({ online: navigator.onLine, descriptor: client?.descriptor, controller, notice, retry, ...values }) }
    const schedule = (delay = 100) => {
      clearTimeout(timer)
      if (!mutating) timer = setTimeout(refresh, delay)
    }
    async function refresh() {
      if (!alive || mutating) return
      const id = ++revision
      clearTimeout(timer)
      setView(previous => previous.controller === controller && contentBusy(previous.state)
        ? { ...previous, online: navigator.onLine } : { state: 'checking', controller, online: navigator.onLine, descriptor: client?.descriptor })
      try {
        const connected = await connectContentWorker()
        if (!alive || id !== revision || mutating) return
        client = connected
        if (!client) return update({ state: 'unavailable' })
        const result = await client.status()
        if (!alive || id !== revision || mutating) return
        update({ ...result, owned: false, notice: notice || resultNotice(result, false) })
        if (contentBusy(result.state)) schedule(1500)
      } catch {
        if (alive && id === revision && !mutating) update({ state: 'error', notice: errors.timeout })
      }
    }
    async function operate(deleting) {
      if (!alive || !client || mutating) return
      mutating = true
      revision++
      clearTimeout(timer)
      notice = ''
      retry = false
      update({ state: deleting ? 'deleting' : 'preparing', owned: !deleting, bytes: 0, files: 0 })
      try {
        let result
        if (deleting) result = await (deleting === 'previous' ? client.cleanPrevious() : client.remove())
        else {
          owned = client.start(progress => {
            if (alive && !cancelling) update({ ...progress, owned: true })
          })
          result = await owned.result
        }
        notice = resultNotice(result, deleting)
        retry = !deleting && ['error', 'cancelled'].includes(result.state)
      } catch { notice = errors.timeout; retry = !deleting }
      finally {
        owned = null
        mutating = false
        cancelling = false
        if (alive) { update({ state: 'checking' }); void refresh() }
      }
    }
    async function cancel() {
      if (!owned || cancelling) return
      const operation = owned
      cancelling = true
      update({ state: 'cancelling', owned: true })
      try {
        const result = await operation.cancel()
        if (owned !== operation) return
        if (result.state === 'finishing') update({ state: 'committing' })
        else if (result.state === 'not-running') update({ state: 'checking' })
      } catch { if (owned === operation) { notice = errors.timeout; update({ state: 'cancelling', notice }) } }
    }
    session.current = { start: () => operate(false), remove: () => operate(true), cleanPrevious: () => operate('previous'), cancel, refresh: () => { notice = ''; retry = false; void refresh() } }
    const changed = () => {
      if (mutating) setView(previous => ({ ...previous, online: navigator.onLine }))
      else {
        revision++
        setView(previous => ({ ...previous, state: contentBusy(previous.state) ? previous.state : 'checking', online: navigator.onLine }))
        schedule()
      }
    }
    const visible = () => { if (!document.hidden) changed() }
    const message = event => {
      if (event.source !== controller || event.data?.type !== 'FLUENTIA_CONTENT_CHANGED') return
      if (!event.data.own && !mutating) { notice = ''; retry = false }
      changed()
    }
    void refresh()
    for (const event of ['focus', 'online', 'offline']) window.addEventListener(event, changed)
    document.addEventListener('visibilitychange', visible)
    const worker = getServiceWorker()
    worker?.addEventListener('message', message)
    return () => {
      alive = false
      revision++
      clearTimeout(timer)
      session.current = null
      for (const event of ['focus', 'online', 'offline']) window.removeEventListener(event, changed)
      document.removeEventListener('visibilitychange', visible)
      worker?.removeEventListener('message', message)
    }
  }, [controller])
  return { view: view.controller === controller ? view : { state: 'checking', online: navigator.onLine }, session }
}
