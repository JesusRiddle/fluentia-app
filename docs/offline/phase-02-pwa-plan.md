# Fase 2 — Plan técnico PWA

Estado: 2.01–2.07 completadas; 2.08 candidato aprobado, aplicación exacta y consolidación CI pendientes. Leer [auditoría](phase-01-audit.md) y [seguimiento](README.md).

## Objetivo y límites
Instalación en Chrome Android, shell offline, actualizaciones controladas, conectividad y errores claros. Conservar React/Vite, GitHub Pages, UI, 112 mazos, catálogo, claves de preferencias y lógica de aprendizaje. F3 descarga completa de contenido e índices; F4 voz offline; F5 manos libres; F6 pedagogía; F7 auditoría integral. No afirmar que todo funciona offline en F2.

## Arquitectura
Implementado: vite-plugin-pwa 2.0.0 + Workbox 7.4.1 con injectManifest, manifest:false e injectRegister:false; Vite 8.4.4, Node 22 y lockfile verificados. Workbox core/precaching/routing declarados directamente. No --force ni --legacy-peer-deps; revisar licencias y vulnerabilidades al cambiar dependencias.
- Manifiesto estático (fuente única): name/short_name Fluentia, id/start_url/scope /fluentia-app/, display standalone, orientation any, lang es, colores de identidad actual.
- PNG 192, 512, maskable 512 con zona segura; Apple touch icon, favicon SVG propio de Fluentia. No rediseñar marca.
- SW emitido dentro de /fluentia-app/ y registro con BASE_URL; no scope raíz. No capturar otros proyectos ni solicitudes externas.
- Shell precache revisionado: HTML, JS, CSS, manifest/iconos esenciales; navegación offline solo dentro del scope. Excluir rutas de mazos y los cinco índices generados incluso si aparecen bajo assets/; comprobar inventario real de dist. No convertir respuestas JSON fallidas en HTML ni cachear errores.
- F2: mazos e índices por red, sin promesa de disponibilidad; en memoria pueden seguir utilizándose si ya están cargados. F3 tendrá caché separada versionada, inventario y verificación. No cachear imágenes externas automáticamente.
- Cache Storage con prefijos específicos de Fluentia; Workbox cleanup solo de cachés propias comprobadas. Nunca borrar localStorage ni caches de Atlas, Java Mastery o Shadowing. No garantizar permanencia ante expulsión del navegador.
- Mantener UI usable sin SW o cuando registro/instalación falle; detectar API, contexto seguro y errores.

## Ciclo de vida
Usar registro tipo prompt, sin activación ni recarga automática en actualizaciones. Instalar recursos nuevos antes de ofrecer activar; si descarga falla conservar SW activo. Avisar versión disponible, Ahora/Más tarde. Evitar activar con sesión o temporizador en curso; coordinar pestañas/clientes, evitar bucles de recarga y listeners duplicados en StrictMode. Verificar controllerchange y recargar una sola vez cuando sea seguro; si otro cliente sigue ocupado, diferir activación o avisar claramente. No mezclar assets de builds incompatibles; probar despliegue que retira hashes antiguos. Fase 3 deberá coordinar también versión del contenido. No limpiar caché previa antes de instalación exitosa. El nombre de caché por sí solo no garantiza coherencia: diseñar protocolo de clientes ocupados (incluido temporizador/alarma, sesión y cargas pendientes), contemplar pestañas suspendidas o antiguas, y preferir activación natural cuando todos los clientes cierren si no hay coordinación confiable. No usar skipWaiting incondicional. Definir recuperación ante cache corrupta o expulsada.

## UX
- Instalación discreta: capturar beforeinstallprompt cuando exista, pedir instalación por gesto, manejar appinstalled/rechazo y standalone; si no disponible, instrucciones contextualizadas para navegador compatible. No confundir ausencia del evento con app instalada.
- Indicadores separados: conectividad reportada (navigator.onLine orientativo), shell listo y actualización disponible. Confirmar shell mediante SW/inventario, no por estar online. Nunca mostrar contenido completo descargado en F2.
- App.jsx: error visible al abrir mazo, reintento, conservar navegación, distinguir cancelación/AbortError, error HTTP y falta de red. No sobrescribir solicitud más reciente con una anterior. CardSearch ya tiene error/reintento: reutilizar y adaptar, sin duplicar. Proteger lectura de preferencias corruptas, storage bloqueado y speechSynthesis ausente para que el shell arranque.
- Mantener tema, accesibilidad, responsive, foco y anuncios de estado; evitar saturar header. No introducir pantallas nuevas innecesarias.

