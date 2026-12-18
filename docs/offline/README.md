# Fluentia — Evolución offline y manos libres

Objetivo: estudiar hasta una hora en caminadora sin internet, con contenido descargado, voz local y mínima interacción. La reproducción con pantalla bloqueada requiere validación física; no está garantizada.

Rama de trabajo: `feature/offline-learning`. Base de producción `main`: 5a8092730e009feb386ea3bd61c75cc221080144 (comparada antes de este cierre: 0 commits detrás). No merge, publicación ni cambio de despliegue sin autorización.

## Roadmap

| Fase | Estado | Alcance |
|---|---|---|
| 1 | Completada y reauditable | [Auditoría técnica](phase-01-audit.md) |
| 2 | 7/10 etapas cerradas; 2.08 pendiente de CI consolidada | [Plan PWA y matriz de aceptación](phase-02-pwa-plan.md) |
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
| 2.08 Automatización | Candidato y aplicación aprobados; CI consolidada pendiente | [CI candidata](https://github.com/JesusRiddle/fluentia-app/actions/runs/50245562925), 840bca8; [aplicación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50246178328), 0f03759 |
| 2.09 Auditoría | Pendiente | Seguridad, rendimiento, accesibilidad, calidad y regresiones |
| 2.10 Cierre | Pendiente | PR sin merge, Android físico en origen aislado |

## Reanudar: siguiente acción exacta

1. La ejecución [50246178328](https://github.com/JesusRiddle/fluentia-app/actions/runs/50246178328) terminó exitosamente (validate y apply). Commit 0f037594b1ac577302070d2d71f90f0310340f2b: Playwright y playwright-core 1.66.1 fijados y verificados en ambos archivos npm. Artefacto histórico 17203491773, digest SHA-256 fba29325b5728edfe00faff6d50be25cf6638243be0baa906644c1d4b9587e77.
2. En esta revisión se retiran pwa-test-apply.yml, pwa-compatibility.yml, pwa-identity.yml y pwa-shell.yml. Su cobertura queda reunida en ci.yml, de solo lectura, con npm ci, lint, build, identidad, auditorías y seis suites Chromium. deploy.yml permanece intacto. Actions v4 todavía requieren revisión de runtime en 2.09.
3. **Acción pendiente inmediata:** consultar el último workflow Validate Fluentia de esta rama (push de consolidación), comprobar todos sus jobs y logs. Confirmar npm ci sin resolución dinámica y que git diff de package.json/lock no cambia tras la suite. Si falla, corregir y repetir.
4. Solo si pasa CI permanente, registrar commit/run, marcar 2.08 cerrada, sincronizar documentos y avanzar a 2.09 con autorización.
5. En 2.09, completar pendientes de la matriz, especialmente recuperación efectiva de caché expulsada (detección ya probada), coherencia de versión, regresiones de aprendizaje, accesibilidad y seguridad. No afirmar validación Android ni audio offline. 2.10 requiere prueba física antes de cerrar fase 2.

## Prompt para retomar en un chat nuevo

> Retomemos la evolución offline de Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning. Lee README.md, docs/offline/README.md, docs/offline/phase-01-audit.md y docs/offline/phase-02-pwa-plan.md en esa rama. Verifica el HEAD, GitHub Actions y los pendientes reales. Continúa desde «Reanudar: siguiente acción exacta» del seguimiento y solo cierra etapas con evidencia. Conserva arquitectura, identidad visual, código compacto, pruebas y documentación sincronizada. Corrige fallos antes de avanzar; no hagas merge, despliegue ni avances de fase sin autorización. No modifiques contenido educativo sin autorización separada. Responde en español con resumen breve, evidencia, bloqueos y siguiente acción.

## Decisiones y límites vigentes

- React 19.3.0, Vite 8.4.4, Node 22 >=22.13, ESLint 10.17.0, vite-plugin-pwa 2.0.0 y Workbox 7.4.1. Playwright 1.66.1 incorporado definitivamente; CI consolidada pendiente. Mantener lockfile reproducible, sin --force ni --legacy-peer-deps.
- Manifiesto estático único, injectManifest, registro explícito producción, scope /fluentia-app/, prefijo fluentia-app y sufijo shell-v1. Shell separado de contenido: 9 entradas, 474.39 KiB en CI 2.07; 112 mazos y cinco índices (~12.49 MB antes de imágenes) reservados F3.
- Actualización natural al cerrar todos los clientes. Sin skipWaiting ni recargas programáticas. Aviso de espera, posposición y reintento. Prueba dos builds confirma sesión y temporizador activos, versión previa ante fallo y conservación de preferencias/repasos/caché ajena.
- Estado de conectividad orientativo; comprobación de entradas de precache mediante SW en arranque, foco, visibilidad, conexión y cambio de controlador. No es monitor continuo ni garantía de persistencia. Reintentos de mazo/índice, cancelación obsoleta, storage corrupto/denegado y ausencia de TTS aprobados.
- CI candidata y de aplicación 2.08 confirman reinicio real de Chromium con perfil persistente, catálogo offline, fetch desde página al reconectar, primera visita offline (fallo esperado), HTTP 503 con conexión detectada y cancelación de mazo obsoleto. No equivale a Android físico.
- Seguridad: últimas CI candidatas 4 moderadas de build (glob/minimatch propagadas a workbox-build y vite-plugin-pwa), 0 altas/críticas y 0 producción. GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4. Reevaluar en 2.09; CI aislada y de lectura, patrones confiables, sin credenciales persistentes. No afirmar riesgo cero.
- Pendientes: reparación de caché expulsada, cuota/fallo de escritura, clientes suspendidos, regresiones adicionales y validación física. F3 inventario de imágenes/recursos externos y consistencia de versiones de mazos/índices/catálogo. F4 verifica voz española y cinco idiomas; F5 bloqueo, llamadas, Bluetooth y alternativa pantalla encendida.
- No guardar secretos ni datos personales. El seguimiento es fuente de estado; historial de commits y CI conserva errores ya resueltos (checkout superficial, selector ambiguo y escritura de idioma sin protección).

