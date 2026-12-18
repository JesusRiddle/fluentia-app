# Fase 2 — Plan técnico PWA

Estado: 2.01–2.09 cerradas en su alcance automatizado; 2.10 con protocolo listo, PR #56 borrador y prueba física diferida por decisión del usuario. F3 autorizada sin cerrar 2.10; ver [plan F3](phase-03-content-plan.md). 3.01 aprobada con regresiones F2 verdes; ver [seguimiento](README.md).

## Objetivo y límites
Instalación en Chrome Android, shell offline, actualizaciones controladas, conectividad y errores claros. Conservar React/Vite, GitHub Pages, UI, 112 mazos, catálogo, claves de preferencias y lógica de aprendizaje. F3 descarga completa de contenido e índices; F4 voz offline; F5 manos libres; F6 pedagogía; F7 auditoría integral. No afirmar que todo funciona offline en F2.

## Arquitectura
Implementado: vite-plugin-pwa 2.0.0 + Workbox 7.4.1 con injectManifest, manifest:false e injectRegister:false; Vite 8.4.4, Node 22 y lockfile verificados. Workbox core/precaching/routing declarados directamente. No --force ni --legacy-peer-deps; revisar licencias y vulnerabilidades al cambiar dependencias.
- Manifiesto estático (fuente única): name/short_name Fluentia, id/start_url/scope /fluentia-app/, display standalone, orientation any, lang es, colores de identidad actual.
- PNG 192, 512, maskable 512 con zona segura; Apple touch icon, favicon SVG propio de Fluentia. No rediseñar marca.
- SW emitido dentro de /fluentia-app/ y registro con BASE_URL; no scope raíz. No capturar otros proyectos ni solicitudes externas.
- Shell precache revisionado en F2: HTML, JS, CSS, manifiesto web e iconos esenciales; navegación offline solo dentro del scope. Excluir rutas de mazos y los cinco índices generados incluso si aparecen bajo assets/; comprobar inventario real de dist. No convertir respuestas JSON fallidas en HTML ni cachear errores.
- F2: mazos e índices por red, sin promesa de disponibilidad; en memoria pueden seguir utilizándose si ya están cargados. F3 tendrá descriptor inmutable verificado en shell (no es el manifiesto web) y caché de payloads separada y versionada. No cachear imágenes externas automáticamente.
- Cache Storage con prefijos específicos de Fluentia; Workbox cleanup solo de cachés propias comprobadas. Nunca borrar localStorage ni caches de Atlas, Java Mastery o Shadowing. No garantizar permanencia ante expulsión del navegador.
- Mantener UI usable sin SW o cuando registro/instalación falle; detectar API, contexto seguro y errores.

## Ciclo de vida
Política implementada y validada en 2.07: activación natural al cerrar todos los clientes, sin skipWaiting ni recarga programática. Aviso de instalación/espera/fallo, posponer y reintentar. Instrucciones para terminar sesión y temporizador antes de cerrar todas las instancias. No se fuerza coordinación ni se expone temporizador al SW. Dos builds reales comprueban fallo de instalación, hashes nuevos, clientes activos y conservación de preferencias/repasos/caché ajena. Pendientes: clientes suspendidos, coherencia con datos F3 y pruebas físicas.

## UX
- Instalación discreta: capturar beforeinstallprompt cuando exista, pedir instalación por gesto, manejar appinstalled/rechazo y standalone; si no disponible, instrucciones contextualizadas para navegador compatible. No confundir ausencia del evento con app instalada.
- Indicadores separados: conectividad reportada (navigator.onLine orientativo), shell listo y actualización disponible. Confirmar shell mediante SW/inventario, no por estar online. Nunca mostrar contenido completo descargado en F2.
- App.jsx: error visible al abrir mazo, reintento, conservar navegación, distinguir cancelación/AbortError, error HTTP y falta de red. No sobrescribir solicitud más reciente con una anterior. CardSearch ya tiene error/reintento: reutilizar y adaptar, sin duplicar. Proteger lectura de preferencias corruptas, storage bloqueado y speechSynthesis ausente para que el shell arranque.
- Mantener tema, accesibilidad, responsive, foco y anuncios de estado; evitar saturar header. No introducir pantallas nuevas innecesarias.

