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
- [ ] 2.01 Preparación: rama y baseline confirmados; compatibilidad declarada confirmada; resolución npm y auditoría de dependencias pendientes.
- [ ] 2.02 Identidad PWA.
- [ ] 2.03 Integración.
- [ ] 2.04 Service Worker.
- [ ] 2.05 Instalación.
- [ ] 2.06 Conectividad.
- [ ] 2.07 Actualizaciones.
- [ ] 2.08 Pruebas.
- [ ] 2.09 Auditoría.
- [ ] 2.10 Cierre.
 
Último trabajo: comprobación de rama, baseline histórico y compatibilidad declarada (2.01 parcial). No se han instalado dependencias, modificado código funcional ni abierto PR. Próxima acción: completar 2.01 con resolución npm y auditoría en entorno Node 22.13+ antes de 2.02. Reutilizar rama existente. Verificar estado actual de GitHub y no asumir que esta instantánea sustituye al código. Actualizar checklist, evidencia de pruebas, decisiones, bloqueos y siguiente acción tras cada etapa; marcar manuales pendientes explícitamente. Si hay incompatibilidad relevante, documentar antes de cambiar arquitectura.

## Prompt para retomar en un chat nuevo

> Retomemos la evolución offline de Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning. Lee README.md, docs/offline/README.md, docs/offline/phase-01-audit.md y docs/offline/phase-02-pwa-plan.md en esa rama, verifica su estado y continúa desde la siguiente etapa pendiente según mi autorización. Conserva la arquitectura y la identidad visual, código compacto, sin redundancias, pruebas y auditoría al cierre de cada etapa. Actualiza el seguimiento con resultados reales, decisiones, pendientes y próxima acción. No hagas merge ni avances de fase sin autorización. Si únicamente solicito planeación, no modifiques código funcional. Responde en español con un resumen breve de cambios, verificaciones y bloqueos.

## Registro de decisiones
- D01: Mantener React/Vite/GitHub Pages; separar shell (F2), datos (F3) y TTS (F4).
- D02: Preferir injectManifest sujeto a compatibilidad verificada en 2.01.
- D03: Descarga inicial completa de JSON multilingües; tamaño observado 7.37 MB más recursos generados.
- D04: Actualización controlada; preservar preferencias y sesiones; scope y caches exclusivos.
- D05: Modo manos libres genérico; verificar audio con pantalla bloqueada físicamente antes de prometerlo.

## Evidencia 2.01
- Base main: 5a8092730e009feb386ea3bd61c75cc221080144; comparación inicial: 3 commits documentales, 0 detrás.
- Baseline del mismo commit: https://github.com/JesusRiddle/fluentia-app/actions/runs/46071051591; npm ci, lint, build y publicación exitosos según pasos de Actions. No se volvió a ejecutar en esta sesión; código de rama idéntico a main.
- Lockfile: Vite 8.3.4, plugin React 6.1.2, React 19.3.0, ESLint 10.12.0. Node 22.13+ por ESLint; mantener Node 22 en CI.
- Candidato: vite-plugin-pwa 2.0.0, soporte Vite 8 desde 1.3.0; Workbox 7.4.1 como candidato, confirmar metadatos de la versión publicada y módulos importados antes de instalar. Fuentes: https://github.com/vite-pwa/vite-plugin-pwa/releases y https://github.com/vite-pwa/vite-plugin-pwa/blob/main/package.json .
- Pendiente: npm view de versiones/engines/peerDependencies, resolver lockfile y comprobar npm ci, lint, build y npm audit en entorno con acceso al registro. No usar --force ni --legacy-peer-deps. No se obtuvo acceso al registro npm mediante consulta web; no afirmar instalación o auditoría de vulnerabilidades exitosa. Mantener 2.01 abierta hasta disponer de evidencia.
