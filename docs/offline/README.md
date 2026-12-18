# Fluentia — Evolución offline y manos libres

Objetivo: estudiar hasta una hora en caminadora sin internet, con contenido descargado, voz local y mínima interacción. La reproducción con pantalla bloqueada requiere validación física; no está garantizada.

Rama de trabajo: `feature/offline-learning`. Base de producción `main`: 5a8092730e009feb386ea3bd61c75cc221080144 (comparación al cierre de 3.01: 51 commits adelante, 0 detrás). No merge, publicación ni cambio de despliegue sin autorización.

## Roadmap

| Fase | Estado | Alcance |
|---|---|---|
| 1 | Completada y reauditable | [Auditoría técnica](phase-01-audit.md) |
| 2 | 9/10 etapas cerradas (90%); 2.10 diferida, pendiente de validación física | [Plan PWA y matriz de aceptación](phase-02-pwa-plan.md) |
| 3 | 9/9 aprobadas en CI; Android diferido; riesgos residuales pendientes de validación focalizada | [Descarga completa y aprendizaje offline](phase-03-content-plan.md) |
| 4 | 9/9 cierre técnico en CI; Android diferido y deuda F3 pendiente | [Plan TTS y voces locales](phase-04-tts-plan.md) |
| 5 | 6/6 cierre técnico en CI (100%); Android físico diferido | [Manos libres](phase-05-hands-free-plan.md) |
| 6 | Pendiente | Recuperación activa, repetición espaciada y progreso |
| 7 | Pendiente | Auditoría integral y validación física |

## Estado y evidencia de fase 2

