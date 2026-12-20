# Fluentia — Desarrollo offline

Objetivo principal: estudiar durante una hora en la caminadora sin internet, desde el teléfono y con audífonos, sin mirar ni tocar la pantalla continuamente. Manos libres es un modo de uso general, no exclusivo de la caminadora. Preparar todo el contenido y las voces locales antes de salir de la red; favorecer evocación activa, repetición, ejemplos y repaso de lo difícil, no solo escucha pasiva. La pantalla bloqueada no está certificada.

Rama: `feature/offline-learning` · [PR #56 en borrador](https://github.com/JesusRiddle/fluentia-app/pull/56) · Base main: `5a8092730e009feb386ea3bd61c75cc221080144`.

## Estado y siguiente acción

| Fase | Avance | Referencia |
|---|---|---|
| 1 — Auditoría técnica | 100% | [Arquitectura y baseline](phase-01-audit.md) |
| 2 — PWA | 9/10 (90%); 2.10 física en curso | [Plan y aceptación](phase-02-pwa-plan.md) |
| 3 — Contenido descargable | 9/9 (100% técnico) | [Plan](phase-03-content-plan.md) · [Contrato](phase-03-content-contract.md) |
| 4 — TTS y voces locales | 9/9 (100% técnico) | [Plan](phase-04-tts-plan.md) |
| 5 — Manos libres | 6/6 (100% técnico) | [Plan](phase-05-hands-free-plan.md) |
| 6 — Aprendizaje y progreso | 7/7 (100% técnico) | [Plan F6](phase-06-learning-plan.md) |
| 7 — Auditoría integral | 6/8 aprobadas; aceptación física en curso | [Plan y aceptación F7](phase-07-acceptance-plan.md) |

**F6 cerrada técnicamente**, incluida auditoría ampliada `7a255f1` con CI push y PR aprobados. F7: 7.01–7.06 aprobadas en `dd6af87`; auditoría posterior aprobada en `3e96210`. 7.07 reanudada: instalación, reconexión, descarga, persistencia y audio italiano offline comprobados por el usuario sobre ese candidato. Mejoras visuales posteriores requieren CI y validación física de su nueva compilación; 7.08 condicionada a aceptación integral. El PR #56 conserva evidencia y SHA por compilación. Los porcentajes de fases previas son técnicos.

## Requisito transversal: continuidad web

- Una aplicación y base de código. Instalación, Service Worker, descarga, almacenamiento local, voces y manos libres son opcionales; su fallo no debe impedir el estudio web textual online.
- Flashcards y Práctica independientes de Manos libres. Sin dependencia de servicios remotos de voz ni fallback remoto silencioso.
- Separar shell, contenido, voz, preferencias y progreso. Reparar o eliminar recursos offline sin borrar datos de estudio ni cachés ajenas.
- Ajustes (engranaje): conectividad, contenido, instalación, actualizaciones y voz; no cancelar descarga al cerrar el diálogo. Gestión de contenido desde temas y consulta de estado durante el estudio; alertas de estudio visibles. Avisos breves y contextuales, con acciones de descarga, reparación y actualización cuando corresponda. Detectar una voz local no certifica el audio offline. Flashcards y Práctica comparten navegación inferior fija.
- Mantener compatibilidad de versiones, actualizaciones naturales o explícitas mediante «Actualizar ahora» (solo en temas, sin temporizador, sin operación de contenido y con una sola ventana; recarga tras cambio de controlador), errores recuperables y alternativas textuales. Mantener confirmación de borrado con foco inicial en Conservar y acción destructiva roja. No prometer permanencia de almacenamiento ni audio con pantalla bloqueada.
- KISS: cambios pequeños, reutilizar módulos, dependencias solo si son indispensables. Verificar conexión GitHub, HEAD y Actions pendientes; resolver bloqueos reales; suites acumulativas al cierre de fase o auditoría solicitada.
- No modificar mazos, catálogo, despliegue ni main; no merge ni publicación sin autorización. No guardar secretos ni datos personales.

## Evidencia técnica consolidada

| Cierre | Commit | CI |
|---|---|---|
| F2 2.09 | `7de3cbb` | [CI](https://github.com/JesusRiddle/fluentia-app/actions/runs/50249198486) |
| F3 3.09 | `c824a1e` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50355885184) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50355896012) |
| F4 4.09 | `decb6c0` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50369490360) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50369495407) |
| F5 5.06 | `cc0205f` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50380564362) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50380572147) |
| Auditoría F1–F5 | `69cc574` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50393659612) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50393668859) |
| F6 6.07 | `60a3638` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50409828653) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50409836947) |
| Auditoría ampliada F6 | `7a255f1` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50424706565) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50424710789) |
| F7 7.03 | `f1c309a` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50426563276) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50426567395) |
| F7 7.04 | `b7d141a` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50435383618) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50435387565) |
| F7 7.05 | `063d74f` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50435752951) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50435757747) |
| F7 7.06 | `dd6af87` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50441308815) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50441313236) |
| Registro documental auditado | `f94db70` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50394093298) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50394099783) |

