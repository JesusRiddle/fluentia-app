export function loadErrorMessage(resource, error) {
  if (!navigator.onLine) return `No se pudo cargar ${resource} sin conexión. Este contenido aún no está descargado. Reconecta e inténtalo de nuevo.`
  if (/^HTTP \d+$/.test(error?.message || '')) return `No se pudo cargar ${resource}: el servidor devolvió un error. Inténtalo de nuevo.`
  return `No se pudo cargar ${resource}. Comprueba tu conexión e inténtalo de nuevo.`
}
