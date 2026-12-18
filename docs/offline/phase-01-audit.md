# Fase 1 — Auditoría técnica

Cerrada técnicamente. La [auditoría transversal](README.md#evidencia-técnica-consolidada) confirma la arquitectura; límites físicos y riesgos vigentes en el seguimiento.

## Arquitectura

| Capa | Responsabilidad |
|---|---|
| React/Vite | App, Home y tres modos de estudio; mazo e idioma compartidos. |
| PWA | Manifiesto estático, shell Workbox, actualizaciones y recuperación. |
| Contenido | Descriptor de build, descargas verificadas, Cache Storage e IndexedDB propios. |
| Voz | Motor TTS central con propietario y voces locales. |
| Datos de estudio | Preferencias y repasos locales separados de descargas; progreso pedagógico en F6. |

React 19.3.0, Vite 8.4.4, Node 22 >=22.13, ESLint 10.17.0, vite-plugin-pwa 2.0.0, Workbox 7.4.1, Playwright 1.66.1. Lockfile reproducible; CI permanente de lectura, Actions fijadas por SHA, sin credenciales persistentes. No usar --force ni --legacy-peer-deps.

## Baseline y criterios

- Producción GitHub Pages, scope `/fluentia-app/`; main no modificado. Inventario de recursos y cobertura en [contrato F3](phase-03-content-contract.md).
- Conservación de identidad de módulos/tarjetas, claves de preferencias, marcas, búsqueda, temporizador y aprendizaje. La posición de una tarjeta no representa dominio.
- Proteger storage corrupto/denegado, APIs no disponibles y solicitudes obsoletas. En audit F1–F5 se eliminó la escritura de marcas al montar; los cambios explícitos combinan el último valor disponible sin cambiar la clave.
- Reproducibilidad, lint, build, integridad, seguridad y regresiones automatizadas aprobadas; no certifican dispositivo, calidad lingüística, WCAG o licencias.

Ver [reglas transversales](README.md#requisito-transversal-continuidad-web).