## Archivos y pruebas
vite.config.js, package.json/lock, index.html, eslint.config.js, public/manifest.webmanifest e iconos, src/sw.js, src/pwa/{install,register}.js, componentes InstallControl/PwaStatus/UpdateNotice, App/Home/CardSearch, guardas browserSafety/loadError, CSS existente. Verificadores scripts/verify-pwa-* (identidad Python, build Node y suites Chromium). CI permanente en ci.yml, nueve suites Chromium, CI final 50249198486 aprobada. No modificar JSON editorial ni despliegue sin autorización.

## Transición a F3: regresiones que deben conservarse

La Fase 2 es la baseline de comportamiento, no una prohibición de cualquier JSON en precache. En 3.02 el descriptor de contenido (metadatos exclusivamente) se convierte en la única nueva excepción permitida. No modificar estas pruebas por adelantado: adaptar en la etapa que cambia el comportamiento y justificar cada aserción sustituida.

| Regresión de F2 | Adaptación obligatoria en F3 |
|---|---|
| `verify-pwa-build`, `verify-pwa-shell`, `audit-content-build` | 3.02: identificar exactamente el descriptor por URL y digest anclados; permitirlo sin permitir JSON arbitrario. Verificar conjunto exacto de precache, scope, SHA-256, tamaño total <1 MiB y ausencia de todos los payloads (117 en baseline 3.01). No usar coincidencias globales de texto SW como sustituto de inventario real. |
| `verify-pwa-connectivity`, `verify-pwa-persistence`, `verify-pwa-edge` | Conservar contexto limpio sin descarga y errores de mazo/índice no disponible aun si navigator.onLine es true. Añadir contexto descargado y reinicio persistente offline en 3.04; probar mazos jamás abiertos y respuestas desde página controlada (no solo API HTTP de Playwright). |
| `verify-pwa-learning`, `verify-pwa-final-regression`, `verify-pwa-install` | Conservar flujos online, caso sin SW, fixture de idioma ausente, foco, tema, temporizador y eventos sintéticos; agregar práctica textual y búsqueda de cinco idiomas offline sin TTS en 3.04. Los fixtures de red con SW bloqueado no sustituyen pruebas de integridad con SW activo. |
| `verify-pwa-connectivity`, `verify-pwa-quota`, `verify-pwa-update` | Antes de crear cachés de contenido, identificar precache exacto por nombre e inventario, no elegir el primer prefijo `fluentia-app-` ni borrar todas esas cachés. En 3.06 probar corrupción/expulsión de shell y contenido independientemente, con centinelas de otro proyecto, preferencias y repasos intactos. |
| `verify-pwa-update` | 3.02: conservar dos builds reales con cambio solo de shell (contentId igual, descriptor/shellId distintos); 3.07 añadir segundo caso con bytes de mazo/índice distintos, verificación de sesión, espera natural, dos clientes, fallo de instalación/descarga y limpieza conservadora. No mezclar dos generaciones. |

Las suites siguen siendo nueve en baseline F2; añadir pruebas según cada etapa F3 sin rebajar cobertura ni cambiar despliegue. El detalle normativo de descriptor, almacenamiento y compatibilidad vive en [contrato F3](phase-03-content-contract.md). Riesgo de carrera por respuestas tardías de comprobación/reparación del shell: en 3.05 revisar respuestas asociadas al controlador/generación y no dejar que un resultado antiguo marque listo un controlador nuevo; no se da por reproducido todavía.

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

## Matriz de aceptación (31 criterios; 28 aprobados en CI, 3 manuales pendientes)
Automatizar lo reproducible con Playwright como devDependency; separar comprobaciones manuales. Usar producción compilada, origen limpio y subruta /fluentia-app/; simulación offline más reapertura real. No declarar instalación física por emulación.

### Instalación (5)
- [x] Manifiesto válido y accesible en build (CI 2.02).
- [x] Iconos correctos y zona segura maskable verificada (CI 2.02; apariencia física pendiente).
- [ ] Instalación desde Chrome Android (manual).
- [ ] Apertura standalone (manual).
- [x] Detección de aplicación instalada mediante eventos simulados (CI 2.05); Android físico pendiente.

### Offline (6)
- [x] Primera visita online y shell controlado con inventario de caché (CI 2.04 y 2.06).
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
- [x] Cinco idiomas en saludos e idioma ausente simulado, recuperación al cambiar idioma (CI 50247788927 y 50249198486).
- [x] Flashcards: navegación, teclado, marcas y TTS simulado (CI 50247788927).
- [x] Práctica: pista, respuesta y avance (CI 50247788927).
- [x] Buscador global: reintento, apertura exacta y retorno a consulta (CI 50249198486).
- [ ] Pronunciación física online (API simulada aprobada; verificar en 2.10).
- [x] Tema claro/oscuro y persistencia (CI 50247788927).
- [x] Temporizador: controles, plazo, vencimiento/fin de alarma y vibración simulada (CI 50247788927 y 50249198486); física pendiente.
- [x] Móvil/escritorio: inicio sin overflow a 320/390/1280 px (CI 50247788927); revisión física pendiente.

