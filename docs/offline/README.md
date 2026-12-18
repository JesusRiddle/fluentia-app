# Fluentia — Desarrollo offline

Objetivo principal: estudiar durante una hora en la caminadora sin internet, desde el teléfono y con audífonos, sin mirar ni tocar la pantalla continuamente. Manos libres es un modo de uso general, no exclusivo de la caminadora. Preparar todo el contenido y las voces locales antes de salir de la red; favorecer evocación activa, repetición, ejemplos y repaso de lo difícil, no solo escucha pasiva. La pantalla bloqueada no está certificada.

Rama: `feature/offline-learning` · [PR #56 en borrador](https://github.com/JesusRiddle/fluentia-app/pull/56) · Base main: `5a8092730e009feb386ea3bd61c75cc221080144`.

## Estado y siguiente acción

| Fase | Avance | Referencia |
|---|---|---|
| 1 — Auditoría técnica | 100% | [Arquitectura y baseline](phase-01-audit.md) |
| 2 — PWA | 9/10 (90%); 2.10 física diferida | [Plan y aceptación](phase-02-pwa-plan.md) |
| 3 — Contenido descargable | 9/9 (100% técnico) | [Plan](phase-03-content-plan.md) · [Contrato](phase-03-content-contract.md) |
| 4 — TTS y voces locales | 9/9 (100% técnico) | [Plan](phase-04-tts-plan.md) |
| 5 — Manos libres | 6/6 (100% técnico) | [Plan](phase-05-hands-free-plan.md) |
| 6 — Aprendizaje y progreso | 6/7 (86%); auditoría 6.07 en curso | [Plan F6](phase-06-learning-plan.md) |
| 7 — Auditoría integral | Pendiente | Continuidad web, validación física acumulativa y preparación de publicación |

**En curso: 6.07**, auditoría técnica y suites acumulativas F1–F6. CI de 6.06 falló esperando ronda 2; diagnóstico de 6.07 confirmó reproducción hasta ronda 17, se corrigió el selector de regresión. Cierre sujeto a CI verde. 6.01–6.06: contrato, persistencia, recuperación activa, selección, reconocimiento separado y continuidad de Manos libres hasta el plazo, con recuperación explícita y fallback textual. No repetir auditorías completas ya aprobadas. F2–F5 no tienen certificación física; los porcentajes distinguen avance técnico de validación Android.

## Requisito transversal: continuidad web

- Una aplicación y base de código. Instalación, Service Worker, descarga, almacenamiento local, voces y manos libres son opcionales; su fallo no debe impedir el estudio web textual online.
- Flashcards y Práctica independientes de Manos libres. Sin dependencia de servicios remotos de voz ni fallback remoto silencioso.
- Separar shell, contenido, voz, preferencias y progreso. Reparar o eliminar recursos offline sin borrar datos de estudio ni cachés ajenas.
- Mantener compatibilidad de versiones, actualizaciones naturales, errores recuperables y alternativas textuales. No prometer permanencia de almacenamiento ni audio con pantalla bloqueada.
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
| Registro documental auditado | `f94db70` | [Push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50394093298) · [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50394099783) |

Auditoría transversal del 18/12/2026: lint/build, unidades TTS/manos libres, integridad/identidad/búsqueda y trece suites Chromium aprobadas. Shell 551,813 bytes de 1 MiB; 4 vulnerabilidades moderadas de desarrollo, cero altas/críticas y cero en producción. Correcciones: acceso online ante descriptor dañado, lectura/cancelación ante locks, comprobación de ventanas en limpieza, guardas de estado shell, conservación de marcas entre pestañas y controles Manos libres. Sin cambios editoriales en mazos, catálogo, dependencias ni despliegue. Evidencia histórica adicional en Git; no mantener cronologías de commits por etapa en las guías.

## Pendientes que se conservan

- Android físico: [F2 P01–P10](phase-02-android-validation.md), [F3 C01–C12](phase-03-android-validation.md), [F4 audio](phase-04-tts-plan.md#protocolo-android-físico-diferido) y [F5 manos libres](phase-05-hands-free-plan.md#validación-física-diferida). Validar instalación, standalone, cierre/reapertura, cuota real, llamadas, Bluetooth, bloqueo, alarmas y accesibilidad física; no equiparar Chromium simulado con dispositivo.
- F3: los casos de cancelación en espera de lectores y apertura de otra ventana mientras espera limpieza se corrigieron y probaron en 69cc574. Subsiste la ventana de carrera posterior al último censo de clientes y suspensión de clientes. localStorage no ofrece transacciones entre pestañas; no prometer sincronización perfecta.
- Seguridad: cuatro moderadas de build relacionadas con glob/minimatch/Workbox/vite-plugin-pwa (GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). No aplicar `npm audit fix --force`; reevaluar alertas al cambiar dependencias. No certificar WCAG ni licencias legales por CI.
- F7: comprobar web sin instalación/SW, caché corrupta, almacenamiento denegado, ausencia de voz y fallo de Manos libres, recuperación sin pérdida de progreso, rollback de producción y protocolos físicos. Publicar únicamente con evidencia y autorización.

## Aceptación del objetivo original (pendiente)

1. Preparar todos los mazos e índices y las voces de español/idioma objetivo con conexión; instalar si se desea. Confirmar disponibilidad antes de salir.
2. Sin Wi-Fi, datos móviles ni servidor por USB, cerrar y reabrir; acceder a un mazo no visitado, buscar, estudiar y empezar una sesión manos libres de 60 minutos con audífonos. La sesión debe ofrecer material suficiente y repaso automático sin exigir toques entre tarjetas; F6 debe resolver el fin anticipado de secuencias cortas.
3. Verificar audio audible local, pausas de evocación, traducciones, ejemplos opcionales, repetición y selección de vocabulario nuevo/difícil; conservar el progreso verificable al volver. Probar primero en reposo y solo después en el uso real, sin manipular el teléfono mientras se camina.
4. La alternativa con pantalla encendida es válida si el bloqueo no funciona; medir interrupciones, duración real y necesidad de interacción. Si no puede completar el escenario, registrar limitación/fallo y resolver antes de declarar satisfecho el objetivo. Mantener Flashcards y Práctica operativas.

## Prompt para retomar

> Retoma Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning, PR #56 en borrador. Lee README.md, GUIA_EDITORIAL.md y docs/offline/README.md, especialmente phase-06-learning-plan.md; consulta los contratos F1–F5 cuando corresponda. Verifica conexión GitHub, HEAD y Actions pendientes. Las fases 1–5 cuentan con aprobación técnica acumulativa; continúa desde 6.07 con la auditoría técnica y las suites acumulativas F1–F6; 6.01–6.06 implementadas. Aplica KISS, implementa por etapas, corrige únicamente bloqueos y reserva las suites acumulativas para el cierre de F6. Conserva una sola web/PWA, alternativa textual, Flashcards y Práctica independientes de Manos libres, progreso y preferencias, recuperación selectiva y acceso online ante fallos offline. Respeta el modelo pedagógico y la persistencia de 6.01; no confundas exposición, posición o pista con dominio. Android físico continúa diferido y los riesgos residuales constan en el seguimiento. Mantén guías, PR y avance actualizados. No modificar mazos, catálogo, despliegue ni main; no merge, publicación ni adelantar F7.
