import { useState, useSyncExternalStore } from 'react'
import { getUpdateState, subscribeUpdate, checkForUpdate, applyUpdate } from '../pwa/register.js'

export default function UpdateNotice({ online, studyIdle, contentIdle, onPrepareUpdate }) {
  const state = useSyncExternalStore(subscribeUpdate, getUpdateState)
  const [dismissed, setDismissed] = useState(false)
  const [message, setMessage] = useState('')
  if (state === 'idle') return null
  if (state === 'installing') return <p className="settings-update" role="status">Preparando nueva versión…</p>
  if (state === 'applying') return <section className="settings-update" role="status">
    <p className="settings-update-title">Actualizando Fluentia…</p>
    <p>La app se recargará sola. Si tarda demasiado, cierra Fluentia y vuelve a abrirla.</p>
  </section>
  if (state === 'failed') return <section className="settings-update" aria-label="Actualización de Fluentia">
    <p role="status">No se pudo actualizar. Puedes seguir usando Fluentia.</p>
    {!online && <p>Conéctate a internet para reintentar.</p>}
    <button type="button" className="pill-btn" disabled={!online} onClick={checkForUpdate}>Reintentar actualización</button>
  </section>
  const updateNow = async () => {
    setMessage('')
    onPrepareUpdate?.()
    const result = await applyUpdate()
    if (result === 'other-clients') setMessage('Cierra las otras ventanas de Fluentia e inténtalo de nuevo.')
    else if (result !== 'accepted') setMessage('No se pudo aplicar la actualización. Cierra Fluentia y vuelve a abrirla.')
  }
  return <section className="settings-update" aria-label="Actualización de Fluentia">
    <p className="settings-update-title" role="status">Nueva versión disponible.</p>
    {!dismissed ? <>
      <p>{!studyIdle ? 'Termina tu sesión y el temporizador antes de actualizar.' : !contentIdle ? 'Espera a que termine la operación de contenido.' : 'Tu actualización está lista.'}</p>
      {message && <p role="status">{message}</p>}
      <div className="content-actions">
        <button type="button" className="pill-btn content-primary" disabled={!studyIdle || !contentIdle} onClick={updateNow}>Actualizar ahora</button>
        <button type="button" className="pill-btn" onClick={() => setDismissed(true)}>Más tarde</button>
      </div>
    </> : <button type="button" className="pill-btn" onClick={() => setDismissed(false)}>Ver cómo actualizar</button>}
  </section>
}
