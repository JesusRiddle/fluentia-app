import { useId, useState, useSyncExternalStore } from 'react'
import { getInstallState, subscribeInstall, requestInstall } from '../pwa/install.js'

export default function InstallControl() {
  const { status, message } = useSyncExternalStore(subscribeInstall, getInstallState)
  const [expanded, setExpanded] = useState(false)
  const helpId = useId()
  if (status === 'installed') return null
  const available = status === 'available'
  const busy = status === 'busy'
  return (
    <section className="pwa-install" aria-label="Instalación de Fluentia">
      <button type="button" className="pill-btn" disabled={busy}
        aria-expanded={available || busy ? undefined : expanded}
        aria-controls={available || busy ? undefined : helpId}
        onClick={available ? requestInstall : () => setExpanded(value => !value)}>
        {busy ? 'Abriendo instalación…' : available ? 'Instalar Fluentia' : 'Cómo instalar Fluentia'}
      </button>
      {status === 'manual' && expanded && (
        <div id={helpId} className="pwa-install-help">
          <p>En Chrome o Edge, abre el menú del navegador y busca «Instalar aplicación» o «Añadir a pantalla de inicio». En Safari para iPhone, usa Compartir y «Añadir a pantalla de inicio».</p>
          <p>Si no aparece esa opción, puedes seguir usando Fluentia en el navegador. Instalar la aplicación no descarga automáticamente los mazos ni las voces.</p>
        </div>
      )}
      {message && <p className="pwa-install-message" role="status">{message}</p>}
    </section>
  )
}
