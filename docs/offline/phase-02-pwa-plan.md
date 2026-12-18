# Fase 2 — Plan técnico PWA

Estado: planificada, implementación no iniciada. Leer [auditoría](phase-01-audit.md) y [seguimiento](README.md).

## Objetivo y límites
Instalación en Chrome Android, shell offline, actualizaciones controladas, conectividad y errores claros. Conservar React/Vite, GitHub Pages, UI, 112 mazos, catálogo, claves de preferencias y lógica de aprendizaje. F3 descarga completa de contenido e índices; F4 voz offline; F5 manos libres; F6 pedagogía; F7 auditoría integral. No afirmar que todo funciona offline en F2.

## Arquitectura
Preferir vite-plugin-pwa + Workbox injectManifest (control futuro de descargas; evitar lista manual de hashes). Antes de instalar, verificar peerDependencies reales con Vite 8, Node 22 y lockfile; usar versiones compatibles y explícitas, sin --force ni --legacy-peer-deps. Si no hay combinación mantenida, evaluar SW manual con inventario generado en build y documentar decisión; no degradar Vite sin autorización. Workbox importado directamente debe declararse como dependencia explícita adecuada. Revisar licencias y vulnerabilidades.
- Manifiesto generado: name/short_name Fluentia, id/start_url/scope /fluentia-app/, display standalone, orientation any, lang es, colores de identidad actual.
- PNG 192, 512, maskable 512 con zona segura; Apple touch icon, favicon SVG existente. No rediseñar marca.
- SW emitido dentro de /fluentia-app/ y registro con BASE_URL; no scope raíz. No capturar otros proyectos ni solicitudes externas.
- Shell precache revisionado: HTML, JS, CSS, manifest/iconos esenciales; navegación offline solo dentro del scope. Excluir rutas de mazos y los cinco índices generados incluso si aparecen bajo assets/; comprobar inventario real de dist. No convertir respuestas JSON fallidas en HTML ni cachear errores.
- F2: mazos e índices por red, sin promesa de disponibilidad; en memoria pueden seguir utilizándose si ya están cargados. F3 tendrá caché separada versionada, inventario y verificación. No cachear imágenes externas automáticamente.
- Cache Storage con prefijos específicos de Fluentia; Workbox cleanup solo de cachés propias comprobadas. Nunca borrar localStorage ni caches de Atlas, Java Mastery o Shadowing. No garantizar permanencia ante expulsión del navegador.
- Mantener UI usable sin SW o cuando registro/instalación falle; detectar API, contexto seguro y errores.

## Ciclo de vida
Usar registro tipo prompt, sin activación ni recarga automática en actualizaciones. Instalar recursos nuevos antes de ofrecer activar; si descarga falla conservar SW activo. Avisar versión disponible, Ahora/Más tarde. Evitar activar con sesión o temporizador en curso; coordinar pestañas/clientes, evitar bucles de recarga y listeners duplicados en StrictMode. Verificar controllerchange y recargar una sola vez cuando sea seguro; si otro cliente sigue ocupado, diferir activación o avisar claramente. No mezclar assets de builds incompatibles; probar despliegue que retira hashes antiguos. Fase 3 deberá coordinar también versión del contenido. No limpiar caché previa antes de instalación exitosa. Definir recuperación ante cache corrupta o expulsada.

## UX
- Instalación discreta: capturar beforeinstallprompt cuando exista, pedir instalación por gesto, manejar appinstalled/rechazo y standalone; si no disponible, instrucciones contextualizadas para navegador compatible. No confundir ausencia del evento con app instalada.
- Indicadores separados: conectividad reportada (navigator.onLine orientativo), shell listo y actualización disponible. Confirmar shell mediante SW/inventario, no por estar online. Nunca mostrar contenido completo descargado en F2.
- App.jsx: error visible al abrir mazo o índice no disponible, reintento, conservar navegación, distinguir cancelación/AbortError, error HTTP y falta de red. No sobrescribir solicitud más reciente con una anterior.
- Mantener tema, accesibilidad, responsive, foco y anuncios de estado; evitar saturar header. No introducir pantallas nuevas innecesarias.

## Archivos previstos
vite.config.js, package.json y lockfile, index.html, eslint.config.js (override de globals SW); public/icons/; src/sw.js, src/hooks/usePwa.js, src/components/PwaStatus.jsx, src/App.jsx, CSS existente; pruebas en tests/; README y CI. Nombres orientativos: simplificar si conviene. No modificar JSON ni catálogo editorial salvo autorización separada. No cambiar despliegue por defecto.

## Etapas secuenciales
| ID | Entregable | Criterio de salida |
|---|---|---|
| 2.01 | Preparación, rama existente y compatibilidad | versiones verificadas, baseline lint/build y plan ajustado |
| 2.02 | Identidad PWA | manifiesto e iconos válidos, scope correcto |
| 2.03 | Integración Vite/Workbox | build reproducible, artefactos correctos |
| 2.04 | SW shell | arranque offline, inventario sin contenido F3 |
| 2.05 | Instalación | controles accesibles y fallback |
| 2.06 | Conectividad | estados y recuperación de errores |
| 2.07 | Actualizaciones | instalación fallida/pospuesta, sesiones y múltiples clientes |
| 2.08 | Automatización | Playwright sobre build servido en subruta realista, CI |
| 2.09 | Auditoría | seguridad, rendimiento, accesibilidad, regresiones, código compacto |
| 2.10 | Cierre | docs, PR sin merge y validación Android real |

## Matriz de aceptación (todos pendientes)
Automatizar lo reproducible con Playwright como devDependency; separar comprobaciones manuales. Usar producción compilada, origen limpio y subruta /fluentia-app/; simulación offline más reapertura real. No declarar instalación física por emulación.

### Instalación (5)
- [ ] Manifiesto válido y accesible.
- [ ] Iconos correctos y sin recortes.
- [ ] Instalación desde Chrome Android (manual).
- [ ] Apertura standalone (manual).
- [ ] Detección de aplicación instalada.

### Offline (6)
- [ ] Primera visita online y shell listo.
- [ ] Cierre completo y reapertura offline.
- [ ] Recarga offline.
- [ ] Navegación del catálogo.
- [ ] Mensaje al abrir mazo/índice no descargado.
- [ ] Recuperación al reconectar.

### Actualizaciones (7)
- [ ] Detectar segunda compilación.
- [ ] Descarga interrumpida conserva versión funcional.
- [ ] Actualización pospuesta.
- [ ] Sesión de estudio activa.
- [ ] Temporizador activo.
- [ ] Varias pestañas.
- [ ] Preferencias y repasos conservados.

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
- [ ] Aislamiento de otros proyectos del mismo origen.
- [ ] Limpieza exclusiva de cachés propias.
- [ ] Cuota insuficiente / fallo de escritura.
- [ ] Recuperación de caché eliminada.
- [ ] Manejo de recursos no disponibles.

## Calidad y cierre
npm ci, lint, build y pruebas deben pasar; CI ampliada. Verificar artefacto real: scope, referencias, tamaños, hashes y exclusiones. Código compacto, sin redundancias, sin errores normales de consola, accesible, sin nuevas vulnerabilidades altas/críticas sin resolver. Validación física en Android (modo avión, cierre y reapertura) obligatoria para cierre definitivo; si no se dispone de dispositivo, marcar pendiente y no dar fase por cerrada. La reproducción con pantalla bloqueada se investiga después; no prometerla. PR sin merge automático. No implementar F3+ en este PR.
