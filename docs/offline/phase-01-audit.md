# Fase 1 — Auditoría técnica

Estado: completada y reauditable. Esta revisión separa inventario original, cambios confirmados y riesgos abiertos; no certifica todo el producto offline.

## Inventario de referencia
- main: 5a8092730e009feb386ea3bd61c75cc221080144. Comparación con rama al cierre de 2.04: 0 commits detrás; sin cambios a mazos ni catálogo.
- React 19.3.0, Vite 8.4.4 en rama (original 8.3.4), JavaScript, Node 22 >=22.13, GitHub Pages bajo /fluentia-app/. Dependencias de producción: react y react-dom.
- 153 entradas de catálogo con file/available: 112 módulos disponibles únicos, 41 pendientes. JSON: A1 60, A2 45, B1 2, B2 5. Mazos 7,368,583 bytes; cinco índices generados ~5.123 MB; paquete educativo de referencia ~12.49 MB decimales, sin imágenes ni shell.
- Idiomas objetivo en/fr/it/pt/de; alemán parcial. Voz española también necesaria.
- Shell compilado de 2.04: 9 entradas, 466.15 KiB (no equivale a cuota final). Inventario actualizado en [seguimiento](README.md).

## Hallazgos y tratamiento
| Área | Estado actual | Siguiente acción |
|---|---|---|
| Identidad y base | Manifiesto, iconos y metadatos validados; scope propio | 2.05 UX instalación aprobada en CI; Android pendiente |
| Vite/Workbox | injectManifest y dependencias fijadas, CI aprobada | Mantener inventario y pruebas |
| SW | Shell aprobado; 2.06 verifica entradas de precache por mensaje al controlador | Verificar expulsión y coherencia documento/controlador; 2.07 actualizaciones |
| App.jsx | 2.06 añade mensajes, reintento y AbortController; reintento de mazo pasó CI inicial | Completar pruebas de carreras y navegación en 2.06/2.08 |
| Preferencias | 2.06 añade lectura/escritura protegida, validación de idioma/tema y guardas TTS | Confirmar pruebas de storage corrupto/denegado y TTS ausente |
| CardSearch | Índices ?url&no-inline, caché de promesas y manejo de errores/reintentos existente | 2.06 conservar lógica; F3 incluir índices versionados |
| StudyMode/PracticeMode | TTS duplicado, errores y avance automático; marcas en fluentia:review-cards:v1 | F4 motor común; F6 progreso |
| StudyTimer | Plazo absoluto, estado y alarma internos, Web Audio/vibración | 2.07 exponer estado ocupado; F5 probar suspensión |
| CI | Shell validado en Chromium con Playwright temporal | 2.08 fijar herramienta, ampliar pruebas; revisar Actions v4 |
| Seguridad | Baseline corregido; cuatro alertas moderadas de build, 0 altas/críticas/producción en CI 2.04 | Reevaluar al cambiar dependencias y en 2.09 |

## Conclusiones y riesgos abiertos
- No reescribir. Separar shell, contenido, voz y preferencias. Cache Storage para recursos, conservar claves de localStorage/sessionStorage; manejar cuota y expulsión.
- F3: descargar mazos multilingües una sola vez; incluir índices con hash y mazos sin hash en versión coherente con catálogo. Verificar inventario, integridad y disponibilidad antes de marcar descarga completa; conservar anterior hasta commit de metadatos. Medir coexistencia temporal y recursos externos (image_url aún no inspeccionados exhaustivamente).
- Workbox usa caché propia y activación natural; la prueba de caché ajena confirma conservación en primera instalación, no limpieza tras actualización. Verificar en 2.07. No prometer persistencia indefinida.
- CI 2.04 prueba recarga y reapertura de página en un contexto Chromium, query y exclusión de JSON. No prueba cierre completo del navegador, instalación física, navegación de todo catálogo ni recuperación tras expulsión; ampliar 2.08/2.10.
- F4: localService es indicio, verificar síntesis offline real para cada voz; no asumir que lang implica voz local. F5: Android puede suspender audio/temporizador; probar pantalla bloqueada, Bluetooth, llamadas y retorno. Alternativa de pantalla encendida.
- GitHub Pages puede retirar hashes antiguos. No activar actualizaciones forzadas hasta verificar coherencia de versiones y sesiones; gestionar cachés exclusivamente propias.
- Seguridad y evidencia de CI se mantienen en el [seguimiento](README.md), sin duplicar registros históricos.

Revisión 2.06: se implementaron guardas de almacenamiento y TTS, errores/reintentos y cancelación de mazos, y verificación de inventario del shell mediante SW. CI inicial 50243641554 aprobó compilación, seguridad, shell, instalación y reintento de mazo. Selector ambiguo detuvo la prueba del buscador y las posteriores; corregido, pendiente CI completa.

Riesgo adicional de actualización: un controlador con inventario válido no acredita que el documento y sus recursos correspondan al mismo build. Preferir activación natural, probar dos builds reales, clientes suspendidos y nuevas pestañas; no recargar durante estudio, alarma o temporizador. Mantener recuperación de caché expulsada como requisito abierto, no confundir detección con reparación.

Segunda CI 2.06 (50243994538) alcanzó la prueba de almacenamiento denegado y falló; persistía escritura directa del idioma en App.jsx. Corregida con helper existente; verificar nueva CI. Búsqueda, expulsión detectada y preferencias corruptas/TTS ausente ya superaron los pasos anteriores.

Cierre 2.06: CI 50244360994 aprobó conectividad, reintentos de mazo/índice, detección de expulsión, preferencias corruptas/denegadas y ausencia TTS. 2.07 elige activación natural sin recargas forzadas, aviso de espera y fallo; prueba dos builds pendiente. No se afirma recuperación de caché expulsada ni audio local.

Cierre 2.07: CI 50244842668 aprobó dos builds reales, fallo de instalación, espera, posposición, estudio/temporizador activos, dos clientes, activación natural, preferencias y caché ajena. Shell 474.39 KiB. En 2.08 se fija Playwright y se amplía cobertura; recuperación real de caché eliminada y suspensión física siguen abiertas.

CI candidata 2.08 (50245562925) exitosa: Chromium persistente, primera visita offline, error HTTP y carrera de mazo. Playwright 1.66.1 aprobado, aplicación permanente pendiente. Recuperación de caché expulsada y pruebas físicas siguen abiertas.
