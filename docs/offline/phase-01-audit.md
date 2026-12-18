# Fase 1 — Auditoría técnica

Estado: completada y reauditable; baseline histórica de 3.01 y revisión transversal F1–F5 registrada en el [seguimiento](README.md). [Plan F3](phase-03-content-plan.md) y [contrato](phase-03-content-contract.md) precisan el trabajo pendiente. La prueba física 2.10 se difiere por decisión del usuario; sigue siendo requisito de cierre definitivo e integración. Estado operativo y evidencias en [seguimiento](README.md). No certifica todo el producto offline.

## Inventario de referencia

- Base main 5a8092730e009feb386ea3bd61c75cc221080144; comparación al cierre 3.01: 51 commits adelante, 0 detrás, sin cambios de mazos, catálogo ni deploy.yml.
- React 19.3.0, Vite 8.4.4, Node 22 >=22.13; producción react/react-dom. GitHub Pages /fluentia-app/.
- Inventario real 3.01: 153 entradas de catálogo, 112 mazos disponibles únicos, 41 pendientes, 8,335 tarjetas; 117 payloads (7,368,583 bytes de mazos + 5,122,971 de índices). 310 rutas de imágenes opcionales ausentes; consultar [inventario reproducible](phase-03-content-contract.md) para desglose, IDs y cobertura.
- Idiomas en/fr/it/pt/de; todas las primeras tarjetas de mazos disponibles contienen alemán según CI 50248802943. La auditoría 3.01 verifica las 8,335 tarjetas en cada idioma. Voz española necesaria en F4.
- Shell baseline F2 (CI 50249198486), sin cambios en 3.01: 9 entradas, 486742 bytes (475.33 KiB), 46.4% del presupuesto de 1 MiB. No equivale a cuota final.

## Hallazgos y tratamiento

| Área | Estado verificado en CI | Riesgo o acción restante |
|---|---|---|
| Identidad e instalación | Manifiesto, iconos, alcance y eventos sintéticos | Android físico 2.10 |
| Vite/Workbox | injectManifest, dependencias fijadas, registro explícito y SHA-256 | Mantener reproducibilidad |
| SW | Shell offline, reinicio Chromium, reparación expulsión/corrupción, cuota y rechazo de versión incompatible | Timeout, suspensión, almacenamiento físico |
| App/Home/CardSearch | Errores/reintentos, cancelación obsoleta, HTTP 503, catálogo offline, apertura exacta desde buscador y retorno | Descriptor/correspondencia de versiones 3.02–3.04; carreras 3.07 |
| Preferencias | Storage corrupto/denegado, tema e idioma, TTS ausente, repaso persistente | Cuota y expulsión del dispositivo; conservar claves y separar IDB de contenido |
| Actualizaciones | Dos builds, espera/fallo/posposición, sesión y temporizador, dos clientes, limpieza de hashes y caché ajena | Clientes suspendidos; coherencia con datos F3 |
| StudyMode/PracticeMode | Cinco idiomas, teclado, marcas, filtro, pista, respuesta y avance; TTS simulado | Pronunciación física 2.10; F4 motor común/voces; F6 pedagogía |
| StudyTimer | Plazo absoluto, controles, vencimiento/fin alarma, vibración simulada | Alarma física 2.10 y suspensión F5 |
| Accesibilidad | Foco, teclado, aria-hidden, reducción movimiento, contraste mejorado | Revisión física/TalkBack; no certificación WCAG |
| CI | Playwright 1.66.1, nueve suites Chromium, Node24 de Actions fijadas por SHA, npm ci sin cambios | Mantener CI lectura y despliegue intacto |
| Seguridad | 4 moderadas de build conocidas, 0 altas/críticas/producción (CI 50249198486) | Reevaluar con versiones compatibles; no force |

## Riesgos y decisiones

- No reescribir. Separar shell, contenido, voz y preferencias. Conservar claves de localStorage/sessionStorage y cachés de otros proyectos. No prometer permanencia ante expulsión.
- Activación natural al cerrar clientes; sin skipWaiting ni recarga programática. SHA-256 permite reparar solo bytes de la versión activa. La prueba de dos builds no reproduce suspensión real ni toda carrera entre clientes. Timeout de instalación y recuperación bajo Android quedan para 2.10; no extrapolar desde CI.
- F3: 3.01 cerró inventario, imágenes y cobertura; 3.02 ancló descriptor al shell sin precachear payloads; 3.03–3.07 verifican respuestas, publican generación atómicamente mediante IDB, preservan versión anterior, evitan mezclar versiones verificadas y miden coexistencia/cuota. El contrato y las regresiones de transición en el plan F2 son la referencia; no duplicar implementación.
- F4: localService es indicio, comprobar síntesis offline real de español y cinco idiomas objetivo. F5: bloqueo, suspensión, llamadas, Bluetooth, retorno y alternativa pantalla encendida. F6: progreso pedagógico, no confundir marcas con repetición espaciada.
- F2 no certifica audio ni mazos offline. CI 2.09 valida comportamiento automatizado; instalación, standalone y pronunciación física requieren usuario/dispositivo en 2.10. Evidencias y punto de reanudación en [seguimiento](README.md).
