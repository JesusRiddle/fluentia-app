# Fluentia — Evolución offline y manos libres

Objetivo: estudiar hasta una hora en caminadora sin internet, con contenido descargado, voz local y mínima interacción. La reproducción con pantalla bloqueada requiere validación física; no está garantizada.

Rama de trabajo: `feature/offline-learning`. Base de producción `main`: 5a8092730e009feb386ea3bd61c75cc221080144 (comparada antes de este cierre: 0 commits detrás). No merge, publicación ni cambio de despliegue sin autorización.

## Roadmap

| Fase | Estado | Alcance |
|---|---|---|
| 1 | Completada y reauditable | [Auditoría técnica](phase-01-audit.md) |
| 2 | 8/10 etapas cerradas; 2.09 en validación | [Plan PWA y matriz de aceptación](phase-02-pwa-plan.md) |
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
| 2.09 Auditoría | En validación | Seguridad, rendimiento, accesibilidad, calidad y regresiones |
| 2.10 Cierre | Pendiente | PR sin merge, Android físico en origen aislado |

## Reanudar: siguiente acción exacta

1. 2.08 cerrada: CI 50246671892 exitosa con npm ci y Playwright 1.66.1; 6 suites Chromium e identidad/build. Los workflows temporales fueron retirados. 
2. 2.09: CI 50247267086 aprobó integridad y reparación tras expulsión/corrupción, reapertura offline y archivos npm intactos.
3. CI 50247788927 aprobó regresiones de aprendizaje y rechazo de reparación incompatible. CI 50248191670 aprobó cuota real, limpieza de hashes obsoletos, integridad, presupuesto (486742 bytes) y Actions Node24. Verificar nueva suite de alemán parcial, apertura exacta desde buscador, foco y vencimiento/alarma. No confundir síntesis simulada con voz física.
4. Solo después de aprobar 2.09, avanzar a 2.10 con autorización. Android físico en origen HTTPS aislado, PR sin merge. No desplegar producción.

## Prompt para retomar en un chat nuevo

> Retomemos la evolución offline de Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning. Lee README.md, docs/offline/README.md, docs/offline/phase-01-audit.md y docs/offline/phase-02-pwa-plan.md en esa rama. Verifica el HEAD, GitHub Actions y los pendientes reales. Continúa desde «Reanudar: siguiente acción exacta» del seguimiento y solo cierra etapas con evidencia. Conserva arquitectura, identidad visual, código compacto, pruebas y documentación sincronizada. Corrige fallos antes de avanzar; no hagas merge, despliegue ni avances de fase sin autorización. No modifiques contenido educativo sin autorización separada. Responde en español con resumen breve, evidencia, bloqueos y siguiente acción.

## Decisiones y límites vigentes

- React 19.3.0, Vite 8.4.4, Node 22 >=22.13, ESLint 10.17.0, vite-plugin-pwa 2.0.0 y Workbox 7.4.1. Playwright 1.66.1 incorporado definitivamente; CI consolidada aprobada. Mantener lockfile reproducible, sin --force ni --legacy-peer-deps.
- Manifiesto estático único, injectManifest, registro explícito producción, scope /fluentia-app/, prefijo fluentia-app y sufijo shell-v1. Shell separado de contenido: 9 entradas, 474.39 KiB en CI 2.07; 112 mazos y cinco índices (~12.49 MB antes de imágenes) reservados F3.
- Actualización natural al cerrar todos los clientes. Sin skipWaiting ni recargas programáticas. Aviso de espera, posposición y reintento. Prueba dos builds confirma sesión y temporizador activos, versión previa ante fallo y conservación de preferencias/repasos/caché ajena.
- Estado de conectividad orientativo; comprobación de entradas de precache mediante SW en arranque, foco, visibilidad, conexión y cambio de controlador. No es monitor continuo ni garantía de persistencia. Reintentos de mazo/índice, cancelación obsoleta, storage corrupto/denegado y ausencia de TTS aprobados.
- CI candidata y de aplicación 2.08 confirman reinicio real de Chromium con perfil persistente, catálogo offline, fetch desde página al reconectar, primera visita offline (fallo esperado), HTTP 503 con conexión detectada y cancelación de mazo obsoleto. No equivale a Android físico.
- Seguridad: últimas CI candidatas 4 moderadas de build (glob/minimatch propagadas a workbox-build y vite-plugin-pwa), 0 altas/críticas y 0 producción. GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4. Reevaluar en 2.09; CI aislada y de lectura, patrones confiables, sin credenciales persistentes. No afirmar riesgo cero.
- Pendientes: suite final de regresión, clientes suspendidos y validación física. F3 inventario de imágenes/recursos externos y consistencia de versiones de mazos/índices/catálogo. F4 verifica voz española y cinco idiomas; F5 bloqueo, llamadas, Bluetooth y alternativa pantalla encendida.
- No guardar secretos ni datos personales. El seguimiento es fuente de estado; historial de commits y CI conserva errores ya resueltos (checkout superficial, selector ambiguo y escritura de idioma sin protección).


## Auditoría 2.09 en curso
Se añade integridad SHA-256 en manifestTransforms y comprobación de bytes del shell; reparación explícita sin recargar, con fetch integrity y sin mezclar builds. Se prueban expulsión y corrupción. Foco de tarjeta por teclado, contraste de texto secundario y reducción de movimiento. CI 50247267086 aprobada; reparación y reapertura offline verificadas en Chromium. Shell 9 entradas, 475.33 KiB. Se añade suite de aprendizaje y prueba de rechazo de index incompatible mientras sesión/temporizador siguen activos; CI 50247788927 aprobada. Suspensión y audio físico no certificados.

Auditoría 2.09: se añade prueba de cuota mediante Storage.overrideQuotaForOrigin en Chromium (debe demostrar QuotaExceededError real), fallo de reparación sin falso listo, conservación de caché ajena y reparación tras restablecer cuota; limpieza de JS obsoleto tras activación; verificación de SHA-256 de cada archivo y presupuesto de shell <1 MiB. CI usa checkout v7.0.1 y setup-node v7.2.0 fijados por SHA, action.yml runtime node24 comprobado, Node del proyecto sigue 22. deploy.yml sin cambios. CI 50248191670 aprobada. Las cuatro moderadas de build no se corrigen con npm audit fix --force por riesgo de romper compatibilidad; reevaluar con dependencias compatibles. No confundir cuota de prueba con almacenamiento físico.

Suite final 2.09: simula un mazo sin alemán mediante interceptación de red en contexto aislado, verifica mensaje y recuperación al cambiar idioma, apertura de tarjeta exacta del buscador y retorno a consulta, foco y estado aria-hidden, avance de reloj Chromium hasta vencimiento y fin de alarma, vibración simulada. Pendiente CI. Audio/vibración físicos, instalación y suspensión Android quedan 2.10/F5; no confundir con simulación.

CI 50248802943 falló por premisa de prueba obsoleta: todos los mazos disponibles tienen alemán en su primera tarjeta. Se utiliza fixture derivada de saludos con alemán omitido solo en memoria, interceptando petición en contexto sin SW (las suites PWA independientes cubren el SW real). Se retira interceptación antes del buscador. No se modifican mazos. Pendiente nueva CI.
