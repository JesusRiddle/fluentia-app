# Fase 3 — Descarga y aprendizaje sin conexión

Estado: 3.01–3.04 aprobadas y 3.05 ejecutada (5/9, 55.6%); siguiente etapa 3.06 tras CI verde del HEAD. El usuario autorizó avanzar sin ejecutar todavía 2.10 (Android físico). El cierre definitivo de F2 y la integración/publicación siguen bloqueados por esa evidencia. Ver [seguimiento](README.md).

## Objetivo y alcance

Descargar explícitamente en una sola operación todo el contenido educativo disponible en los cinco idiomas (en/fr/it/pt/de), incluidos los cinco índices de búsqueda, y usarlo sin red tras cerrar y reabrir la PWA. El catálogo y la aplicación base pertenecen al shell. Las 41 entradas pendientes no son descargables; el conteo se recalcula en cada build. No descargar voces, generar audio, cambiar pedagogía ni editar mazos. No prometer imágenes externas offline, persistencia indefinida o funcionamiento con pantalla bloqueada.

Base verificada: ab7ba634dcaa60fb1dc16b687527ed35d4f1c821, [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50249902592) y [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50249892851) aprobadas. 3.01 aprobada en 8a4c608 con [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50326048199) y [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50326058713): 117 payloads, 12,491,554 bytes y 8,335 tarjetas, ver [contrato](phase-03-content-contract.md). Mantener presupuesto <1 MiB y nueve regresiones Chromium de F2 conforme a la [transición](phase-02-pwa-plan.md#transición-a-f3-regresiones-que-deben-conservarse).

## Diseño acordado en 3.01

- Fuente de verdad: módulos disponibles de src/data/modules.js, archivos de public/data, índices generados por scripts/generate-card-search.mjs y rutas efectivas de dist. Los índices llevan hash de Vite y los mazos no; no inferir nombres a partir de idioma ni descargar archivos huérfanos. Inventariar image_url y demás recursos; distinguir locales requeridos, opcionales y externos. No eliminar metadatos ni hacer solicitudes externas de descarga automática; si falta imagen opcional, la tarjeta textual sigue usable.
- Manifiesto de contenido generado en build, determinista, con versión de esquema, identificador derivado de rutas/digests, rutas relativas al scope, tamaños UTF-8 reales, SHA-256 e inventario de tipos/idiomas. Vincular a la versión del shell mediante descriptor inmutable verificable (ver contrato 3.01, descriptor precacheado con integridad); no confiar en un manifiesto mutable de la red. Validar esquema, rutas únicas de mismo origen dentro del scope, catálogo/índices/IDs y respuestas reales de dist; comprobar reproducibilidad y exclusión de los payloads educativos del precache.
- Cobertura: contar tarjetas y traducciones por idioma, distinguir módulos no disponibles de traducción parcial. Hoy App y generador de índice usan primera tarjeta como indicador; auditar todas las tarjetas y documentar discrepancias sin completar traducciones automáticamente. Detectar referencias de índices a mazo/tarjeta inexistentes y diferencias de ejemplos; no cambiar identidad de module/level/card.id ni claves de repaso.
- Cache Storage para payloads, IndexedDB para metadatos de versión publicada, estado y coordinación. Separar shell-v1 de cachés de contenido propias; validar status, tamaño e integridad antes de guardar. Bajar con concurrencia acotada, progreso por bytes/elementos, cancelación y reintento. Nunca usar HTTP cache, respuesta opaca, HTML de fallback ni error como prueba de disponibilidad.
- Publicación lógica atómica: preparar versión aislada y verificar todos los recursos antes de cambiar el puntero mediante una transacción; Cache Storage no tiene transacciones multi-recurso. Nunca anunciar lista una descarga parcial; fallo/cancelación/cuota/interrupción preservan versión completa anterior. Reconciliar huérfanos, metadatos corruptos y expulsión tras reinicio. Evitar carreras entre pestañas, descarga, borrado y actualización; fijar versión por cliente/operación. Eliminar solo cachés propias exactas y solo cuando ninguna sesión compatible las necesite; limpieza recuperable, sin tocar preferencias ni shell.
- Coherencia: servir desde el paquete comprometido compatible para mazos e índices aun online. No mezclar mazos sin hash de un despliegue nuevo con índices de uno anterior. Sin paquete compatible, con SW activo compatible verificar bytes de red contra descriptor; sin controlador compatible conservar acceso online como F2 (sin etiqueta de descarga ni garantía de versión); detectar incompatibilidad verificable y recuperar con actualización/reintento, no usar otra versión offline silenciosamente. Revisar rutas actuales de App.jsx y CardSearch.jsx y test de dos builds. Activación natural de SW, sin skipWaiting ni recarga forzada, no interrumpir estudio ni temporizador.
- Cuota: navigator.storage.estimate() orienta, no garantiza; calcular tamaño de descarga y espacio adicional temporal conservando versión previa, manejar QuotaExceededError y recuperar. Solicitar persistencia solo por acción explícita si procede; no garantizarla ni borrar datos de otros proyectos del origen.
- UX: control discreto de descargar todo, progreso, cancelar, reintentar/reparar, actualizar y eliminar contenido con confirmación. Diferenciar shell, conectividad, contenido verificado y voces; tamaño estimado/real cuando se conozca. Estado listo solo tras comprobar inventario; revalidar en arranque/foco/visibilidad/controlador y tras operaciones sin bloquear UI. Si falla recurso, degradar con mensaje y recuperación; sin falso listo. Accesibilidad, tema, responsive y estados anunciados sin saturar lector de pantalla.

## Etapas y aceptación

Resultado y decisiones de 3.01: [inventario y contrato](phase-03-content-contract.md). El avance se mide por etapas, no por criterios ni esfuerzo.

| Etapa | Entregable | Criterio de salida |
|---|---|---|
| 3.01 (aprobada) | Inventario y contrato | Recontar build real, tamaños/digests, cobertura idiomas, imágenes, rutas e IDs; documentar hallazgos y diseño de versionado/almacenamiento; baseline CI aprobada y sin cambio de contenido |
| 3.02 (aprobada) | Manifiesto y verificadores | Descriptor determinista anclado al shell, catálogo/índices/mazos exactos, integridad comprobada, esquema/rutas/digests inválidos rechazados, descriptor como único JSON adicional en precache; regresiones F2 verdes |
| 3.03 (aprobada) | Motor de descarga | Caché staging, progreso, cancelación/reintento, publicación atómica, recuperación tras interrupción y errores; ningún parcial figura listo |
| 3.04 (aprobada) | Lectura y aprendizaje offline | Catálogo, flashcards, repaso, práctica textual y buscador de cinco idiomas desde paquete compatible; apertura exacta y retorno; ausencia de audio no bloquea |
| 3.05 (ejecutada) | Control y UX | Descarga explícita, estado, tamaño, cancelar/reintentar, actualizar, reparar y eliminar con confirmación accesible; shell/voces separados |
| 3.06 | Cuota e integridad | Estimación, cuota CDP, corrupción/expulsión, persistencia no garantizada, recuperación, borrado selectivo; intactos otros proyectos y progreso |
| 3.07 | Versionado y concurrencia | Dos builds reales, actualización fallida/pospuesta, dos clientes y sesiones activas, no mezcla, cachés obsoletas seguras, cierre/reapertura |
| 3.08 | Automatización y auditoría | CI permanente con nuevas pruebas y regresiones F2, rendimiento/memoria, seguridad y accesibilidad; evidencia por criterio |
| 3.09 | Cierre automatizado y protocolo físico | Matriz de salida y guía Android acumulativa, PR borrador y CI del HEAD; validación física explícitamente pendiente si no ejecutada |

## Matriz de aceptación

- [x] Inventario de todos los mazos disponibles y cinco índices, versión/digests de auditoría reproducibles, tamaño y recursos locales/externos clasificados (3.01; manifiesto operativo en 3.02).
- [x] Cobertura por tarjeta/idioma y correspondencia índice–mazo–ID reportadas; sin alteración editorial (3.01).
- [x] Descriptor operativo validado y anclado al shell; payloads excluidos del precache, reproducibilidad y casos negativos y CI/Chromium aprobados (3.02).
- [ ] Primera visita sin descarga conserva shell F2; descarga completa por gesto, progreso y tamaño coherentes; no descargar voces (control real 3.05; confirmar CI del HEAD).
- [x] Interrupción de red, HTTP 503, bytes corruptos, cancelación y cierre a mitad de descarga no publican parcial; reintento funciona (suite de motor 3.03 aprobada en CI).
- [x] Descarga completa verificada; modo offline, recarga y reinicio Chromium persistente; mazos nunca abiertos funcionan (suite ampliada 3.04 aprobada en CI).
- [x] Flashcards, marcas/repasos, práctica textual y búsqueda global en los cinco idiomas con contenido disponible; tarjeta exacta y retorno; idioma ausente y voz no disponible claros (regresión ampliada 3.04 aprobada en CI).
- [ ] Actualización de dos builds mantiene versión anterior funcional ante fallo; no mezcla de rutas sin hash y hash; sesiones, temporizador y dos clientes intactos.
- [ ] Cuota insuficiente mediante CDP, metadatos/caché corruptos o eliminados, reparación y borrado explícito; datos ajenos, shell y preferencias intactos.
- [ ] UX móvil/escritorio accesible, teclado/foco, tema, mensajes y cancelación; sin errores normales de consola.
- [ ] CI reproducible sin modificar lockfile, auditoría de dependencias y presupuesto shell; medir tamaño del paquete y pico temporal.
- [ ] Android físico: instalar/reabrir, descargar, modo avión con Wi-Fi y USB desconectados, abrir mazos no visitados y buscar, recuperar al reconectar, espacio y expulsión reales según sea posible. Evidencia por SHA/navegador/dispositivo; no sustituir 2.10 ni pruebas F4/F5.

## Ejecución y continuidad

Una etapa a la vez: inspeccionar HEAD/CI, implementar solo el alcance acordado, revisar diff y pruebas, corregir regresiones, registrar commit/CI y pendientes en [seguimiento](README.md). Mantener PR #56 acumulativo en borrador (sin merge/despliegue), sin cambios de contenido educativo ni deploy.yml. El protocolo [Android F2](phase-02-android-validation.md) conserva baseline propio; ampliarlo en 3.09 para distinguir mazo descargado y no descargado. Práctica textual (3.04) debe permitir responder sin audio sin rediseñar pedagogía; no certificar voz sin internet (F4), bloqueo (F5) ni progreso pedagógico F6. Cierre físico y publicación requieren evidencia y autorización.
