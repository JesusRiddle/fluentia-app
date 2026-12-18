export function loadErrorMessage(resource, error) {
  if (error?.contentError === 'incompatible' || error?.contentError === 'integrity' || error?.contentError === 'invalid-response') return `No se pudo cargar ${resource}: el contenido no coincide con esta versión. Reconecta, comprueba si hay una actualización y reintenta.`
  if (!navigator.onLine) return `No se pudo cargar ${resource} sin conexión. Este contenido no está disponible o necesita reparación. Reconecta e inténtalo de nuevo.`
  if (error?.contentError === 'server' || /^HTTP \d+$/.test(error?.message || '')) return `No se pudo cargar ${resource}: el servidor devolvió un error. Inténtalo de nuevo.`
  return `No se pudo cargar ${resource}. Comprueba tu conexión e inténtalo de nuevo.`
}
