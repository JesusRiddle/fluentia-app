# Fase 1 — Auditoría técnica

Estado: completada y reauditable; actualizar esta referencia cuando cambie arquitectura o inventario. El estado operativo y las evidencias están en [seguimiento](README.md). No certifica el producto completo offline.

## Inventario de referencia

- Base main 5a8092730e009feb386ea3bd61c75cc221080144; comparación al cierre documental de 2.08 sin commits detrás ni cambios en mazos/catálogo.
- React 19.3.0, Vite 8.4.4, Node 22 >=22.13; dependencias de producción react/react-dom. GitHub Pages /fluentia-app/.
- 153 entradas de catálogo: 112 módulos disponibles únicos, 41 pendientes. A1 60, A2 45, B1 2, B2 5. JSON 7,368,583 bytes; cinco índices ~5.123 MB; total educativo de referencia ~12.49 MB decimales sin imágenes ni shell. Idiomas en/fr/it/pt/de; alemán parcial; voz española necesaria.
- Shell en CI 2.07: 9 entradas, 474.39 KiB. No equivale a cuota final. F3 debe recontar recursos y medir coexistencia de versiones.

## Hallazgos y tratamiento

| Área | Estado verificado | Pendiente |
|---|---|---|
| Identidad/instalación | Manifiesto, iconos, alcance y eventos sintéticos aprobados | Android físico 2.10 |
| Vite/Workbox | Dependencias fijadas, injectManifest, registro explícito | Mantener reproducibilidad |
| SW | Shell offline, inventario, aislamiento y reinicio Chromium aprobados | Cuota y fallos de reparación con versión incompatible |
| App/Home/CardSearch | Reintentos, cancelación obsoleta, HTTP 503, catálogo offline y recuperación índice/mazo probados | Regresiones adicionales, consistencia de datos F3 |
| Preferencias | Storage corrupto/denegado y TTS ausente aprobados; claves conservadas | Regresiones de tema e idioma |
| Actualizaciones | Dos builds reales; espera, posposición, fallo, sesión y temporizador activos, dos clientes y conservación de preferencias/repasos/caché ajena | Clientes suspendidos y escenarios físicos; coherencia futura con contenido |
| StudyMode/PracticeMode | TTS existente con guardas, marcas fluentia:review-cards:v1 | F4 motor común y voces; F6 progreso y pedagogía |
| StudyTimer | Plazo absoluto, alarma Web Audio/vibración; no recarga automática en 2.07 | F5 suspensión y alarma física |
| CI | Playwright 1.66.1 fijado y pruebas ampliadas aprobadas | CI permanente aprobada 50246671892 |
| Seguridad | 4 moderadas de build conocidas, 0 altas/críticas/producción | Reevaluación 2.09 |

## Riesgos y decisiones

- No reescribir. Separar shell, contenido, voz y preferencias. Mantener claves de localStorage/sessionStorage; no borrar cachés de otros proyectos. Manejar expulsión y cuota sin prometer persistencia indefinida.
- Workbox conserva versión activa hasta cierre natural de clientes. Sin skipWaiting ni recarga forzada. Verificar coherencia documento/controlador y hashes retirados; prueba 2.07 cubre dos builds y clientes activos, no suspensión del dispositivo.
- Verificar inventario no es reparación: 2.06 detecta caché ausente; recuperación efectiva aprobada en CI 50247267086. CI candidata 2.08 prueba reinicio de Chromium con perfil persistente, no cierre/reapertura Android.
- F3: descarga única de mazos multilingües; incluir índices con hash y mazos sin hash coherentes con catálogo. Validar inventario/integridad antes de marcar completo; conservar versión anterior hasta commit de metadatos. Medir cuota y recursos externos (image_url no inspeccionados exhaustivamente).
- F4: localService es indicio; comprobar síntesis offline real de cada voz, incluyendo español. F5: probar bloqueo, suspensión, llamadas, Bluetooth y retorno. Alternativa pantalla encendida.
- F2 no certifica audio ni mazos offline. Evidencias históricas y pendientes operativos en [seguimiento](README.md).

2.09 en curso: integridad SHA-256 y reparación explícita del shell implementadas; pendiente CI. No mezclar bytes de otra compilación ni recargar clientes.

CI 50247267086 aprobó reparación de shell expulsado/corrupto y recarga offline; 475.33 KiB. Nueva suite de aprendizaje y rechazo de versión incompatible pendientes de CI.

CI 50247788927 aprobó regresiones de cinco idiomas en saludos, teclado, repaso, práctica, tema, temporizador, responsive y rechazo de reparación incompatible. Se añade cuota real mediante CDP, limpieza de hashes obsoletos y presupuesto de shell; pendiente CI. Actions CI Node24 fijadas por SHA; no se modifica despliegue.

CI 50248191670 aprobó cuota real, recuperación, limpieza de hashes obsoletos, integridad de 486742 bytes de shell y Actions Node24 fijadas. Suite final de alemán parcial, buscador, foco y alarma pendiente CI; pruebas físicas no sustituidas.

Corrección de inventario: CI 50248802943 inspeccionó las primeras tarjetas de todos los mazos disponibles y encontró alemán en todas. Esto no certifica todas las traducciones de cada mazo. Se conserva prueba de idioma ausente con fixture, sin tocar contenido editorial.
