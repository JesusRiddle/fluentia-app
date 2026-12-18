# Fluentia — Evolución offline y manos libres

Objetivo: estudiar hasta una hora en caminadora sin internet, con contenido descargado, voz local y mínima interacción. La reproducción con pantalla bloqueada requiere validación física; no está garantizada.

Rama de trabajo: `feature/offline-learning`. Base de producción `main`: 5a8092730e009feb386ea3bd61c75cc221080144 (comparada antes de este cierre: 0 commits detrás). No merge, publicación ni cambio de despliegue sin autorización.

## Roadmap

| Fase | Estado | Alcance |
|---|---|---|
| 1 | Completada y reauditable | [Auditoría técnica](phase-01-audit.md) |
| 2 | 9/10 etapas cerradas; 2.10 pendiente de validación física | [Plan PWA y matriz de aceptación](phase-02-pwa-plan.md) |
| 3 | Pendiente | Descarga completa, inventario, versiones, integridad y cuota |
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
| 2.10 Cierre | Pendiente | PR sin merge, Android físico en origen aislado |

## Reanudar: siguiente acción exacta

1. **2.09 cerrada en su alcance automatizado:** CI 50249198486 exitosa, commit 7de3cbb1211ab9a4a01ffd00b3c3d916c1e0eb3c. Nueve suites Chromium, identidad/build, npm ci, lint, auditorías y archivos npm intactos. Matriz: 28/31 criterios automatizados aprobados; tres manuales pendientes. No equivale a auditoría WCAG completa ni certificación física.
2. **Siguiente etapa 2.10 — cierre y validación física.** Confirmar HEAD y CI de la revisión documental más reciente. Preparar entorno HTTPS aislado (otro origen o scope exclusivo), que sirva el build exacto y no registre SW bajo la URL de producción. Acordar método con el usuario antes de publicar cualquier entorno. Un artefacto ZIP por sí solo no es un sitio instalable; localhost en PC no es localhost del teléfono. No modificar deploy.yml ni main.
3. Ejecutar protocolo Android en el Samsung del usuario: instalación nativa, icono, apertura standalone, indicador shell verificado, modo avión sin Wi-Fi, recarga y cierre completo/reapertura, catálogo offline, errores explícitos al abrir contenido no descargado, recuperación online, pronunciación física online y alarma/vibración. Comprobar sesión/temporizador al cambiar foco y suspensión; anotar limitaciones reales de Android. Revisar timeout/fallo de instalación y recuperación, sin recargas forzadas.
4. Registrar dispositivo/navegador, URL de prueba, commit/build, pasos y resultados observados. Abrir PR hacia main sin merge cuando corresponda; comprobar CI y que no haya cambios de mazos, catálogo ni despliegue. Si no se puede realizar prueba física, mantener 2.10 y fase 2 abiertas; no avanzar F3 sin autorización expresa.
5. Después del cierre de 2.10, preparar plan de fase 3 (no implementación hasta autorización): inventario exacto, integridad/versionado de datos, descarga atómica, cuota, expulsión, recuperación, consistencia con shell y cobertura de traducciones. F4/F5/F6/F7 se mantienen separadas.

## Prompt para retomar en un chat nuevo

> Retomemos la evolución offline de Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning. Lee README.md, docs/offline/README.md, docs/offline/phase-01-audit.md y docs/offline/phase-02-pwa-plan.md en esa rama. Verifica el HEAD, GitHub Actions y los pendientes reales. Continúa desde «Reanudar: siguiente acción exacta» del seguimiento y solo cierra etapas con evidencia. Conserva arquitectura, identidad visual, código compacto, pruebas y documentación sincronizada. Corrige fallos antes de avanzar; no hagas merge, despliegue ni avances de fase sin autorización. No modifiques contenido educativo sin autorización separada. Responde en español con resumen breve, evidencia, bloqueos y siguiente acción.

## Decisiones y límites vigentes

