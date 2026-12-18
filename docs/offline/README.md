# Fluentia — Evolución offline y manos libres

Objetivo: aprendizaje de idiomas sin internet durante sesiones auditivas de hasta una hora; aprovechar Fluentia existente, sin crear otro proyecto. Priorizar descarga completa, voz local y mínima interacción. Pantalla bloqueada es objetivo sujeto a viabilidad técnica, no garantía.

Rama de trabajo: feature/offline-learning, creada desde main. No hacer merge ni publicar en producción sin autorización. Trabajar con commits pequeños, verificar cambios y actualizar este archivo al cerrar cada etapa. No guardar conversaciones personales ni secretos: repositorio público.

## Roadmap
| Fase | Estado | Alcance |
|---|---|---|
| 1 | Completada (estática) | [Auditoría técnica](phase-01-audit.md) |
| 2 | Planificada; sin implementación | [Plan PWA](phase-02-pwa-plan.md) |
| 3 | Pendiente | Descarga de todos los mazos e índices, inventario/versiones, progreso, integridad, cuota, reintentos y gestión |
| 4 | Pendiente | Motor TTS común, voces locales verificadas, selector y errores |
| 5 | Pendiente | Manos libres, secuencia, pausas, duración, repetición, prueba de bloqueo y alternativas |
| 6 | Pendiente | Recuperación activa, repetición espaciada, progreso local |
| 7 | Pendiente | Auditoría y validación integral física |

## Seguimiento de fase 2
- [ ] 2.01 Preparación: rama creada; falta compatibilidad y baseline.
- [ ] 2.02 Identidad PWA.
- [ ] 2.03 Integración.
- [ ] 2.04 Service Worker.
- [ ] 2.05 Instalación.
- [ ] 2.06 Conectividad.
- [ ] 2.07 Actualizaciones.
- [ ] 2.08 Pruebas.
- [ ] 2.09 Auditoría.
- [ ] 2.10 Cierre.
 
Último trabajo: rama y documentación inicial. No se han instalado dependencias, modificado código funcional, ejecutado pruebas ni abierto PR. Próxima acción: etapa 2.01, únicamente cuando el usuario autorice ejecución. Reutilizar rama existente. Verificar estado actual de GitHub y no asumir que esta instantánea sustituye al código. Actualizar checklist, evidencia de pruebas, decisiones, bloqueos y siguiente acción tras cada etapa; marcar manuales pendientes explícitamente. Si hay incompatibilidad relevante, documentar antes de cambiar arquitectura.

## Prompt para retomar en un chat nuevo

> Retomemos la evolución offline de Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning. Lee README.md, docs/offline/README.md, docs/offline/phase-01-audit.md y docs/offline/phase-02-pwa-plan.md en esa rama, verifica su estado y continúa desde la siguiente etapa pendiente según mi autorización. Conserva la arquitectura y la identidad visual, código compacto, sin redundancias, pruebas y auditoría al cierre de cada etapa. Actualiza el seguimiento con resultados reales, decisiones, pendientes y próxima acción. No hagas merge ni avances de fase sin autorización. Si únicamente solicito planeación, no modifiques código funcional. Responde en español con un resumen breve de cambios, verificaciones y bloqueos.

## Registro de decisiones
- D01: Mantener React/Vite/GitHub Pages; separar shell (F2), datos (F3) y TTS (F4).
- D02: Preferir injectManifest sujeto a compatibilidad verificada en 2.01.
- D03: Descarga inicial completa de JSON multilingües; tamaño observado 7.37 MB más recursos generados.
- D04: Actualización controlada; preservar preferencias y sesiones; scope y caches exclusivos.
- D05: Modo manos libres genérico; verificar audio con pantalla bloqueada físicamente antes de prometerlo.