### Seguridad y almacenamiento (5)
- [x] Aislamiento inicial de otros proyectos del mismo origen (scope e inventario, caché ajena conservada, CI 2.04 y 2.07).
- [x] Limpieza de JS obsoleto y conservación de caché ajena (CI 50248191670).
- [x] Límite de cuota impuesto en Chromium mediante CDP, fallo real de escritura y recuperación (CI 50248191670).
- [x] Recuperación de caché eliminada/corrupta y recarga offline (CI 50247267086).
- [x] Recursos no disponibles: HTTP 503, offline, instalación fallida y reparación incompatible (CI 2.06–2.09).

## Calidad y cierre
npm ci, lint, build y pruebas deben pasar; CI ampliada. Verificar artefacto real: scope, referencias, tamaños, hashes y exclusiones. Código compacto, sin redundancias, sin errores normales de consola, accesible, sin nuevas vulnerabilidades altas/críticas sin resolver. Validación física en Android (modo avión, cierre y reapertura) mediante entorno HTTPS de pruebas aislado o instalación local segura, sin publicar main ni permitir un SW experimental con el mismo scope de producción. Es obligatoria para cierre definitivo; si no se dispone de dispositivo, marcar pendiente y no dar fase por cerrada. La reproducción con pantalla bloqueada se investiga después; no prometerla. PR #56 acumulativo en borrador, sin merge automático. F3 autorizada como siguiente bloque separado de trabajo; conservar baseline F2 para la validación física.

## 2.10 — Protocolo de cierre físico

Guía ejecutable y registro: [validación física Android](phase-02-android-validation.md). [PR #56](https://github.com/JesusRiddle/fluentia-app/pull/56) en borrador; método local USB preferente, sin publicación.

- Preparar baseline F2 fijada en el protocolo o HEAD acumulativo aprobado con casos equivalentes, en localhost aislado o en origen HTTPS de pruebas autorizado. No publicar en producción ni reutilizar SW de main. Registrar commit y navegador/dispositivo. Acordar método de acceso antes de desplegar un entorno de pruebas.
- Instalar en Chrome Android; comprobar icono y standalone. Esperar shell verificado. Activar modo avión y desactivar Wi-Fi; recargar, cerrar completamente y reabrir. Navegar catálogo; abrir un mazo/índice no descargado y comprobar error claro. Reconectar y reintentar.
- Comprobar pronunciación online real y alarma/vibración físicas; foco, legibilidad, controles, accesibilidad básica y comportamiento al suspender/reanudar. No afirmar reproducción bloqueada (F5). Comprobar recuperación ante fallo/timeout de instalación si puede reproducirse, sin borrar datos ajenos.
- Registrar resultados y limitaciones por criterio; completar tres casillas manuales solo con evidencia física. No considerar el resto de casos físicos cubiertos por las casillas CI. Si algo falla, corregir y repetir. Si no hay dispositivo o entorno aislado, dejar fase 2 abierta.
- Preparar PR hacia main sin merge; verificar CI, diff y ausencia de cambios de contenido/despliegue. Por decisión del usuario del 18/12/2026, F3 puede avanzar con 2.10 pendiente; no cerrar F2, integrar ni publicar sin evidencia física y autorización.

## Riesgos residuales
- Cuatro moderadas de build, reevaluadas en CI 50249198486; sin altas/críticas ni producción. Mantener actualización compatible y revisar metadatos de licencias, no aplicar --force. No se ha realizado auditoría legal de licencias ni WCAG completa.
- Casos adicionales de carrera (paginación, cambios de idioma, clientes suspendidos), timeout de instalación, almacenamiento real y suspensión Android. Pruebas de dos builds y cuota CDP no equivalen a todas las condiciones del teléfono.
- Evidencias y prompt: [seguimiento](README.md). F3 ya inventarió contenido en 3.01 y debe versionarlo desde 3.02; F4 voz local, F5 manos libres y bloqueo, F6 pedagogía, F7 auditoría integral.
