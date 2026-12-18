# Fluentia — Evolución offline y manos libres

Objetivo: sesiones auditivas de hasta una hora sin internet, descarga completa, voz local y mínima interacción. Pantalla bloqueada sujeta a pruebas físicas; no garantizada.

Rama: feature/offline-learning. Producción: main (base verificada 5a8092730e009feb386ea3bd61c75cc221080144). No merge ni publicación sin autorización. No guardar información personal ni secretos.

## Roadmap
| Fase | Estado | Alcance |
|---|---|---|
| 1 | Completada y reauditable | [Auditoría](phase-01-audit.md) |
| 2 | En ejecución: 7/10 etapas | [Plan PWA](phase-02-pwa-plan.md) |
| 3 | Pendiente | Descarga completa, inventario, versiones, integridad y cuota |
| 4 | Pendiente | TTS común, voces locales verificadas y errores |
| 5 | Pendiente | Manos libres, duración, pausas, bloqueo y alternativas |
| 6 | Pendiente | Recuperación activa, repetición espaciada y progreso |
| 7 | Pendiente | Auditoría integral y validación física |

## Seguimiento de fase 2
- [x] 2.01 Preparación: compatibilidad y remediación de seguridad.
- [x] 2.02 Identidad PWA: manifiesto, iconos y metadatos.
- [x] 2.03 Integración: dependencias definitivas y build.
- [x] 2.04 Service Worker: shell offline verificado en Chromium.
- [x] 2.05 Instalación: UX y eventos simulados aprobados en Chromium.
- [x] 2.06 Conectividad: suite completa aprobada en Chromium.
- [x] 2.07 Actualizaciones: dos builds y activación natural aprobados.
- [ ] 2.08 Pruebas: ampliación y fijación de herramienta en curso.
- [ ] 2.09 Auditoría: seguridad, accesibilidad, rendimiento y regresiones.
- [ ] 2.10 Cierre: PR sin merge y Android físico.

**Siguiente acción:** comprobar workflow de aplicación exacta de Playwright 1.66.1; después consolidar CI con npm ci y retirar workflows temporales. No iniciar 2.09 hasta validar checkout limpio.

## Prompt para retomar en un chat nuevo

> Retomemos la evolución offline de Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning. Lee README.md, docs/offline/README.md, docs/offline/phase-01-audit.md y docs/offline/phase-02-pwa-plan.md en esa rama, verifica su estado y continúa desde la siguiente etapa pendiente según mi autorización. Conserva la arquitectura y la identidad visual, código compacto, sin redundancias, pruebas y auditoría al cierre de cada etapa. Actualiza el seguimiento con resultados reales, decisiones, pendientes y próxima acción. No hagas merge ni avances de fase sin autorización. Si únicamente solicito planeación, no modifiques código funcional. Responde en español con un resumen breve de cambios, verificaciones y bloqueos.

## Decisiones vigentes
- React 19.3.0, Vite 8.4.4, Node 22 (>=22.13), plugin PWA 2.0.0 y Workbox 7.4.1; ESLint 10.17.0. Mantener versiones compatibles y lockfile reproducible.
- Manifiesto estático único; injectManifest, registro explícito solo en producción, scope /fluentia-app/, prefijo de caché fluentia-app y sufijo shell-v1.
- Shell separado de datos; descargar 112 mazos multilingües y cinco índices en F3 (12.49 MB aprox., antes de imágenes). Conservar localStorage existente.
- Sin skipWaiting ni recarga automática; activación natural al cerrar clientes como política de actualización segura elegida en 2.07.
- F4 verifica también voz española; F5 prueba bloqueo y alternativa de pantalla encendida.
- CI de solo lectura para ejecutar dependencias; no --force, --legacy-peer-deps ni downgrade de Workbox. No dejar workflows temporales con escritura activos.
- El estado actual lo determina este seguimiento; la evidencia histórica no es una lista de pendientes.

