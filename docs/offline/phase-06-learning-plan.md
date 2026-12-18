# Fase 6 — Recuperación activa, repetición espaciada y progreso

Estado: preparada, sin iniciar (0%). Baseline técnica: [F1–F5 aprobadas](README.md#evidencia-técnica-consolidada). Aplican las [reglas transversales](README.md#requisito-transversal-continuidad-web) y la [guía editorial](../../GUIA_EDITORIAL.md). Este plan define alcance y criterios; el algoritmo y la persistencia se deciden en 6.01, no se anticipa código.

## Objetivo

Que Fluentia ayude a recordar lo aprendido, vuelva a presentar lo que necesita repaso y muestre progreso comprensible, tanto online como con contenido descargado. Priorizar recuperación activa antes de revelar una respuesta y distinguir experiencia de audio de evaluación real. Mantener el objetivo de una hora de estudio manos libres sin conexión, con audífonos: vocabulario nuevo y repaso de palabras difíciles, sin exigir interacción entre tarjetas.

## Etapas propuestas

| ID | Entregable y criterio de salida |
|---|---|
| 6.01 | Inventario y contrato: revisar flujos/estado actuales, identidad estable, evidencia de recuerdo, casos de ayuda y ambigüedad, política de intervalos, persistencia, selección de sesiones de vocabulario/repaso y continuidad hasta el plazo (incluidos mazos cortos y ausencia de pendientes). Resolver decisiones que afecten pedagogía o datos antes de código. |
| 6.02 | Modelo de progreso y almacenamiento local versionado: conservar marcas/preferencias existentes, tolerar corrupción, indisponibilidad y concurrencia; no vincular datos a cache/contentId ni perderlos al actualizar. |
| 6.03 | Recuperación activa en flujos existentes: intento antes de revelar, registrar resultado significativo; preservar texto y elección por gesto, no penalizar ausencia de audio. |
| 6.04 | Repetición espaciada: selección de pendientes y próxima revisión según algoritmo simple y determinista; priorizar palabras difíciles según evidencia, distinguir nuevas/aprendidas/pendientes sin categorías engañosas. |
| 6.05 | Práctica: resolver distractores ambiguos sin alterar traducciones, manejar pocos candidatos y no contar aciertos asistidos como recuerdo independiente. Conservar funcionamiento textual e independencia de Manos libres. |
| 6.06 | Presentación y navegación de progreso/repaso: métricas útiles, sesiones de vocabulario/repaso recuperables y continuación manos libres según contrato, feedback claro, UX compacta y compatible con los tres modos. |
| 6.07 | Auditoría final y CI acumulativa F1–F6: unidad, integración, regresiones Chromium, lint/build, integridad, seguridad, actualización, persistencia y recuperación. Guías/PR sincronizados. |

## Invariantes y aceptación

- Identidad por módulo/tarjeta/idioma: usar IDs permanentes del catálogo y tarjeta, no posición, título cosmético ni contentId como identidad pedagógica. Evaluar compatibilidad con clave histórica de marcas basada en level/module/idioma; no migrar destructivamente.
- Reutilizar modos existentes y un único motor TTS. Manos libres puede ofrecer evocación, pero escuchar, avanzar o pasar tiempo no acredita dominio. No exigir audio, instalación, descarga ni storage persistente para estudiar online.
- La secuencia finita actual puede acabar antes de 60 min: definir en 6.01 una política sencilla de repetición/selección compatible con el plazo, sin intervención obligatoria ni bucles de error. No atribuir aciertos por escuchar; la autoevaluación explícita, si se ofrece, no debe ser imprescindible para continuar el audio.
- Definir evidencia explícita de recuerdo, respuesta incorrecta, pista, revelación y reintento; evitar puntuaciones infladas, distractores indistinguibles, progreso por posición o supuesta fluidez por exposición.
- Persistencia separada del contenido offline; no guardar datos personales en repo ni requerir servidor/cuenta nueva. Manejar fechas, reintentos, reanudación y simultaneidad sin doble contabilización; si no se puede persistir, estudio disponible y aviso honesto, sin prometer sincronización entre dispositivos.
- Mantener marcas manuales independientes, preservar preferencias y datos ante reparación/borrado de recursos/actualización. No cambiar mazos, catálogo, producción, despliegue ni main.
- KISS: algoritmo determinista, datos mínimos, evitar motor genérico, backend o dependencias innecesarias. Ejecutar suites acumulativas al cierre; antes, solo correcciones necesarias. F7 y Android físico no se adelantan.

Siguiente etapa: **6.01**. Actualizar este plan con las decisiones concretas del contrato y mantener el seguimiento como fuente única de estado.
