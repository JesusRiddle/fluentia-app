import { useState, useSyncExternalStore } from 'react'
import { version as appVersion } from '../../package.json'
import { getUpdateState, getWaitingRelease, subscribeUpdate, checkForUpdate, applyUpdate } from '../pwa/register.js'

export default function UpdateNotice({ online, studyIdle, contentIdle, onPrepareUpdate }) {
  const state = useSyncExternalStore(subscribeUpdate, getUpdateState)
  const available = useSyncExternalStore(subscribeUpdate, getWaitingRelease)
  const [showChanges, setShowChanges] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState(null)
  const busy = search === 'checking' || state === 'installing' || state === 'applying'
  const check = async () => {
    setSearch('checking')
    setSearch(await checkForUpdate())
  }
  const updateNow = async () => {
    setMessage('')
    onPrepareUpdate?.()
    const result = await applyUpdate()
    if (result === 'other-clients') setMessage('Cierra las otras ventanas de Fluentia e inténtalo de nuevo.')
    else if (result !== 'accepted') setMessage('No se pudo aplicar la actualización. Cierra Fluentia y vuelve a abrirla.')
  }
  return <section className="settings-update" aria-label="Actualización de Fluentia">
    <div className="settings-status-row">
      <h3><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 7M19 16a8 8 0 0 1-13 3l-2-7"/></svg>Actualizaciones</h3>
      {online && state === 'idle' && search === 'current' && <span className="settings-status-pill is-online" role="status">Fluentia está al día.</span>}
      {state === 'waiting' && <span className="settings-status-pill is-update" role="status">Nueva versión disponible.</span>}
    </div>
    <p className="update-version"><span>Versión actual: </span><strong>{appVersion}</strong></p>
    {(state === 'waiting' || state === 'applying') && <p className="update-version"><span>Versión disponible: </span><strong>{available?.version || (available?.status === 'loading' ? 'Consultando…' : 'No identificada')}</strong></p>}
    {state === 'installing' && <p role="status">Preparando nueva versión…</p>}
    {state === 'applying' && <div role="status">
      <p className="settings-update-title">Actualizando Fluentia…</p>
      <p>La app se recargará sola. Si tarda demasiado, cierra Fluentia y vuelve a abrirla.</p>
    </div>}
    {state === 'failed' && <p role="status">No se pudo actualizar. Puedes seguir usando Fluentia.</p>}
    {state === 'waiting' && <>
      {(!studyIdle || !contentIdle) && <p>{!studyIdle ? 'Termina tu sesión y el temporizador antes de actualizar.' : 'Espera a que termine la operación de contenido.'}</p>}
      {message && <p role="status">{message}</p>}
      <div className="content-actions update-actions">
        <button type="button" className="pill-btn update-primary" disabled={!studyIdle || !contentIdle} onClick={updateNow}>Actualizar ahora</button>
        <button type="button" className="pill-btn" aria-expanded={showChanges} aria-controls="update-changes" onClick={() => setShowChanges(value => !value)}>{showChanges ? 'Ocultar cambios' : 'Ver cambios'}</button>
      </div>
      <div id="update-changes" className="update-changes" aria-label="Novedades de la versión" hidden={!showChanges}>
        {available?.status === 'loading' ? <p role="status">Consultando novedades…</p> : available?.changes?.length ?
          <ul>{available.changes.map((change, index) => <li key={index}>{change}</li>)}</ul> :
          <p>Las novedades de esta versión no están disponibles.</p>}
      </div>
    </>}
    {!online && state !== 'applying' && <p role="status">Conéctate a internet para buscar actualizaciones.</p>}
    {search === 'checking' && state === 'idle' && <p role="status">Buscando actualizaciones…</p>}
    {online && state === 'idle' && search === 'unavailable' && <p role="status">La búsqueda no está disponible todavía.</p>}
    {online && state === 'idle' && search === 'failed' && <p role="status">No se pudo comprobar si hay actualizaciones.</p>}
    <button type="button" className={`pill-btn ${state === 'waiting' ? 'update-search-waiting' : 'content-primary'}`} disabled={!online || busy || state === 'waiting'} onClick={check}>Buscar actualizaciones</button>
  </section>
}
