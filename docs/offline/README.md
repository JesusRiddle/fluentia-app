# Fluentia — Evolución offline y manos libres

Objetivo: estudiar hasta una hora en caminadora sin internet, con contenido descargado, voz local y mínima interacción. La reproducción con pantalla bloqueada requiere validación física; no está garantizada.

Rama de trabajo: `feature/offline-learning`. Base de producción `main`: 5a8092730e009feb386ea3bd61c75cc221080144 (comparación al cierre de 3.01: 51 commits adelante, 0 detrás). No merge, publicación ni cambio de despliegue sin autorización.

## Roadmap

| Fase | Estado | Alcance |
|---|---|---|
| 1 | Completada y reauditable | [Auditoría técnica](phase-01-audit.md) |
| 2 | 9/10 etapas cerradas (90%); 2.10 diferida, pendiente de validación física | [Plan PWA y matriz de aceptación](phase-02-pwa-plan.md) |
| 3 | 6/9 ejecutadas (66.7%); 3.01–3.05 aprobadas; 3.06 sujeta a CI del HEAD | [Descarga completa y aprendizaje offline](phase-03-content-plan.md) |
| 4 | Pendiente | Motor TTS común, voces locales verificadas y errores |
| 5 | Pendiente | Manos libres, duración, pausas, bloqueo y alternativas |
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