## Evidencia consolidada
| Etapa | Evidencia y resultado |
|---|---|
| 2.01 | [CI remediación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50239723301) y [aplicación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50240323997), commit b452750. Baseline 0 alertas después de corregir Vite, cross-spawn, zod, ESLint, minimatch y semver. |
| 2.02 | [CI identidad](https://github.com/JesusRiddle/fluentia-app/actions/runs/50241033286), commit faca6c4. Manifiesto, HTML español, favicon Fluentia, PNG 192/512, maskable 512, Apple 180; integridad y zona segura verificadas. |
| 2.03 | [CI integración](https://github.com/JesusRiddle/fluentia-app/actions/runs/50241549162), [aplicación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50241889916), commit 552d38e. Build 9 entradas, 465.93 KiB; dependencias permanentes. Fallo previo de checkout superficial corregido con fetch-depth: 0. Workflows temporales retirados. |
| 2.05 | [CI instalación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50243212155), commit 1fee967. Eventos sintéticos, fallback y standalone aprobados; instalación física pendiente. |
| 2.04 | [CI shell](https://github.com/JesusRiddle/fluentia-app/actions/runs/50242357397), commit ce0c363. npm ci/lint/build, verificador de artefactos, auditoría y Chromium exitosos; 9 entradas, 466.15 KiB. Recarga, reapertura de página, query, exclusión de JSON, caché ajena y reconexión probadas. |

## Seguridad y pendientes transversales
- Auditoría 2.04: 4 moderadas de build (glob/minimatch propagadas a workbox-build y vite-plugin-pwa); 0 altas/críticas y 0 producción. No significa ausencia absoluta de riesgo. Advisories GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4. Mitigar con patrones/rutas confiables, CI aislada y sin credenciales persistentes. Reevaluar en 2.09 o al cambiar lockfile.
- 2.05 cerrada; mantener control discreto y validar instalación real en 2.10.
- 2.06: proteger JSON corrupto/storage bloqueado y ausencia de speechSynthesis; cancelar cargas obsoletas; mostrar error/reintento de mazos y conservar manejo existente del buscador. Distinguir conectividad, control SW y shell verificado; no confundir con contenido descargado.
- 2.07: comprobar coherencia durante actualización, cliente suspendido y hashes retirados. Considerar sesión, alarma y temporizador. Evitar borrar cachés ajenas.
- 2.08: fijar Playwright (ahora temporal), comprobar navegación real del catálogo, reinicio de navegador con perfil persistente, fetch de mazo desde página al reconectar, índice offline, navegación fuera de scope y otros casos pendientes. Revisar advertencias de Actions v4/Node 20, actualizar acciones compatibles y probar; no confundir con Node 22 del proyecto.
- 2.10: Android físico con origen HTTPS aislado; no publicar SW experimental bajo scope de producción.
- F3: inventario de imágenes y recursos externos pendiente. Consistencia entre mazos sin hash, índices con hash y catálogo. Medir cuota para dos versiones durante descarga atómica.

## Implementación 2.05
Control de instalación solo en inicio, fuera del header compacto. Captura temprana de beforeinstallprompt, store externo compatible con StrictMode, consumo único por gesto, manejo de rechazo/aceptación/error, appinstalled y standalone. Fallback Chrome/Edge/Safari con instrucciones y aclaración de que instalar no descarga contenido. Prueba Chromium con eventos sintéticos y viewport 320 px añadida a CI shell; instalación nativa física pendiente para 2.10. Sin nuevas dependencias. CI 50243212155 exitosa; etapa cerrada.

## Implementación 2.06
Indicador de conexión orientativo, verificación de shell por mensaje al SW y comprobación de cada entrada real de precache; diferencia de contenido no descargado. Registro expone resultado; errores visibles de mazo y reintentos, abort de solicitudes obsoletas, manejo existente de buscador conservado. Preferencias y navegación toleran storage bloqueado/corrupto; guardas TTS sin adelantar motor F4. Pruebas Chromium añadidas a CI. CI inicial 50243641554: lint/build/audit, shell, instalación y reintento de mazo exitosos; prueba del buscador interrumpida por selector ambiguo. Corregido con getByRole('searchbox'); pendiente repetir la suite completa. Detección de expulsión no equivale a recuperación; esta última queda en 2.07–2.08.

## Reauditoría previa a 2.07
- Preferir activación natural al cerrar todas las instancias como opción segura inicial; informar de versión en espera, no ofrecer actualización inmediata si no se puede garantizar coherencia entre clientes. No usar skipWaiting hasta probar protocolo y carreras con clientes nuevos/suspendidos.
- Verificar versión del controlador y del documento: comprobar inventario de caché no demuestra que el JS de la página pertenezca al mismo build. En 2.07 probar dos builds reales, instalación fallida, revisión de activos y preservación de preferencias, sesiones y temporizador.
- La conectividad navigator.onLine es orientativa. Añadir casos de red aparentemente disponible con HTTP fallido y solicitudes concurrentes; verificar cancelación en cambios de búsqueda, página, idioma y navegación, incluyendo señales abortadas del buscador. No dar por aprobados casos no ejecutados.
- El estado offline se comprueba al iniciar, recuperar foco, cambiar visibilidad, conexión o controlador; no es monitor continuo. Distinguir verificación fallida/pendiente de caché ausente. Recuperación tras expulsión y timeout de instalación quedan como criterios explícitos para 2.07–2.08. 
- En 2.08 fijar Playwright y consolidar workflows para evitar validaciones duplicadas; conservar cobertura de identidad, instalación, shell y conectividad. Eliminar dependencias temporales no reproducibles y revisar runtimes Actions.

### Corrección adicional 2.06
CI 50243994538: búsqueda y detección de caché eliminada superadas; preferencias corruptas/TTS ausente superadas; arranque con almacenamiento denegado falló. Se encontró escritura directa restante de fluentia_target_lang en App.jsx y se sustituyó por writePreference. Se completó cancelación al limpiar/paginar temas y se reforzó prueba de almacenamiento denegado con contexto aislado, diagnóstico de errores y cambio de idioma/tema. CI 50244360994 exitosa; 2.06 cerrada.

## Implementación 2.07
CI 2.06 50244360994 aprobó suite completa. 2.07 mantiene activación natural sin skipWaiting ni recarga programática; detecta instalación/espera/fallo, ofrece posponer y reintentar, e informa cerrar todas las instancias después de terminar sesión y temporizador. No se introduce coordinación forzada ni se requiere exponer temporizador al SW: ningún cliente abierto se recarga por la aplicación. Prueba de dos builds reales con servidor aislado, fallo de descarga, dos clientes, estudio y temporizador activos, conservación de preferencias/repasos y caché ajena. CI 50244842668 exitosa, 2.07 cerrada. Recuperación efectiva de caché expulsada y casos de clientes suspendidos/primer arranque offline quedan explícitos para 2.08; no confundir prueba con certificación física.

## Implementación 2.08
2.07 confirmada en CI 50244842668 (9 entradas, 474.39 KiB, 4 moderadas build, 0 altas/críticas/producción). Se extrae verificación de identidad a script Python reutilizable y se amplían pruebas de reinicio real de Chromium con perfil persistente, catálogo offline, fetch desde página, primera visita sin red, HTTP 503 con navigator.onLine y cancelación de cargas. Se resolverá Playwright como devDependency exacta en runner aislado, conservando lockfile para aplicar después de validar. No se certifica recuperación de caché expulsada, suspensión Android ni audio offline por estas pruebas.

### Evidencia de candidato 2.08
CI 50245562925 exitosa: Playwright 1.66.1, reinicio de Chromium con perfil persistente, catálogo offline, fetch desde página al reconectar, primera visita offline, HTTP 503 y cancelación de carga, además de regresiones anteriores. 4 moderadas de build, 0 altas/críticas y 0 producción. Artefacto pwa-test-lock 17203491773, SHA-256 fba29325b5728edfe00faff6d50be25cf6638243be0baa906644c1d4b9587e77. Workflow temporal de aplicación valida archivos y suite en job de lectura; job de escritura solo aplica ambos archivos npm sin ejecutar dependencias. Pendiente aplicación y CI definitiva. Recuperación de caché expulsada sigue abierta para auditoría 2.09; no confundir detección con reparación.
