# Fluentia — Mantenimiento y evolución PWA

La migración a PWA está publicada. Una sola aplicación y base de código: web online de respaldo e instalación opcional, descarga explícita y estudio offline. Objetivo: una hora en caminadora sin internet, con audífonos, evocación, ejemplos y repaso prioritario sin tocar la pantalla entre tarjetas. Manos libres sirve también fuera de la caminadora.

## Referencias vigentes

Se conservan los nombres de archivo históricos para mantener enlaces, no como planes abiertos de migración.

| Documento | Responsabilidad |
|---|---|
| [Arquitectura](phase-01-audit.md) | Capas, identidad, temporizador y tecnología |
| [PWA y actualizaciones](phase-02-pwa-plan.md) | Instalación, shell, ciclo de actualización |
| [Contenido: operación y regresiones](phase-03-content-plan.md) | Descarga, integridad y recuperación |
| [Contrato de contenido](phase-03-content-contract.md) | Descriptor, protocolos, almacenamiento |
| [Voz local](phase-04-tts-plan.md) | TTS común y diagnóstico |
| [Manos libres](phase-05-hands-free-plan.md) | Sesión, voz, plazo, interrupciones |
| [Aprendizaje](phase-06-learning-plan.md) | Evidencia, selección, persistencia y checkpoints |
| [Validación integral, publicación y rollback](phase-07-acceptance-plan.md) | Puertas de calidad y pruebas físicas |
| [P01–P10](phase-02-android-validation.md) · [C01–C12](phase-03-android-validation.md) | Protocolos físicos de shell y contenido |
| [Guía editorial](../../GUIA_EDITORIAL.md) | Reglas lingüísticas, pedagógicas y de datos |

## Reglas transversales

- Flashcards y Práctica son independientes de Manos libres. Ningún requisito de instalación, SW, IDB o voz puede bloquear el estudio textual online. No depender de servicios remotos de voz ni usar fallback remoto silencioso.
- Separar shell, contenido, voz, preferencias y progreso; reparar/eliminar únicamente recursos propios exactos. Identidades estables y actualizaciones no destructivas.
- Ajustes: conexión, shell, contenido, instalación, actualizaciones y voces; gestión de contenido desde temas y consulta durante estudio. Ajustes presenta secciones compactas, con controles táctiles de al menos 44 px y desplazamiento interno si la pantalla o los estados ampliados lo requieren. Cerrar Ajustes (botón, Escape o toque exterior) no cancela una descarga; durante la activación de actualización no se puede cerrar. No confundir shell listo, contenido listo y voz local detectada.
- Mensajes breves y accionables; errores recuperables, confirmación destructiva roja con foco en «Conservar», navegación inferior fija de Flashcards y Práctica. Mantener accesibilidad y alternativa textual.
- KISS: cambios pequeños, sin duplicar lógica ni añadir dependencias innecesarias. No modificar mazos, catálogo ni despliegue en un lote ajeno a ellos. No guardar secretos ni datos personales.

## Estado de referencia

Al 20/12/2026: [PR #56](https://github.com/JesusRiddle/fluentia-app/pull/56) integrado; el [deploy de main](https://github.com/JesusRiddle/fluentia-app/actions/runs/50679542621) y [Pages](https://github.com/JesusRiddle/fluentia-app/actions/runs/50679588184) completados correctamente (fuente `0f2e868`). CI previa de [migración](https://github.com/JesusRiddle/fluentia-app/actions/runs/50676902474) y [navegación](https://github.com/JesusRiddle/fluentia-app/actions/runs/50679271154) aprobada para sus respectivos SHA, no para cambios posteriores. Git y PR conservan el historial de fases y evidencias.

Instalación, reconexión, descarga, persistencia y audio italiano sin red se reportaron durante la aceptación del candidato anterior; no extrapolar a toda compilación o dispositivo. **Pendientes físicos:** protocolos restantes, sesión real de 60 minutos sin USB ni internet, audio por idioma, interrupciones y accesibilidad. No certificar objetivo original, pantalla bloqueada, WCAG, memoria ni persistencia permanente por simulación.

## Flujo de mantenimiento

1. Verificar acceso GitHub, HEAD, comparación con main, PR y Actions pendientes. Acumular cada lote en una rama de trabajo desde main; no reabrir ramas de migración, alterar main, merge ni publicar sin autorización.
2. Contrastar contrato/implementación, corregir bloqueos reales y actualizar solo referencias afectadas. Reservar suites manuales y validación acumulativa para el cierre del lote.
3. CI (`.github/workflows/ci.yml`) valida PR hacia main y permite ejecución manual sobre la rama elegida. No ejecuta por push directo: acumular cambios sin abrir PR hasta el cierre del lote; si hay PR abierto, GitHub valida sus actualizaciones. No asumir verde sin comprobar el SHA.
4. Al cierre, incrementar versión de `package.json` y raíz del lockfile en conjunto, añadir una lista breve de cambios visibles y reales a [release-notes.json](../../src/pwa/release-notes.json) y conservar entradas anteriores (patch: corrección; minor: funcionalidad compatible; major: cambio incompatible). Ejecutar/verificar [validación integral](phase-07-acceptance-plan.md), fijar SHA y evidencia e informar fallos y pendientes. El workflow de deploy se dispara por push a main o manualmente: no activarlo durante el lote. Publicar solo con autorización expresa. La versión 1.0.0 inicia el mantenimiento; la aceptación física de 60 minutos permanece pendiente hasta que se ejecute y registre.

## Riesgos que se mantienen

- Evicción/cuota real del dispositivo, suspensión de clientes y carrera posterior al último censo de ventanas en limpieza/actualización. localStorage no ofrece transacciones entre pestañas.
- Reloj local incorrecto, equivalencias semánticas no detectadas, voz dependiente del motor/dispositivo y pérdida de datos al borrar almacenamiento del sitio. Sin sincronización entre dispositivos.
- La auditoría anterior detectó cuatro vulnerabilidades moderadas de build (GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4), ninguna de producción en esa baseline. Reevaluar al cambiar dependencias; no usar `npm audit fix --force`. No presentar esa evidencia histórica como escaneo actual.
