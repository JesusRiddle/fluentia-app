# 3.01 — Inventario de build y contrato de descarga

Baseline: 9ece17d2caf18ea7b416e38e7d0d8a3f70c00db3 (main 5a809273, 50 adelante/0 detrás, PR #56 abierto en borrador), [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50324824851) y [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50324834481) exitosas. Etapa ejecutada; comprobar CI del HEAD antes de 3.02. No se implementa todavía la descarga ni se modifica contenido educativo.

## Inventario reproducible

Desde raíz: `npm ci && npm run lint && npm run build && node scripts/verify-pwa-build.mjs`; luego `node scripts/audit-content-build.mjs` imprime JSON con las 117 rutas reales, tamaños sin compresión, SHA-256 hex, identificador reproducible y cobertura. CI ejecuta la auditoría después del build. Se contrasta catálogo, copias de dist, URL de índices en JS compilado, archivos generados, IDs y cada fila completa (incluidos ejemplos); rechaza diferencias, no presupone nombres por idioma. Dos builds locales produjeron el mismo informe. Este reporte es evidencia, no manifiesto consumido en producción.

| Nivel | Mazos | Tarjetas |
|---|---:|---:|
| A1 | 60 | 4,105 |
| A2 | 45 | 3,792 |
| B1 | 2 | 140 |
| B2 | 5 | 298 |
| C1/C2 | 0 | 0 |
| Total | 112 | 8,335 |

Catálogo: 153 IDs únicos, 41 entradas no disponibles. 112 archivos únicos en public/data y dist/data, sin huérfanos. Los 8,335 IDs son únicos incluso entre mazos; la clave funcional sigue siendo module.id + card.id para búsqueda y [level, module, idioma] + card.id para repaso. 35 títulos internos difieren del catálogo (no son IDs, sin colisiones de clave de repaso); no renombrar ni migrar marcas.

| Índice (dist/assets/) | Bytes | Filas | Ejemplos completos |
|---|---:|---:|---:|
| en-DISV-Rc7.json | 979,105 | 8,335 | 4,050 |
| fr-btg2_sce.json | 1,061,286 | 8,335 | 4,050 |
| it-DOGq95s9.json | 1,021,708 | 8,335 | 4,050 |
| pt-BvMwv8WH.json | 1,005,664 | 8,335 | 4,050 |
| de-UCv4KmM8.json | 1,055,208 | 8,335 | 4,050 |

100% de traducciones no vacías en los cinco idiomas; 41,675 filas de búsqueda y 20,250 ejemplos bilingües completos en conjunto, cero ejemplos unilateralmente incompletos y cero discrepancias índice–mazo. Los restantes 4,285 registros por idioma no tienen ejemplo completo; no es auditoría lingüística. No hay mazos de disponibilidad parcial actualmente. La heurística de primera tarjeta coincide hoy, pero si aparecen traducciones parciales, distinguir disponibilidad por tarjeta y no omitir filas traducidas; resolver antes de aceptar ese contenido (3.02/3.04).

- Mazos: 7,368,583 bytes; índices: 5,122,971; **total: 12,491,554 bytes (12.49 MB / 11.91 MiB)**. SHA-256 del array ordenado de recursos del informe: `0bc103b570fd6ee5d4ad170e5d41df075c9a7d21118615d8be41cc8bf3eb1edf`. No es aún ID de protocolo.
- Shell: 486,742 bytes, nueve entradas; ninguna educativa precacheada. Dos paquetes de igual tamaño más shell: 25,469,850 bytes (~24.29 MiB) como piso ilustrativo, no cuota real: añadir metadatos, overhead, descriptor, temporales y posible shell nuevo.
- Imágenes: 311 referencias a 310 rutas relativas `data/img/...` inexistentes en dist; cero externas y cero locales presentes. Todas son opcionales; no descargarlas ni incluirlas en progreso/tamaño. `StudyMode` oculta la imagen fallida, pero hace peticiones inútiles; en 3.04 suprimir peticiones para rutas ausentes según inventario y conservar texto, notas y muestras hex (19 no vacías). No editar metadatos ni inventar imágenes. Futuras imágenes locales opcionales requieren política explícita; externas nunca se descargan automáticamente.
- Corrección: `cardCounts.json` estaba versionado con 47 conteos antiguos; se retira solo del índice Git, se ignora y se genera ordenado en predev/prebuild, igual que los índices. No se altera ningún mazo ni catálogo. Lint, build, verificador PWA e identidad local aprobados (Node 24 local; CI fija Node 22). Auditoría de producción local sin vulnerabilidades.

## Contrato para 3.02–3.07

**Descriptor y acoplamiento.** En 3.02 generar exclusivamente desde build real y catálogo. Esquema 1; recursos ordenados lexicográficamente por ruta relativa al scope (sin barra inicial, query, fragmentos, traversal, escapes ambiguos ni URL externas), tipo deck/index, moduleId o language, bytes enteros y SHA-256. Validar unicidad, resolución al mismo origen y scope, conjuntos exactos y bytes reales. Incluir catálogo disponible y metadata mínima para compatibilidad/recursos opcionales; canonicalizar UTF-8 y derivar contentId incluyendo versión de esquema y lista canónica (documentar representación exacta y reproducibilidad). Identidad del shell y del contenido separadas: cambios solo de UI no invalidan paquete de igual contenido.

- Integración propuesta: dentro de la transformación de manifiesto Workbox, después de Vite emitir el JS/CSS e índices reales, generar descriptor con contentId y shellId derivado de las entradas shell originales (ordenadas, rutas/digests), más URL del bundle principal. Escribir descriptor inmutable bajo `content/manifest-<SHA256-del-descriptor>.json`, agregarlo a precache con revisión/integridad calculadas sin incluirlo en shellId. No introducir descriptor mutable ni depender del hash de sw.js o de un JS que a su vez importe el descriptor; los 117 payloads quedan fuera del precache. Revisar presupuesto shell <1 MiB e inventario en verificadores 3.02, incluyendo descriptor y SHA. No buscar rutas por nombre de idioma; contrastar URLs de Vite y bytes emitidos.
- El SW activo comunica descriptor anclado en su precache y relación con bundle real; página debe comprobar compatibilidad con su bundle antes de habilitar descarga. Sin controlador compatible, modo online F2 sin etiqueta listo ni descarga. Rechazar descriptor inválido o faltante; no confiar en endpoint mutable ni actualizar por recarga forzada.

**Almacenamiento.** Cache Storage guarda respuestas verificadas (status 200, mismo origen, URL exacta sin redirección, tamaño de cuerpo decodificado y SHA-256; rechazar HTML/error/opaco). IndexedDB exclusiva de Fluentia, p. ej. `fluentia-app-content-v1`, registra generación, contentId, estado y puntero publicado por versión compatible. Caché con nombre exacto `fluentia-app-content-v1:<contentId>:<generation>`. Staging aislado incluso al reparar misma versión. Descargar con fetch no-store, concurrencia inicial 3, abortos; verificar todas las entradas antes de una sola transacción de publicación. No modificar caché publicada in situ. No duplicar bytes por idioma; mazos multilingües compartidos. Nunca mostrar listo por conteo de caché o navigator.onLine.

**Coordinación y recuperación.** Centralizar operaciones en SW compatible, serializar descarga/reparación/borrado entre clientes mediante Web Locks con nombre específico de Fluentia, más puntero transaccional y comprobación de generación en IDB; validar disponibilidad en navegador y fallar de forma recuperable si no existe coordinación segura (no usar lock de localStorage ni caducidad ciega). Interrupción libera lock, deja staging sin publicar; reconciliar huérfanos al adquirirlo. Mantener caché anterior hasta commit y mientras cliente/sesión compatible pueda usarla; limpieza conservadora si hay duda, limitar al namespace propio y nombres exactos registrados, nunca barrer otros proyectos. Si desaparece una entrada o IDB, degradar estado y reparar; comprobar digest al servir o antes de confiar y al revalidar. Evaluar límites de SW suspendido y cancelación en 3.03/3.07.

**Lectura.** App usa /fluentia-app/data/<file> sin hash, CardSearch usa URLs hash de Vite y Map de promesas por idioma. Interceptar solo GET exactos del inventario; paquete comprometido compatible es fuente prioritaria aun online. Si falta, con red verificar bytes contra descriptor activo antes de entregarlos; discrepancia (p. ej. mazo nuevo con índice antiguo) implica mensaje de versión/reintento, no fallback HTML ni otra versión silenciosa. Sin SW compatible conservar modo online F2 sin garantía; no certificar lectura offline. Vincular memoria de índices al contentId; mantener sesión de estudio y temporizador al actualizar, sin recargas forzadas. Probar actualización fallida y dos clientes en 3.07.

**Cuota y UX.** Estimación de espacio orientativa antes de descargar; contabilizar bytes nuevos completos conservando anterior, descriptor/overhead, manejar QuotaExceededError y abortar sin publicar. Persistencia solo por gesto y no garantizada. Estado separado de shell y audio, invalidar al iniciar/foco/visibilidad/cambio controlador y tras operaciones; cancelar, reintentar, reparar, actualizar y eliminar con confirmación. La Fase 3 no cambia pedagogía de práctica ni TTS (F4–F6), no certifica Android físico (2.10/3.09).

## Siguiente etapa

3.02: convertir contrato en manifestación de build y verificadores positivos/negativos; conservar CI F2 y pruebas de presupuesto. Confirmar CI del HEAD antes de continuar. No motor, merge ni despliegue.