## Archivos previstos
vite.config.js, package.json y lockfile, index.html, eslint.config.js (override de globals SW); public/icons/; src/sw.js, src/hooks/usePwa.js, src/components/PwaStatus.jsx, src/App.jsx, CSS existente; pruebas en tests/; README y CI. Nombres orientativos: simplificar si conviene. No modificar JSON ni catálogo editorial salvo autorización separada. No cambiar despliegue por defecto.

## Etapas secuenciales
| ID | Entregable | Criterio de salida |
|---|---|---|
| 2.01 | Preparación, rama existente y compatibilidad | versiones verificadas, baseline lint/build, auditoría comparativa sin altas/críticas no resueltas y plan ajustado |
| 2.02 | Identidad PWA | manifiesto e iconos válidos, scope correcto |
| 2.03 | Integración Vite/Workbox | build reproducible, artefactos correctos |
| 2.04 | SW shell | arranque offline, inventario sin contenido F3 |
| 2.05 | Instalación | controles accesibles y fallback |
| 2.06 | Conectividad | estados y recuperación de errores |
| 2.07 | Actualizaciones | instalación fallida/pospuesta, sesiones y múltiples clientes |
| 2.08 | Automatización | Playwright sobre build servido en subruta realista, CI |
| 2.09 | Auditoría | seguridad, rendimiento, accesibilidad, regresiones, código compacto |
| 2.10 | Cierre | docs, PR sin merge y validación Android real |

## Matriz de aceptación (actualizada durante 2.06)
Automatizar lo reproducible con Playwright como devDependency; separar comprobaciones manuales. Usar producción compilada, origen limpio y subruta /fluentia-app/; simulación offline más reapertura real. No declarar instalación física por emulación.

### Instalación (5)
- [x] Manifiesto válido y accesible en build (CI 2.02).
- [x] Iconos correctos y zona segura maskable verificada (CI 2.02; apariencia física pendiente).
- [ ] Instalación desde Chrome Android (manual).
- [ ] Apertura standalone (manual).
- [x] Detección de aplicación instalada mediante eventos simulados (CI 2.05); Android físico pendiente.

### Offline (6)
- [x] Primera visita online y shell controlado con inventario de caché (CI 2.04; indicador UX implementado y alcanzado en prueba inicial 2.06).
- [x] Cierre completo y reapertura offline en Chromium con perfil persistente (CI candidata 2.08; Android físico pendiente).
- [x] Recarga offline (Chromium, CI 2.04).
- [x] Navegación del catálogo offline (CI candidata 2.08).
- [x] Mensaje al abrir mazo/índice no descargado (CI 2.06).
- [x] Recuperación al reconectar mediante reintento de mazo e índice (CI 2.06).

### Actualizaciones (7)
- [x] Detectar segunda compilación (CI 2.07).
- [x] Descarga interrumpida conserva versión funcional (CI 2.07).
- [x] Actualización pospuesta (CI 2.07).
- [x] Sesión de estudio activa (CI 2.07).
- [x] Temporizador activo (CI 2.07).
- [x] Varias pestañas (CI 2.07).
- [x] Preferencias y repasos conservados (CI 2.07).

### Regresiones (8)
- [ ] Cinco idiomas (incluida disponibilidad parcial de alemán).
- [ ] Flashcards.
- [ ] Práctica.
- [ ] Buscador global.
- [ ] Pronunciación actual online.
- [ ] Tema claro/oscuro.
- [ ] Temporizador.
- [ ] Móvil/escritorio.

### Seguridad y almacenamiento (5)
- [x] Aislamiento inicial de otros proyectos del mismo origen (scope e inventario, caché ajena conservada, CI 2.04; actualizar prueba en 2.07).
- [ ] Limpieza exclusiva de cachés propias.
- [ ] Cuota insuficiente / fallo de escritura.
- [ ] Recuperación de caché eliminada.
- [ ] Manejo de recursos no disponibles.