- React 19.3.0, Vite 8.4.4, Node 22 >=22.13, ESLint 10.17.0, vite-plugin-pwa 2.0.0 y Workbox 7.4.1. Playwright 1.66.1 incorporado definitivamente; CI consolidada aprobada. Mantener lockfile reproducible, sin --force ni --legacy-peer-deps.
- Manifiesto estático único, injectManifest, registro explícito producción, scope /fluentia-app/, prefijo fluentia-app y sufijo shell-v1. Shell separado de contenido: 9 entradas, 486742 bytes (475.33 KiB) en CI final 2.09; 112 mazos y cinco índices (~12.49 MB antes de imágenes) reservados F3.
- Actualización natural al cerrar todos los clientes. Sin skipWaiting ni recargas programáticas. Aviso de espera, posposición y reintento. Prueba dos builds confirma sesión y temporizador activos, versión previa ante fallo y conservación de preferencias/repasos/caché ajena.
- Estado de conectividad orientativo; comprobación de entradas de precache mediante SW en arranque, foco, visibilidad, conexión y cambio de controlador. No es monitor continuo ni garantía de persistencia. Reintentos de mazo/índice, cancelación obsoleta, storage corrupto/denegado y ausencia de TTS aprobados.
- CI 2.08 y 2.09 confirman reinicio real de Chromium con perfil persistente, catálogo offline, fetch desde página al reconectar, primera visita offline (fallo esperado), HTTP 503 con conexión detectada y cancelación de mazo obsoleto. No equivale a Android físico.
- Seguridad: CI final 50249198486 4 moderadas de build (glob/minimatch propagadas a workbox-build y vite-plugin-pwa), 0 altas/críticas y 0 producción. GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4. Reevaluadas en 2.09; no usar npm audit fix --force porque implica cambios incompatibles, mantener seguimiento y reevaluar al cambiar dependencias; CI aislada y de lectura, patrones confiables, sin credenciales persistentes. No afirmar riesgo cero.
- Pendientes: 2.10 instalación/standalone/audio físico, clientes suspendidos y timeout de instalación; no afirmar soporte de pantalla bloqueada. F3 inventario de imágenes/recursos externos y consistencia de versiones de mazos/índices/catálogo. F4 verifica voz española y cinco idiomas; F5 bloqueo, llamadas, Bluetooth y alternativa pantalla encendida.
- No guardar secretos ni datos personales. El seguimiento es fuente de estado; historial de commits y CI conserva errores ya resueltos (checkout superficial, selector ambiguo y escritura de idioma sin protección).


## Resultado consolidado 2.09

- Shell: SHA-256 por recurso, presupuesto <1 MiB, reparación explícita de expulsión/corrupción sin recarga y rechazo de bytes incompatibles. Cuota real simulada mediante CDP con QuotaExceededError, reintento tras restablecerla, aislamiento de caché ajena y limpieza de hashes obsoletos aprobados.
- Regresiones: cinco idiomas, flashcards y repaso, práctica, apertura exacta desde buscador y retorno, foco/teclado, tema, responsive, vencimiento y fin de alarma con reloj acelerado y vibración simulada. La prueba de idioma ausente usa fixture de red aislada; no modifica datos educativos. Todos los mazos disponibles tienen alemán en primera tarjeta según CI 50248802943; no demuestra cobertura completa por tarjeta.
- CI permanente de solo lectura: checkout v7.0.1 y setup-node v7.2.0 por SHA, runtime Node24; proyecto Node22; Playwright 1.66.1 exacto. Nueve suites Chromium. deploy.yml intacto.
- Límites: audio, vibración, instalación y suspensión físicos pendientes. Las comprobaciones de foco, contraste, reducción de movimiento y aria-hidden no certifican WCAG completa. La revisión de licencias es de metadatos del lockfile, no dictamen legal. Riesgos residuales se mantienen en el plan y auditoría, no como pasos de CI ya superados.