1. Fase 2: 2.01–2.09 aprobadas; 28/31 criterios de matriz, nueve suites Chromium. Baseline de F2 ab7ba634dcaa60fb1dc16b687527ed35d4f1c821: [CI push 50249892851](https://github.com/JesusRiddle/fluentia-app/actions/runs/50249892851) y [CI PR 50249902592](https://github.com/JesusRiddle/fluentia-app/actions/runs/50249902592) exitosas. La validación automatizada F2 sigue pasando en 3.01.
2. El 18/12/2026 el usuario autorizó continuar sin descargar/instalar por ahora. **2.10 queda diferida, no aprobada:** mantener [protocolo Android](phase-02-android-validation.md), PR #56 acumulativo en borrador y bloqueo de integración/publicación. Validar físicamente F2 en baseline fijada o repetir casos equivalentes en versión acumulada, sin perder P06 (mazo no descargado).
3. **3.01 aprobada:** commit 8a4c60873c403dccadfceddce9ba05cda513141b, [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50326048199) y [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50326058713) verdes; [inventario y contrato](phase-03-content-contract.md) verificados. Auditoría transversal F1–F3: consultar la [transición y regresiones](phase-02-pwa-plan.md#transición-a-f3-regresiones-que-deben-conservarse) antes de modificar verificadores. **3.02 aprobada:** commit 7d2704209ad3f3dd1fd72386ad9609658808507e, [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50333221587) y [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50333234252) verdes. **3.03 aprobada:** commit 07983911e243c550b0af72d970604c0bec7d3722, [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50335210768) y [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50335228148) verdes. Motor de descarga atómico y recuperable. **3.04 aprobada:** commit e4d395153e7d66c58c388759679e35cfba8dfa81, [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50338755879) y [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50338768856) verdes. Lectura verificada por versión, búsqueda y práctica textual. **3.05 aprobada:** e6e2d840776f6c8f04805356189cfad49aa8b97e, [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50346982650) y [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50346995464) verdes. **Revisión retroactiva 3.01–3.05 aprobada:** 01dccb786ffe06eb5808925a2f819ce86188583b, [CI push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50350744667) y [CI PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50350755393) verdes; integridad de inventario, coordinación lectura/borrado, cancelación e invalidación del buscador; ver [resultado y decisiones](phase-03-content-contract.md#revisión-retroactiva-301305). Verificar [CI del HEAD](https://github.com/JesusRiddle/fluentia-app/actions/workflows/ci.yml?query=branch%3Afeature%2Foffline-learning) antes de avanzar. **3.06 ejecutada:** [resultado](phase-03-content-contract.md#resultado-306), once suites. Confirmar CI del HEAD antes de declarar aprobada. **Siguiente: 3.07 — versionado y concurrencia**, según el [plan](phase-03-content-plan.md), con autorización del usuario; no adelantar 3.08.
4. Mantener F4–F7 separadas. No merge, despliegue ni inicio de F4 sin autorización. Pruebas físicas acumulativas al disponer de dispositivo; no marcar éxito por emulación.

## Prompt para retomar en un chat nuevo

> Retomemos Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning, PR #56 en borrador. Lee README.md y todos los Markdown de docs/offline/. Verifica HEAD, diff con main y GitHub Actions. F2 tiene 2.01–2.09 aprobadas; 2.10 Android físico está diferida por mi decisión, no aprobada. F3 autorizada: 3.01 aprobada en el commit 8a4c608, 3.02 aprobada, 3.03 aprobada, 3.04 aprobada, 3.05 aprobada en e6e2d84; revisión retroactiva aprobada en 01dccb7; 3.06 ejecutada; sigue exactamente «Reanudar: siguiente acción exacta» de docs/offline/README.md. Verifica CI del HEAD y corrige fallos primero; si 3.06 está verde y el usuario autoriza, ejecuta solo 3.07 (versionado y concurrencia), conserva regresiones F2 y contrato F3; no adelantes 3.08. Actualiza las guías con resultados, evidencia, riesgos y siguiente etapa. Mantén las pruebas existentes, arquitectura, identidad visual, código compacto y UX accesible; corrige fallos antes de avanzar. No modifiques contenido educativo, no inicies F4, no hagas merge ni despliegue sin autorización. No declares pruebas físicas ejecutadas sin evidencia. Responde en español, breve y con luz verde solo cuando corresponda.

## Decisiones y límites vigentes

- React 19.3.0, Vite 8.4.4, Node 22 >=22.13, ESLint 10.17.0, vite-plugin-pwa 2.0.0 y Workbox 7.4.1. Playwright 1.66.1 incorporado definitivamente; CI consolidada aprobada. Mantener lockfile reproducible, sin --force ni --legacy-peer-deps.
- Manifiesto estático único, injectManifest, registro explícito producción, scope /fluentia-app/, prefijo fluentia-app y sufijo shell-v1. Shell separado de contenido: baseline 9 entradas, 486742 bytes (475.33 KiB); 3.02 incorpora solo el descriptor verificado al shell (10 entradas, 517,283 bytes en build local); no los payloads. 3.01 confirma 117 payloads (112 mazos + 5 índices), 8,335 tarjetas con traducciones en cinco idiomas, 12,491,554 bytes, 310 rutas de imágenes opcionales ausentes. Ver contrato para cifras y límites.
- Actualización natural al cerrar todos los clientes. Sin skipWaiting ni recargas programáticas. Aviso de espera, posposición y reintento. Prueba dos builds confirma sesión y temporizador activos, versión previa ante fallo y conservación de preferencias/repasos/caché ajena.
- Estado de conectividad orientativo; comprobación de entradas de precache mediante SW en arranque, foco, visibilidad, conexión y cambio de controlador. No es monitor continuo ni garantía de persistencia. Reintentos de mazo/índice, cancelación obsoleta, storage corrupto/denegado y ausencia de TTS aprobados.
- CI 2.08 y 2.09 confirman reinicio real de Chromium con perfil persistente, catálogo offline, fetch desde página al reconectar, primera visita offline (fallo esperado), HTTP 503 con conexión detectada y cancelación de mazo obsoleto. No equivale a Android físico.
- Seguridad: CI final 50249198486 4 moderadas de build (glob/minimatch propagadas a workbox-build y vite-plugin-pwa), 0 altas/críticas y 0 producción. GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4. Reevaluadas en 2.09; no usar npm audit fix --force porque implica cambios incompatibles, mantener seguimiento y reevaluar al cambiar dependencias; CI aislada y de lectura, patrones confiables, sin credenciales persistentes. No afirmar riesgo cero.
- Pendientes: 2.10 instalación/standalone/audio físico, clientes suspendidos y timeout de instalación; no afirmar soporte de pantalla bloqueada. F3 ya inventarió imágenes/recursos y cobertura; 3.03 implementó el motor y 3.04 conectó lectura por versión compatible; 3.05 integró control y borrado explícito de la versión activa; 3.06 incorpora estimación, persistencia y recuperación comprobable; falta limpieza/actualización multiversión (3.07). F4 verifica voz española y cinco idiomas; F5 bloqueo, llamadas, Bluetooth y alternativa pantalla encendida.
- No guardar secretos ni datos personales. El seguimiento es fuente de estado; historial de commits y CI conserva errores ya resueltos (checkout superficial, selector ambiguo y escritura de idioma sin protección).

## Resultado consolidado 2.09

- Shell: SHA-256 por recurso, presupuesto <1 MiB, reparación explícita de expulsión/corrupción sin recarga y rechazo de bytes incompatibles. Límite de cuota impuesto mediante CDP y fallo real de escritura con QuotaExceededError, reintento tras restablecerla, aislamiento de caché ajena y limpieza de hashes obsoletos aprobados.
- Regresiones: cinco idiomas, flashcards y repaso, práctica, apertura exacta desde buscador y retorno, foco/teclado, tema, responsive, vencimiento y fin de alarma con reloj acelerado y vibración simulada. La prueba de idioma ausente usa fixture de red aislada; no modifica datos educativos. F2 solo comprobó alemán en primera tarjeta (CI 50248802943); F3.01 ya confirmó cobertura de las 8,335 tarjetas en los cinco idiomas, no calidad lingüística.
- CI permanente de solo lectura: checkout v7.0.1 y setup-node v7.2.0 por SHA, runtime Node24; proyecto Node22; Playwright 1.66.1 exacto. Nueve suites Chromium. deploy.yml intacto.
- Límites: audio, vibración, instalación y suspensión físicos pendientes. Las comprobaciones de foco, contraste, reducción de movimiento y aria-hidden no certifican WCAG completa. La revisión de licencias es de metadatos del lockfile, no dictamen legal. Riesgos residuales se mantienen en el plan y auditoría, no como pasos de CI ya superados.
