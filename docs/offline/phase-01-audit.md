# Fase 1 — Auditoría técnica

Estado: auditoría estática completada y revisada con evidencia de CI; remediación de seguridad completada en 2.01. No equivale a certificación offline.

## Inventario observado en main
- React 19, Vite 8, JavaScript, GitHub Pages bajo /fluentia-app/.
- Node 22 (README: >=22.13; verificar requisitos efectivos de Vite y dependencias).
- Dependencias de producción: react y react-dom.
- 112 módulos disponibles únicos (153 entradas de catálogo con file/available; 41 no disponibles), 112 JSON en public/data: A1 60, A2 45, B1 2, B2 5; 7,368,583 bytes (7.37 MB decimales), sin incluir índices, aplicación ni imágenes.
- Cinco idiomas objetivo: en, fr, it, pt, de; alemán aún parcial.
- CI: npm ci, lint, build. Despliegue desde main a gh-pages.

## Hallazgos y evidencia
| Archivo | Hallazgo | Acción |
|---|---|---|
| vite.config.js | base /fluentia-app/, sin plugin PWA | F2: respetar scope y base |
| public/, src/main.jsx | No manifiesto ni registro SW | F2: instalación y shell |
| src/App.jsx | fetch de mazos por BASE_URL; errores normales solo en consola | F2: error visible y reintento; F3: contenido |
| src/components/CardSearch.jsx | índices por idioma vía import.meta.glob y fetch | F3: inventariar assets generados y cachearlos |
| scripts/generate-card-search.mjs | genera cinco índices en prebuild/predev | F3: incluirlos en paquete versionado |
| src/components/StudyMode.jsx | localStorage fluentia:review-cards:v1; TTS por lang; onerror comparte fin; imágenes opcionales | F4: voces locales, errores y motor compartido |
| src/components/PracticeMode.jsx | TTS duplicado, reproducción automática con temporizador | F4: centralizar |
| src/App.jsx, Home.jsx | preferencias e idioma en localStorage, navegación en sessionStorage | conservar claves y tolerar almacenamiento no disponible |
| StudyTimer.jsx, utils/studyTimer.js | plazo absoluto, visibilitychange, Web Audio y vibración | conservar; probar suspensión y alarmas |
| eslint.config.js | globals.browser | F2: override SW |
| .github/workflows/ci.yml, deploy.yml | validación y publicación existentes | ampliar pruebas sin alterar innecesariamente despliegue |

## Conclusiones
Arquitectura favorable: no reescribir. Los datos y lógica de estudio son locales una vez cargados. Separar shell, contenido y preferencias. Descargar todos los mazos inicialmente (son pequeños y multilingües); no duplicar JSON por idioma. Cache Storage para recursos; conservar localStorage existente. No hay garantía de persistencia indefinida ni de TTS offline por declarar lang.

## Riesgos y límites
- No se inspeccionaron exhaustivamente todos los image_url ni se ejecutó build; inventariar referencias externas antes de certificar offline completo.
- Tamaño de referencia medido en CI: cinco índices 5.123 MB, mazos 7.369 MB; total educativo aproximado 12.49 MB decimales sin imágenes. JS 307.30 kB, CSS 19.88 kB, HTML 0.50 kB, más iconos. Medir tamaño exacto del paquete PWA tras build; compresión de transferencia no equivale a cuota de almacenamiento.
- Android puede suspender síntesis, temporizadores o reproducción con pantalla bloqueada. Validar en dispositivo real; PWA no implica audio de fondo garantizado.
- Cachés compartidas por origen con otros proyectos; scope y nombres estrictamente propios.
- GitHub Pages puede retirar assets antiguos; gestionar versiones coherentes.
- No se ejecutaron pruebas físicas ni de navegador durante auditoría. CI sí verificó baseline y resolución PWA posteriormente; ver seguimiento.

## Revisión transversal con fase 2
- CardSearch ya implementa errores, reintentos, descarte de navegación y caché de promesas en memoria; adaptar mensajes y preservar lógica, no duplicarla. Sus índices se emiten con ?url&no-inline: assets/{en,fr,it,pt,de}-HASH.json; excluirlos explícitamente del shell.
- App.jsx lee JSON de preferencias sin try/catch y accede directamente a speechSynthesis; una preferencia corrupta, almacenamiento bloqueado o API ausente puede impedir el arranque. Proteger lecturas/escrituras y llamadas básicas en F2 sin adelantar motor TTS de F4.
- StudyTimer mantiene isRunning/isRinging internamente; App no conoce su actividad. Exponer estado ocupado al coordinador PWA y considerar alarmas, sesiones y solicitudes pendientes. No asumir que plazo absoluto garantiza alarma con pantalla bloqueada.
- En F3 los índices con hash y los mazos sin hash deben pertenecer a una misma versión de contenido; evitar mezcla entre catálogo, datos e índices. Confirmar archivos esperados e integridad, conservar versión completa anterior hasta commit de metadatos y calcular espacio para coexistencia temporal.
- Inventario de referencias de imagen y otros recursos externos sigue pendiente; automatizar en build, no declarar contenido completo hasta verificar.
- En F4 incluir voz española además de cinco idiomas objetivo para traducciones y ejemplos; localService es indicio, no prueba de audio offline. F5 validar tempranamente bloqueo, interrupciones Bluetooth, llamadas y retorno de audio; alternativa inicial pantalla encendida con ahorro y controles simples si no funciona bloqueada.
- Seguridad: CI 50238725038 confirma Vite 8.3.4 y plugin PWA 2.0.0/Workbox 7.4.1 instalables; baseline 7 alertas (4 moderadas, 1 alta, 2 críticas); candidato 10 (7 moderadas, 1 alta, 2 críticas). No inferir identidad de alertas baseline solo por recuento. Requiere auditoría comparativa y remediación antes de cerrar 2.01. Ver logs y seguimiento.

## Cierre de seguridad 2.01
Baseline corregido y aplicado en b4527501218bb81aca0a23859bc71f3565c2075d; Vite 8.4.4. CI 50240323997 validó npm ci, lint, build y auditoría sin alertas. Candidato PWA conserva cuatro alertas moderadas de build documentadas en el seguimiento; ninguna alta/crítica ni de producción. Revalidar en 2.03.
