# Fase 1 — Auditoría técnica

Estado: completada como auditoría estática; pruebas físicas y comprobaciones pendientes se indican abajo.

## Inventario observado en main
- React 19, Vite 8, JavaScript, GitHub Pages bajo /fluentia-app/.
- Node 22 (README: >=22.13; verificar requisitos efectivos de Vite y dependencias).
- Dependencias de producción: react y react-dom.
- 112 JSON en public/data: A1 60, A2 45, B1 2, B2 5; 7,368,583 bytes (7.37 MB decimales), sin incluir índices, aplicación ni imágenes.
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
- Tamaño final del paquete pendiente de medir en dist, incluidos índices y assets.
- Android puede suspender síntesis, temporizadores o reproducción con pantalla bloqueada. Validar en dispositivo real; PWA no implica audio de fondo garantizado.
- Cachés compartidas por origen con otros proyectos; scope y nombres estrictamente propios.
- GitHub Pages puede retirar assets antiguos; gestionar versiones coherentes.
- No se ejecutaron pruebas físicas, de navegador ni cambios de código durante auditoría.
