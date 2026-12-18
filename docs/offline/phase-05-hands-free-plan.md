# Fase 5 — Aprendizaje manos libres

Estado: preparada; implementación pendiente. Baseline técnica F4 decb6c0, CI push 50369490360 y PR 50369495407 aprobadas. Android físico y deuda focalizada F3 pendientes.

## Etapas propuestas

| Etapa | Entregable |
|---|---|
| 5.01 | Inventario de modos, temporizador, motor TTS y ciclo de vida; definir contrato y criterios antes de código. |
| 5.02 | Sesión opcional con secuencia de audio y pausas configurables, reutilizando motor TTS y contenido existente. |
| 5.03 | Controles iniciar, pausar, continuar y detener; duración hasta una hora, cancelación y fin seguro. |
| 5.04 | Integración y aislamiento: fallo de audio o sesión no bloquea Flashcards, Práctica ni web online. |
| 5.05 | Visibilidad, suspensión, bloqueo, llamadas y Bluetooth: investigar límites, recuperar sin avance obsoleto; alternativa pantalla encendida si procede. |
| 5.06 | Validación acumulativa, regresiones F1–F4, recuperación web y protocolo Android; cierre técnico con CI push/PR. |

## Criterios

Una sola base de código. No exigir instalación, descarga, almacenamiento persistente ni voces para estudio web textual con conexión. Mantener selección explícita de voces locales, sin fallback remoto silencioso. No prometer audio con pantalla bloqueada ni continuidad en segundo plano sin evidencia física. Conservar progreso y preferencias; no borrar datos de estudio al reparar caché. Sin nuevas dependencias salvo necesidad demostrada. No modificar mazos, catálogo, despliegue ni main. F6 conserva pedagogía y progreso; F7 auditoría integral de continuidad web y validación física. Ver [requisito transversal](README.md#requisito-transversal-continuidad-web).

Pruebas acumulativas al cierre, no por etapa; auditorías intermedias a solicitud. Resolver solo bloqueos. No merge ni publicación.

Siguiente: 5.01, validar contrato contra implementación real antes de desarrollar.