## Calidad y cierre
npm ci, lint, build y pruebas deben pasar; CI ampliada. Verificar artefacto real: scope, referencias, tamaños, hashes y exclusiones. Código compacto, sin redundancias, sin errores normales de consola, accesible, sin nuevas vulnerabilidades altas/críticas sin resolver. Validación física en Android (modo avión, cierre y reapertura) mediante entorno HTTPS de pruebas aislado o instalación local segura, sin publicar main ni permitir un SW experimental con el mismo scope de producción. Es obligatoria para cierre definitivo; si no se dispone de dispositivo, marcar pendiente y no dar fase por cerrada. La reproducción con pantalla bloqueada se investiga después; no prometerla. PR sin merge automático. No implementar F3+ en este PR.

## Ajustes derivados de la reauditoría
- 2.01: distinguir compatibilidad de seguridad. Capturar auditoría baseline y candidato (total y producción) en JSON; remediar altas/críticas sin --force, comprobar versiones y repetir lint/build. No atribuir vulnerabilidades heredadas únicamente por comparar recuentos. Documentar las moderadas restantes, alcance y mitigación.
- 2.03: prueba mínima real de injectManifest, porque CI de 2.01 solo instaló paquetes y compiló app sin plugin activo. Fijar dependencias directas necesarias, no añadir módulos Workbox sin uso.
- 2.04: validar inventario de shell contra dist; los índices suman 5.123 MB y deben quedar excluidos; verificar caché efectiva, rutas con query, respuestas no HTML y fallback limitado a navegación propia. No basar indicador de shell listo solamente en navigator.serviceWorker.ready.
- 2.07: probar versión antigua mientras se publica nueva con hashes anteriores retirados, concurrencia, espera y cierre de pestañas; evitar limpieza global y pérdida de datos. Exponer estado de StudyTimer sin acoplarlo al SW. Si falla coordinación, ofrecer cerrar y reabrir todas las instancias.
- 2.08: pruebas de preferencias corruptas/denegadas, API TTS ausente, solicitudes concurrentes, búsqueda ya abierta sin red, indicador de conectividad falso positivo, primera visita offline (fallo esperado), y shell expulsado (recuperación online). Añadir checks a los 31 originales como subcasos, no duplicar criterios.
- 2.10: planificar pronto un entorno de prueba HTTPS con origen o scope distinto de producción; localhost es útil para automatización pero no sustituye prueba física real.

## Requisitos reforzados para 2.07–2.08
- Preferir actualización natural: informar versión en espera y pedir cierre de todas las instancias; evitar activación forzada si no hay protocolo verificable. No confundir registroType con lógica de actualización implementada.
- Probar dos builds reales, fallo parcial de descarga, documento y controlador de versiones distintas, nuevas pestañas durante coordinación, clientes suspendidos y conservación de preferencias. Considerar estudio, práctica, carga pendiente, temporizador y alarma.
- Verificar recuperación de caché expulsada (no solo indicador), timeout de instalación y red con navigator.onLine verdadero pero HTTP fallido. Conservar respuesta JSON separada de fallback HTML.
- Añadir pruebas deterministas de carreras y navegación (incluyendo paginación/limpieza de búsqueda y cambio de idioma); fijar Playwright en 2.08 y consolidar CI sin perder cobertura.

## Evidencia y próximas acciones
Consultar [seguimiento](README.md) para commits y ejecuciones de 2.01–2.06. La primera CI 2.06 falló por selector de búsqueda ambiguo; corregido, nueva ejecución pendiente. CI 2.04 aprobada: 9 entradas, 466.15 KiB, Chromium real. No confundir reapertura de página con reinicio del navegador. En 2.05 capturar beforeinstallprompt temprano antes de React, conservarlo hasta gesto del usuario, invalidarlo tras consumo, manejar appinstalled y display-mode; no prometer instalación cuando el evento no existe. En 2.08 fijar Playwright y reforzar comprobaciones de navegación real, reinicio persistente y fetch desde página; en 2.10 Android físico aislado.

## Decisión 2.07
Activación natural al cerrar todas las instancias; no ofrecer botón de activación forzada. Aviso de nueva versión, posponer, instrucciones y reintento de comprobación. El navegador coordina clientes existentes; no se recarga la aplicación programáticamente. Prueba de dos builds reales añadida; validar antes de marcar matriz. La recuperación de caché expulsada, clientes suspendidos y regresiones adicionales se completan en 2.08.
