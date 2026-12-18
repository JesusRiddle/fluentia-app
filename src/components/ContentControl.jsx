import { useRef, useState } from 'react'
import { useContentSpace } from '../pwa/useContentSpace.js'
import { contentBusy, useContentControl } from '../pwa/useContentControl.js'

const decimal = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 })
const size = bytes => decimal.format(bytes / 1e6) + ' MB'
const labels = {
  checking: 'Comprobando contenido…',
  unavailable: 'Contenido sin conexión no disponible todavía.',
  unsupported: 'Este navegador no admite la descarga segura de contenido.',
  'not-downloaded': 'Contenido no descargado',
  incomplete: 'Contenido incompleto o dañado',
  'cleanup-pending': 'Eliminación pendiente',
  ready: 'Contenido disponible sin conexión',
  preparing: 'Preparando descarga…',
  downloading: 'Descargando contenido…',
  verifying: 'Verificando contenido…',
  committing: 'Finalizando descarga…',
  deleting: 'Eliminando contenido…',
  cancelling: 'Cancelando descarga…',
  busy: 'Otra operación de contenido en curso',
  error: 'No se pudo comprobar el contenido',
}

export default function ContentControl({ hidden }) {
  const { view, session } = useContentControl()
  const dialog = useRef(null)
  const confirmed = useRef(null)
  const [previous, setPrevious] = useState(false)
  const confirm = old => { setPrevious(old); confirmed.current = session.current; dialog.current?.showModal() }
  const { state, descriptor, online, owned, notice } = view
  const { free, persistence, persist, canPersist } = useContentSpace(state, descriptor?.contentId)
  const busy = contentBusy(state)
  const canDownload = ['not-downloaded', 'incomplete'].includes(state) && descriptor
  const canRemove = ['ready', 'incomplete', 'cleanup-pending'].includes(state)
  const bytes = Math.min(view.bytes ?? 0, descriptor?.payloadBytes ?? 0)
  const files = Math.min(view.files ?? 0, descriptor?.resources.length ?? 0)
  const progress = state === 'downloading' || state === 'verifying' || state === 'committing'
  const action = method => session.current?.[method]()
  return <section className="content-control" aria-label="Contenido sin conexión" hidden={hidden}>
    <div className="content-info">
      <h2>Contenido sin conexión</h2>
      <p role="status">{labels[state] || labels.error}</p>
      {descriptor && <p className="content-meta">{descriptor.catalog.decks} mazos · {descriptor.catalog.cards.toLocaleString('es-MX')} tarjetas · 5 idiomas · {size(descriptor.payloadBytes)}</p>}
      {descriptor && state === 'not-downloaded' && view.previousVersion && <p className="content-meta">Hay contenido de una versión anterior; descarga el de esta versión.</p>}
      {canDownload && <p className="content-meta">
        {size(descriptor.payloadBytes)} adicionales como mínimo, más espacio de gestión. {free === null
          ? 'Espacio libre estimado no disponible.'
          : `Espacio libre estimado del origen: ${size(free)}.`}
        {free !== null && free < descriptor.payloadBytes && ' Puede faltar espacio; puedes intentar la descarga.'}
      </p>}
      {state === 'ready' && persistence === 'granted' && <p className="content-meta">Almacenamiento persistente del origen concedido; no garantiza conservación indefinida.</p>}
      {state === 'ready' && !canPersist && persistence !== 'granted' && <p className="content-meta">Este navegador no permite solicitar almacenamiento persistente.</p>}
      {persistence === 'denied' && <p role="status">El navegador no concedió persistencia. El contenido puede ser eliminado por el sistema.</p>}
      {persistence === 'unavailable' && <p role="status">No se pudo solicitar persistencia. La descarga sigue disponible.</p>}
      {progress && descriptor && <div className="content-progress">
        <progress aria-label="Progreso de descarga" value={bytes} max={descriptor.payloadBytes} />
        <span>{size(bytes)} / {size(descriptor.payloadBytes)} · {files}/{descriptor.resources.length} archivos</span>
      </div>}
      {notice && <p role="status">{notice}</p>}
      {canDownload && !online && <p className="content-meta">Conéctate a internet para descargar o reparar.</p>}
      {busy && !owned && state !== 'deleting' && state !== 'cancelling' && <p className="content-meta">Espera a que termine la operación.</p>}
    </div>
    <div className="content-actions">
      {canDownload && <button type="button" className="pill-btn content-primary" disabled={!online} onClick={() => action('start')}>
        {state === 'incomplete' ? 'Reparar contenido' : view.retry ? 'Reintentar descarga' : view.previousVersion ? 'Actualizar contenido' : 'Descargar contenido'}
      </button>}
      {owned && ['preparing', 'downloading', 'verifying'].includes(state) && <button type="button" className="pill-btn" onClick={() => action('cancel')}>Cancelar descarga</button>}
      {state === 'ready' && canPersist && persistence !== 'granted' && <button type="button" className="pill-btn" disabled={persistence === 'requesting'} onClick={persist}>Solicitar almacenamiento persistente</button>}
      {canRemove && <button type="button" className="pill-btn" onClick={() => confirm(false)}>{state === 'cleanup-pending' ? 'Reintentar eliminación' : 'Eliminar contenido'}</button>}
      {state === 'ready' && view.obsoleteVersions && <button type="button" className="pill-btn" onClick={() => confirm(true)}>Eliminar versiones anteriores</button>}
      {['error', 'unavailable', 'unsupported'].includes(state) && <button type="button" className="pill-btn" onClick={() => action('refresh')}>Comprobar contenido</button>}
    </div>
    <dialog ref={dialog} className="content-dialog" aria-labelledby="content-delete-title" aria-describedby="content-delete-description">
      <h2 id="content-delete-title">{previous ? '¿Eliminar versiones anteriores?' : '¿Eliminar contenido descargado?'}</h2>
      <p id="content-delete-description">{previous ? 'Se eliminarán las descargas registradas de versiones anteriores. Cierra las demás ventanas de Fluentia. El contenido actual, repasos y ajustes se conservarán.' : 'Se eliminará el contenido de esta versión en este dispositivo. Tus repasos, preferencias y aplicación base se conservarán. Podrás descargarlo de nuevo.'}</p>
      <form method="dialog" className="content-actions">
        <button type="submit" className="pill-btn" autoFocus>Conservar</button>
        <button type="submit" className="pill-btn content-primary" onClick={() => { if (confirmed.current === session.current) action(previous ? 'cleanPrevious' : 'remove') }}>{previous ? 'Eliminar versiones' : 'Eliminar descarga'}</button>
      </form>
    </dialog>
  </section>
}
