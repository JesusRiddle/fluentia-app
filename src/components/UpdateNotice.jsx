import { useState, useSyncExternalStore } from 'react'
import { getUpdateState, subscribeUpdate, checkForUpdate } from '../pwa/register.js'

export default function UpdateNotice({ online }) {
  const state = useSyncExternalStore(subscribeUpdate, getUpdateState)
  const [dismissed, setDismissed] = useState(false)
  if (state === 'idle') return null
  if (state === 'installing') return <p className="settings-update" role="status">Preparando nueva versión…</p>
  if (state === 'failed') return <section className="settings-update" aria-label="Actualización de Fluentia">
    <p role="status">No se pudo actualizar. Puedes seguir usando Fluentia.</p>
    {!online && <p>Conéctate a internet para reintentar.</p>}
    <button type="button" className="pill-btn" disabled={!online} onClick={checkForUpdate}>Reintentar actualización</button>
  </section>
  return <section className="settings-update" aria-label="Actualización de Fluentia">
    <p className="settings-update-title" role="status">Nueva versión disponible.</p>
    {!dismissed ? <>
      <p>Termina tu sesión y el temporizador. Cierra todas las ventanas y pestañas de Fluentia y vuelve a abrirla para actualizar.</p>
      <button type="button" className="pill-btn content-primary" onClick={() => setDismissed(true)}>Más tarde</button>
    </> : <button type="button" className="pill-btn" onClick={() => setDismissed(false)}>Ver cómo actualizar</button>}
  </section>
}
