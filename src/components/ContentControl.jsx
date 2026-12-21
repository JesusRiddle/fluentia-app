import { useRef, useState } from 'react'
import { useContentSpace } from '../pwa/useContentSpace.js'
import { contentBusy } from '../pwa/useContentControl.js'

const decimal = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 })
const size = bytes => decimal.format(bytes / 1e6) + ' MB'
const labels = {
  checking: 'Comprobando contenido…',
  unavailable: 'Contenido sin conexión no disponible',
  unsupported: 'Este navegador no permite descargar contenido',
  'not-downloaded': 'Contenido no descargado',
  incomplete: 'El contenido necesita reparación',
  'cleanup-pending': 'Eliminación pendiente',
  ready: 'Contenido descargado',
  preparing: 'Preparando descarga…',
  downloading: 'Descargando contenido…',
  verifying: 'Verificando contenido…',
  committing: 'Finalizando descarga…',
  deleting: 'Eliminando contenido…',
  cancelling: 'Cancelando descarga…',
  busy: 'Otra descarga u operación en curso',
  error: 'No se pudo comprobar el contenido',
}

export default function ContentControl({ readOnly, control }) {
  const { view, session } = control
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
  const progress = state === 'downloading' || state === 'verifying' || state === 'committing'
  const action = method => session.current?.[method]()
  return <section className="content-control" aria-label="Contenido sin conexión">
    <div className="content-info">
      <h2><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 16H6a4 4 0 0 1 0-8 6 6 0 0 1 11.5-1A4.5 4.5 0 0 1 19 16h-2M12 11v10m-4-4 4 4 4-4"/></svg>Contenido sin conexión</h2>
      <div className="settings-status-row">
        <p className={state === 'ready' ? 'settings-success' : undefined} role="status">{labels[state] || labels.error}</p>
        {descriptor && <span className="content-meta">{size(descriptor.payloadBytes)}</span>}
      </div>
      {descriptor && <p className="content-meta">{descriptor.catalog.decks} mazos · {descriptor.catalog.cards.toLocaleString('es-MX')} tarjetas · 5 idiomas</p>}
      {descriptor && state === 'not-downloaded' && view.previousVersion && <p className="content-meta">Descarga el contenido de esta versión.</p>}
      {canDownload && free !== null && free < descriptor.payloadBytes && <p className="content-meta">Puede faltar espacio. Libera espacio o intenta la descarga.</p>}
      {state === 'ready' && persistence === 'granted' && <p className="sr-only" role="status">Protección adicional activada.</p>}
      {state === 'ready' && ['denied', 'unavailable'].includes(persistence) && <p role="status">El dispositivo podría eliminar la descarga si necesita espacio.</p>}
      {progress && descriptor && <div className="content-progress">
        <progress aria-label="Progreso de descarga" value={bytes} max={descriptor.payloadBytes} />
        <span>{size(bytes)} / {size(descriptor.payloadBytes)}</span>
      </div>}
      {notice && notice !== (labels[state] || labels.error) && <p role="status">{notice}</p>}
      {canDownload && !online && <p className="content-meta">Conéctate a internet para continuar.</p>}
      {busy && !owned && state !== 'busy' && state !== 'deleting' && state !== 'cancelling' && <p className="content-meta">En curso en otra ventana.</p>}
    </div>
    {!readOnly && <div className="content-actions">
      {canDownload && <button type="button" className="pill-btn content-primary" disabled={!online} onClick={() => action('start')}>
        {state === 'incomplete' ? 'Reparar contenido' : view.retry ? 'Reintentar descarga' : view.previousVersion ? 'Actualizar contenido' : 'Descargar contenido'}
      </button>}
      {owned && ['preparing', 'downloading', 'verifying'].includes(state) && <button type="button" className="pill-btn" onClick={() => action('cancel')}>Cancelar descarga</button>}
      {state === 'ready' && canPersist && persistence !== 'granted' && <button type="button" className="pill-btn" disabled={persistence === 'requesting'} title="Reduce el riesgo de que el dispositivo elimine la descarga" onClick={persist}>Proteger descarga</button>}
      {canRemove && <button type="button" className="pill-btn content-danger" onClick={() => confirm(false)}>{state === 'cleanup-pending' ? 'Reintentar eliminación' : 'Eliminar contenido'}</button>}
      {state === 'ready' && view.obsoleteVersions && <button type="button" className="pill-btn content-danger" onClick={() => confirm(true)}>Eliminar versiones anteriores</button>}
      {['error', 'unavailable', 'unsupported'].includes(state) && <button type="button" className="pill-btn" onClick={() => action('refresh')}>Comprobar contenido</button>}
    </div>}
    <dialog ref={dialog} className="content-dialog" aria-labelledby="content-delete-title" aria-describedby="content-delete-description">
      <h2 id="content-delete-title">{previous ? '¿Eliminar versiones anteriores?' : '¿Eliminar contenido descargado?'}</h2>
      <p id="content-delete-description">{previous ? 'Se eliminarán las descargas de versiones anteriores. Cierra las demás ventanas de Fluentia. Tu contenido actual, repasos y ajustes se conservarán.' : 'Se eliminará la descarga de este dispositivo. Tus repasos y ajustes se conservarán. Puedes descargar el contenido de nuevo.'}</p>
      <form method="dialog" className="content-actions">
        <button type="submit" className="pill-btn" autoFocus>Conservar</button>
        <button type="submit" className="pill-btn content-danger" onClick={() => { if (confirmed.current === session.current) action(previous ? 'cleanPrevious' : 'remove') }}>{previous ? 'Eliminar versiones' : 'Eliminar descarga'}</button>
      </form>
    </dialog>
  </section>
}
