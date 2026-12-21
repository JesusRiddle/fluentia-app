import { useState, useSyncExternalStore } from 'react'
import { version as appVersion } from '../../package.json'
import { getUpdateState, getWaitingVersion, subscribeUpdate, checkForUpdate, applyUpdate } from '../pwa/register.js'

export default function UpdateNotice({ online, studyIdle, contentIdle, onPrepareUpdate }) {
  const state = useSyncExternalStore(subscribeUpdate, getUpdateState)
  const availableVersion = useSyncExternalStore(subscribeUpdate, getWaitingVersion)
  const [dismissed, setDismissed] = useState(false)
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
    <h3 className="settings-update-title">Actualizaciones</h3>
    <p>Versión actual: <strong>{appVersion}</strong></p>
    {(state === 'waiting' || state === 'applying') && <p>Versión disponible: <strong>{availableVersion || 'No identificada'}</strong></p>}
    {state === 'installing' && <p role="status">Preparando nueva versión…</p>}
    {state === 'applying' && <div role="status">
      <p className="settings-update-title">Actualizando Fluentia…</p>
      <p>La app se recargará sola. Si tarda demasiado, cierra Fluentia y vuelve a abrirla.</p>
    </div>}
    {state === 'failed' && <p role="status">No se pudo actualizar. Puedes seguir usando Fluentia.</p>}
    {state === 'waiting' && <>
      <p className="settings-update-title" role="status">Nueva versión disponible.</p>
      {!dismissed ? <>
        <p>{!studyIdle ? 'Termina tu sesión y el temporizador antes de actualizar.' : !contentIdle ? 'Espera a que termine la operación de contenido.' : 'Tu actualización está lista.'}</p>
        {message && <p role="status">{message}</p>}
        <div className="content-actions">
          <button type="button" className="pill-btn content-primary" disabled={!studyIdle || !contentIdle} onClick={updateNow}>Actualizar ahora</button>
          <button type="button" className="pill-btn" onClick={() => setDismissed(true)}>Más tarde</button>
        </div>
      </> : <button type="button" className="pill-btn" onClick={() => setDismissed(false)}>Ver cómo actualizar</button>}
    </>}
    {state !== 'applying' && <>
      {!online && <p role="status">Conéctate a internet para buscar actualizaciones.</p>}
      {online && state === 'idle' && search === 'current' && <p role="status">Fluentia está al día.</p>}
      {online && state === 'idle' && search === 'unavailable' && <p role="status">La búsqueda no está disponible todavía.</p>}
      {online && state === 'idle' && search === 'failed' && <p role="status">No se pudo comprobar si hay actualizaciones.</p>}
      <button type="button" className="pill-btn" disabled={!online || busy || state === 'waiting'} onClick={check}>
        {search === 'checking' ? 'Buscando actualizaciones…' : 'Buscar actualizaciones'}
      </button>
    </>}
  </section>
}
