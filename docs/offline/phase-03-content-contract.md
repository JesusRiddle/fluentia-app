# Fase 3 — Contrato de contenido offline

Referencia técnica vigente para mantener el motor y distinguir el progreso pedagógico de los recursos descargables.

## Inventario de referencia (3.01)

| Nivel | Mazos | Tarjetas |
|---|---:|---:|
| A1 | 60 | 4,105 |
| A2 | 45 | 3,792 |
| B1 | 2 | 140 |
| B2 | 5 | 298 |
| Total | 112 | 8,335 |

153 entradas de catálogo; 41 pendientes. 117 payloads: 112 mazos multilingües (7,368,583 bytes) + cinco índices (5,122,971 bytes), total 12,491,554 bytes (12.49 MB). Cinco idiomas en/fr/it/pt/de completos; 4,050 pares de ejemplos por idioma; 310 rutas opcionales ausentes y 19 muestras hex. Las cifras son una baseline, no cuotas ni evidencia lingüística; recalcular por build. Los 35 títulos internos distintos del catálogo no son IDs; conservarlos para marcas.

`npm run build` genera conteos, índices y lista de imágenes ausentes; `node scripts/audit-content-build.mjs` inventaría bytes, SHA-256, catálogo, IDs y filas. `verify-content-build.mjs` contrasta fuentes/copias reales, cobertura y fixtures negativos. Cinco índices generados desde la misma fuente; rechazar mazos parcialmente traducidos. No editar archivos generados, duplicar por idioma ni descargar imágenes opcionales/externas.

## Descriptor y shell

- Esquema 1, rutas relativas estrictas bajo scope, sin query, fragmentos, escapes ni traversal. Recursos únicos ordenados por path, tipo deck/index, moduleId o language, bytes enteros y SHA-256. Catálogo e imágenes son metadatos.
- `contentId`: SHA-256 hex UTF-8 de JSON.stringify({schemaVersion:1,resources}); claves de recurso ordenadas path, type, moduleId o language, bytes, sha256. `shellId`: SHA-256 hex de lista JSON {url,integrity} de entradas originales ordenadas por url; excluye descriptor y SW. Cambios de UI no invalidan contenido idéntico; no equivale a identidad del código SW.
- `scripts/content-build.mjs` genera descriptor desde dist y Vite, serializa JSON + salto de línea, agrega únicamente `content/manifest-<sha256>.json` a precache con revision:null e integrity SRI. Descriptor, ancla y bundle principal se contrastan en ejecución; no descriptor mutable ni endpoint de red confiado.
- Shell F3 tiene 10 entradas, presupuesto <1 MiB; payloads educativos excluidos. Manifiesto web de instalación independiente.

## Almacenamiento y publicación

- `contentStorage.js`: IDB `fluentia-app-content-v1`, store records: `generation:<cacheName>` y `published:<contentId>`. Cache Storage `fluentia-app-content-v1:<contentId>:<generation>`; propiedad por registro exacto, no por prefijo.
- Staging aislado, máximo tres descargas simultáneas; HTTP 200, MIME JSON, misma URL/origen exactos, sin redirecciones ni caché HTTP, tamaño decodificado y SHA-256; timeout 30 s por solicitud. No aceptar opacos ni HTML. Progreso tras escritura comprobada, verificar inventario exacto al terminar.
- Publicación atómica mediante transacción IDB que cambia puntero y generación, retirando anterior. No mutar paquete publicado. Si falla/cancela antes de commit, conservar anterior y descartar staging registrado sin referencia. No adoptar ni borrar huérfanos sin registro.
- Web Locks con scope propio: `fluentia-app-content-v1:operations` exclusivo para mutación/compartido para estado y `:readers` compartido para lecturas/exclusivo para borrado. Sin coordinación segura, deshabilitar mutación y mantener estudio online. No usar caducidad ciega ni lock de localStorage.
- Cancelación por propietario antes de commit; abortar espera de lectores. Retiradas del mismo contentId se limpian solo si no referenciadas y sin lector. Si ocupadas, conservar hasta otra operación.
- Borrar mediante diario: retirar puntero y marcar generaciones deleting en transacción; luego eliminar cachés exactas y registros. Reintentar diario interrumpido. Otra versión se conserva hasta que la actual esté íntegra y el usuario confirme limpieza; requerir ausencia de otras ventanas del scope, revalidada al adquirir lock exclusivo. Riesgo residual después del último censo documentado en seguimiento.

## Lectura y protocolo

- `loadContentJson` etiqueta GET educativos con `X-Fluentia-Bundle` según script módulo real. SW restringe a cliente/origen/scope y rutas exactas; comprueba descriptor anclado y compatibilidad.
- `contentRead.js`: priorizar paquete publicado compatible aun online, verificar individualmente status/MIME/bytes/digest. Si falta, está corrupto o no se obtiene lock, usar red verificada exacta; no publicar/reparar silenciosamente. Rechazar discrepancia versión, ruta ajena o bytes inválidos. Devolver `X-Fluentia-Content` para identidad verificada; `X-Fluentia-Content-Error` para fallo recuperable.
- Sin controlador compatible, bundle diferente o descriptor ausente/dañado, acceso exclusivamente de red sin identidad certificada (quitar cabeceras de identidad de red); no usar paquete incompatible ni anunciar listo. No sustituir JSON con HTML.
- Índice de búsqueda ligado a controlador, idioma e identidad; la apertura exige misma versión que índice, también si es null (legacy). Cancelar obsoletos y recargar índice ante incompatibilidad. Sesión ya cargada y temporizador sobreviven actualizaciones naturales.
- RPC MessageChannel: `FLUENTIA_GET_CONTENT_MANIFEST` con bundlePath, devuelve {path,descriptor} o null; `FLUENTIA_CONTENT_STATUS/START/CANCEL/DELETE/CLEAN_PREVIOUS` con bundlePath y contentId. Mutaciones/cancelación requieren UUID v4 operationId; cancelación solo del cliente propietario. Progreso y resultado con contentId/operationId; descartar respuestas de controlador/generación obsoletos. Timeout RPC no significa cancelación.

## Cuota y recuperación

Estimación orientativa de bytes adicionales completos + overhead, sin borrar versión previa; permitir intento explícito aun con estimación baja/desconocida. Tratar QuotaExceededError real, storage/DB/caché corruptos o expulsados; no declarar ready por conteos. Persistencia por gesto sin garantía. Diferenciar shell, contenido, audio. Estado y comprobación/reparación al foco, visibilidad, conexión, controlador y operaciones; confirmación antes de borrar. Nunca borrar progreso ni ajustes.

## Resultado 3.09

Cierre en c824a1e, auditoría F1–F5 en 69cc574; enlaces en [seguimiento](README.md#evidencia-técnica-consolidada). Tests permanentes: verify-content-build/payload/download/quota/update/quality, verify-card-search y regresiones F2. Miden bytes/uso CDP, coexistencia y latencia/heap de página (no memoria total ni rendimiento físico). Tres mayores payloads sumaban 3,138,202 bytes de arrays de verificación, más overhead; dos paquetes iguales 24,983,108 bytes sin overhead. [Protocolo físico](phase-03-android-validation.md) diferido.
