import { useState, useSyncExternalStore } from 'react'
import { getUpdateState, subscribeUpdate, checkForUpdate } from '../pwa/register.js'

export default function UpdateNotice() {
  const state = useSyncExternalStore(subscribeUpdate, getUpdateState)
  const [dismissed, setDismissed] = useState(false)
  if (state === 'idle') return null
  if (state === 'installing') return <p className="pwa-status" role="status">Preparando nueva versión de Fluentia…</p>
  if (state === 'failed') return <section className="pwa-update" aria-label="Actualización de Fluentia">
    <p role="status">No se pudo comprobar o preparar la actualización. Puedes seguir utilizando la versión actual.</p>
    <button type="button" className="pill-btn" onClick={checkForUpdate}>Reintentar actualización</button>
  </section>
  return <section className="pwa-update" aria-label="Actualización de Fluentia">
    <p role="status">Nueva versión disponible.</p>
    {!dismissed ? <>
      <p>Termina tu sesión y el temporizador. Cierra todas las pestañas e instancias de Fluentia y vuelve a abrirla para actualizar. No se recargará automáticamente.</p>
      <button type="button" className="pill-btn" onClick={() => setDismissed(true)}>Más tarde</button>
    </> : <button type="button" className="pill-btn" onClick={() => setDismissed(false)}>Ver cómo actualizar</button>}
  </section>
}