| Etapa | Estado | Evidencia |
|---|---|---|
| 2.01 Preparación | Aprobada | [Remediación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50239723301), [aplicación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50240323997), b452750 |
| 2.02 Identidad | Aprobada | [CI](https://github.com/JesusRiddle/fluentia-app/actions/runs/50241033286), faca6c4 |
| 2.03 Integración | Aprobada | [CI](https://github.com/JesusRiddle/fluentia-app/actions/runs/50241549162), [aplicación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50241889916), 552d38e |
| 2.04 Shell offline | Aprobada | [CI](https://github.com/JesusRiddle/fluentia-app/actions/runs/50242357397), ce0c363 |
| 2.05 Instalación | Aprobada en CI | [CI](https://github.com/JesusRiddle/fluentia-app/actions/runs/50243212155), 1fee967; instalación nativa Android pendiente |
| 2.06 Conectividad | Aprobada | [CI](https://github.com/JesusRiddle/fluentia-app/actions/runs/50244360994), df196fb |
| 2.07 Actualizaciones | Aprobada | [CI](https://github.com/JesusRiddle/fluentia-app/actions/runs/50244842668), a3bebfd |
| 2.08 Automatización | Aprobada | [CI candidata](https://github.com/JesusRiddle/fluentia-app/actions/runs/50245562925), 840bca8; [aplicación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50246178328), 0f03759; [CI definitiva](https://github.com/JesusRiddle/fluentia-app/actions/runs/50246671892), b9963da |
| 2.09 Auditoría | Aprobada en CI | [Integridad y reparación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50247267086), [aprendizaje](https://github.com/JesusRiddle/fluentia-app/actions/runs/50247788927), [cuota y seguridad](https://github.com/JesusRiddle/fluentia-app/actions/runs/50248191670), [CI final](https://github.com/JesusRiddle/fluentia-app/actions/runs/50249198486), 7de3cbb |
| 2.10 Cierre | Protocolo listo; prueba física diferida por el usuario | [PR #56 en borrador](https://github.com/JesusRiddle/fluentia-app/pull/56), [protocolo Android](phase-02-android-validation.md) |

## Reanudar: siguiente acción exacta

F3 cerrada en CI: baseline c824a1e, push 50355885184 y PR 50355896012; actualización documental d8686de6ff0fe86c3a6cff7b7fc43ee8f249c338, [push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50358958936) y [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50358967745) exitosas. Evidencia histórica en el contrato F3 y plan F2. Por decisión del usuario no repetir auditoría exhaustiva adicional; riesgos residuales registrados en plan F4. Android F2/F3 diferido, no aprobado.

Baseline dde431a aprobado en CI push 50360878160 y PR 50360891122. 4.01 documentada en d2fab03. 4.02 implementada en 5d4dbaa. 4.03 implementada en ac5e5d3. 4.04 implementada en 26ad25f. 4.05 implementada en cac2eac. 4.06 implementada hasta 0659730. 4.07 implementada hasta 02682b2. F4 cerrada técnicamente en decb6c0 (push 50369490360, PR 50369495407). F5 5.01–5.05 implementadas; baseline 8ea47ac ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50378573191), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50378576709)) verde. F5 cerrada técnicamente en cc0205f ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50380564362) y [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50380572147)); 6/6 etapas, unidad y trece suites Chromium aprobadas. Detalles en el [plan F5](phase-05-hands-free-plan.md). Siguiente: verificar CI de actualización documental y esperar autorización expresa de F6. Auditoría estática 4.01–4.04 realizada; correcciones c7c5b35 y detalles en plan F4. Pruebas acumulativas al cierre de cada fase; auditorías intermedias a solicitud del usuario.

## Prompt para retomar en un chat nuevo

> Retoma Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning, PR #56 en borrador. Lee README.md y todas las guías docs/offline/, especialmente README.md y phase-05-hands-free-plan.md. Verifica conexión GitHub, HEAD y CI pendientes; F4 cerrada técnicamente en decb6c0. F5 cerrada técnicamente en cc0205f, con CI push 50380564362 y PR 50380572147 exitosas. Verifica CI del HEAD documental y corrige solo fallos confirmados con KISS. F6 requiere autorización expresa. Manos libres opcional: web online, Flashcards y Práctica deben seguir operativas ante fallos offline; conserva progreso, alternativas textuales y recuperación selectiva. Android físico y riesgos focalizados F3 pendientes, no certificados. No repetir auditorías completas, no modificar mazos, catálogo, despliegue ni main, no merge ni publicación ni adelantar F6. Actualiza guías y PR con evidencia y avance.

## Requisito transversal: continuidad web

Una sola aplicación y base de código. La instalación PWA, Service Worker, descarga, almacenamiento local, voces locales y manos libres son capacidades opcionales: sus fallos no deben impedir el estudio web con conexión. Mantener rutas de red y alternativa textual, aislar errores y conservar progreso y preferencias. No duplicar aplicaciones ni reabrir fases aprobadas salvo defecto confirmado.

F5: manos libres opcional y recuperable; CI confirma retorno a Flashcards y Práctica ante ausencia simulada de voces. F7: probar explícitamente web online sin instalación, sin Service Worker funcional, con caché dañada, almacenamiento denegado, voces ausentes y fallo del modo manos libres; comprobar recuperación de recursos offline sin borrar progreso. Verificar también instalación y audio en Android físico. No confundir CI con evidencia física ni publicar antes de autorización. Si una actualización impide arrancar, contemplar recuperación y rollback de producción.

## Decisiones y límites vigentes

- React 19.3.0, Vite 8.4.4, Node 22 >=22.13, ESLint 10.17.0, vite-plugin-pwa 2.0.0 y Workbox 7.4.1. Playwright 1.66.1 incorporado definitivamente; CI consolidada aprobada. Mantener lockfile reproducible, sin --force ni --legacy-peer-deps.
- Manifiesto estático único, injectManifest, registro explícito producción, scope /fluentia-app/, prefijo fluentia-app y sufijo shell-v1. Shell separado de contenido: baseline 9 entradas, 486742 bytes (475.33 KiB); F3 incorpora solo el descriptor verificado al shell (10 entradas, 539,734 bytes en build local al cierre); no los payloads. 3.01 confirma 117 payloads (112 mazos + 5 índices), 8,335 tarjetas con traducciones en cinco idiomas, 12,491,554 bytes, 310 rutas de imágenes opcionales ausentes. Ver contrato para cifras y límites.
- Actualización natural al cerrar todos los clientes. Sin skipWaiting ni recargas programáticas. Aviso de espera, posposición y reintento. Prueba dos builds confirma sesión y temporizador activos, versión previa ante fallo y conservación de preferencias/repasos/caché ajena.
- Estado de conectividad orientativo; comprobación de entradas de precache mediante SW en arranque, foco, visibilidad, conexión y cambio de controlador. No es monitor continuo ni garantía de persistencia. Reintentos de mazo/índice, cancelación obsoleta, storage corrupto/denegado y ausencia de TTS aprobados.
- CI 2.08 y 2.09 confirman reinicio real de Chromium con perfil persistente, catálogo offline, fetch desde página al reconectar, primera visita offline (fallo esperado), HTTP 503 con conexión detectada y cancelación de mazo obsoleto. No equivale a Android físico.
- Seguridad: CI final 50249198486 4 moderadas de build (glob/minimatch propagadas a workbox-build y vite-plugin-pwa), 0 altas/críticas y 0 producción. GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4. Reevaluadas en 2.09; no usar npm audit fix --force porque implica cambios incompatibles, mantener seguimiento y reevaluar al cambiar dependencias; CI aislada y de lectura, patrones confiables, sin credenciales persistentes. No afirmar riesgo cero.
- Pendientes: 2.10 instalación/standalone/audio físico, clientes suspendidos y timeout de instalación; no afirmar soporte de pantalla bloqueada. F3 ya inventarió imágenes/recursos y cobertura; 3.03 implementó el motor y 3.04 conectó lectura por versión compatible; 3.05 integró control y borrado explícito de la versión activa; 3.06 incorpora estimación, persistencia y recuperación comprobable; 3.07 incorpora limpieza segura y validación multiversión; 3.08 incorpora auditoría y mediciones; 3.09 cierre automatizado y protocolo Android pendientes de evidencia física. F4 verifica voz española y cinco idiomas; F5 cierre técnico; bloqueo, llamadas y Bluetooth requieren evidencia física; alternativa pantalla encendida.
- No guardar secretos ni datos personales. El seguimiento es fuente de estado; historial de commits y CI conserva errores ya resueltos (checkout superficial, selector ambiguo y escritura de idioma sin protección).

## Resultado consolidado 2.09

- Shell: SHA-256 por recurso, presupuesto <1 MiB, reparación explícita de expulsión/corrupción sin recarga y rechazo de bytes incompatibles. Límite de cuota impuesto mediante CDP y fallo real de escritura con QuotaExceededError, reintento tras restablecerla, aislamiento de caché ajena y limpieza de hashes obsoletos aprobados.
- Regresiones: cinco idiomas, flashcards y repaso, práctica, apertura exacta desde buscador y retorno, foco/teclado, tema, responsive, vencimiento y fin de alarma con reloj acelerado y vibración simulada. La prueba de idioma ausente usa fixture de red aislada; no modifica datos educativos. F2 solo comprobó alemán en primera tarjeta (CI 50248802943); F3.01 ya confirmó cobertura de las 8,335 tarjetas en los cinco idiomas, no calidad lingüística.
- CI permanente de solo lectura: checkout v7.0.1 y setup-node v7.2.0 por SHA, runtime Node24; proyecto Node22; Playwright 1.66.1 exacto. Nueve suites Chromium. deploy.yml intacto.
- Límites: audio, vibración, instalación y suspensión físicos pendientes. Las comprobaciones de foco, contraste, reducción de movimiento y aria-hidden no certifican WCAG completa. La revisión de licencias es de metadatos del lockfile, no dictamen legal. Riesgos residuales se mantienen en el plan y auditoría, no como pasos de CI ya superados.