Auditoría transversal del 18/12/2026: lint/build, unidades TTS/manos libres, integridad/identidad/búsqueda y trece suites Chromium aprobadas. Shell 551,813 bytes de 1 MiB; 4 vulnerabilidades moderadas de desarrollo, cero altas/críticas y cero en producción. Correcciones: acceso online ante descriptor dañado, lectura/cancelación ante locks, comprobación de ventanas en limpieza, guardas de estado shell, conservación de marcas entre pestañas y controles Manos libres. Sin cambios editoriales en mazos, catálogo, dependencias ni despliegue. Evidencia histórica adicional en Git; no mantener cronologías de commits por etapa en las guías.

Cierre F6 18/12/2026: 3 unidades, lint/build, integridad, identidad, seguridad y 14 regresiones Chromium en verde. Shell 576 042 bytes de 1 MiB; 0 errores y 2 advertencias lint de contadores de generación; 4 moderadas de desarrollo, 0 vulnerabilidades de producción. El timeout de la segunda ronda era del selector de prueba, no del motor; corrección mínima sin cambios de producción.

## Pendientes que se conservan

- Android físico: [F2 P01–P10](phase-02-android-validation.md), [F3 C01–C12](phase-03-android-validation.md), [F4 audio](phase-04-tts-plan.md#protocolo-android-físico-diferido) y [F5 manos libres](phase-05-hands-free-plan.md#validación-física-diferida). Validar instalación, standalone, cierre/reapertura, cuota real, llamadas, Bluetooth, bloqueo, alarmas y accesibilidad física; no equiparar Chromium simulado con dispositivo.
- F3: los casos de cancelación en espera de lectores y apertura de otra ventana mientras espera limpieza se corrigieron y probaron en 69cc574. Subsiste la ventana de carrera posterior al último censo de clientes y suspensión de clientes. localStorage no ofrece transacciones entre pestañas; no prometer sincronización perfecta.
- Seguridad: cuatro moderadas de build relacionadas con glob/minimatch/Workbox/vite-plugin-pwa (GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). No aplicar `npm audit fix --force`; reevaluar alertas al cambiar dependencias. No certificar WCAG ni licencias legales por CI.
- F6: recuperación desde interfaz y fallo inducido de cuota de progreso cubiertos en CI F7; cuota física y sesión real de 60 min pendientes. No certificar dominio, persistencia permanente, equivalencia semántica ni audio con pantalla bloqueada.
- F7: ejecutar el [plan de aceptación integral](phase-07-acceptance-plan.md). Publicar únicamente con evidencia y autorización.

## Aceptación del objetivo original (pendiente)

1. Preparar todos los mazos e índices y las voces de español/idioma objetivo con conexión; instalar si se desea. Confirmar disponibilidad antes de salir.
2. Sin Wi-Fi, datos móviles ni servidor por USB, cerrar y reabrir; acceder a un mazo no visitado, buscar, estudiar y empezar una sesión manos libres de 60 minutos con audífonos. La sesión debe ofrecer material suficiente y repaso automático sin exigir toques entre tarjetas; F6 implementó rondas para evitar el fin anticipado de secuencias cortas; comprobarlo físicamente.
3. Verificar audio audible local, pausas de evocación, traducciones, ejemplos opcionales, repetición y selección de vocabulario nuevo/difícil; conservar el progreso verificable al volver. Probar primero en reposo y solo después en el uso real, sin manipular el teléfono mientras se camina.
4. La alternativa con pantalla encendida es válida si el bloqueo no funciona; medir interrupciones, duración real y necesidad de interacción. Si no puede completar el escenario, registrar limitación/fallo y resolver antes de declarar satisfecho el objetivo. Mantener Flashcards y Práctica operativas.

## Prompt para retomar

> Retoma Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning, PR #56 en borrador. Lee README.md, GUIA_EDITORIAL.md, docs/offline/README.md y phase-07-acceptance-plan.md; consulta los contratos F1–F6 según el caso. Verifica conexión GitHub, HEAD y Actions pendientes. F1–F6 aprobadas técnicamente; F7 en curso, sigue la próxima etapa documentada. Aplica KISS, corrige únicamente bloqueos y reserva las suites manuales acumulativas para el cierre técnico. Conserva una sola web/PWA, acceso textual online independiente de capacidades offline/voz, Flashcards y Práctica independientes de Manos libres, identidad, progreso y preferencias, recuperación selectiva y el objetivo original de una hora sin conexión. Android físico pendiente de ejecución por el usuario; no inventar evidencia ni certificar pantalla bloqueada. Mantén guías y PR actualizados. No modificar mazos, catálogo, despliegue ni main; no merge ni publicación sin autorización.
