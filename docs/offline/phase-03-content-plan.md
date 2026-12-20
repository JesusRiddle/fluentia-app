# Fase 3 — Contenido descargable

9/9 etapas aprobadas en CI. Android físico diferido. Contrato normativo: [descriptor, almacenamiento y lectura](phase-03-content-contract.md). Evidencia y riesgos actuales: [seguimiento](README.md).

## Alcance

Descarga explícita de todos los mazos disponibles y cinco índices, utilización offline después de cerrar/reabrir, sin descargar voces ni imágenes opcionales. Una fuente educativa, sin editar mazos ni catálogo. El estado ready exige publicación verificada; no depende de voz, conexión reportada o instalación.

## Etapas

| ID | Entregable aprobado técnicamente |
|---|---|
| 3.01 | Inventario real, cobertura, IDs, tamaño e imágenes |
| 3.02 | Descriptor inmutable anclado al shell |
| 3.03 | Motor de descarga, staging, integridad, cancelación |
| 3.04 | Lectura compatible, búsqueda y aprendizaje textual offline |
| 3.05 | Control de descarga, recuperación y eliminación por gesto |
| 3.06 | Cuota, persistencia, corrupción, expulsión y diarios |
| 3.07 | Versionado, clientes y limpieza conservadora |
| 3.08 | Calidad, rendimiento, seguridad y CI |
| 3.09 | Validación acumulativa y protocolo físico |

## Aceptación y evidencia

- Inventario es exacto al build, no conteos fijos ni validación de calidad lingüística. Dos builds idénticos y fixtures aislados de cambio de contenido comprueban reproducibilidad.
- Interrupciones, cancelación, descarga parcial, 503/HTML/corrupción/redirección y reinicio persistente no publican datos incompletos. Reintento, reparación y cuota real CDP preservan puntero anterior.
- Flashcards, ejemplos, marcas, Práctica textual, búsqueda en cinco idiomas, tarjeta exacta y retorno funcionan con paquete descargado. Sin descarga, error recuperable offline; online mantiene acceso incluso con descriptor ausente/dañado, sin certificar versión ni paquete.
- Dos builds, sesión/temporizador, dos clientes, fallo de instalación/descarga, activación natural y limpieza selectiva sin borrar progreso. Pruebas focalizadas de lock y nueva ventana aprobadas en auditoría 69cc574; subsisten límites del [seguimiento](README.md).
- Calidad: teclado, foco, contraste, tema y ancho; métricas de latencia y uso orientativas, no certificación WCAG ni memoria total. CI de build/identidad/búsqueda y cuatro suites F3 sumadas a nueve F2.

**Pendiente físico:** [C01–C12](phase-03-android-validation.md) junto con P01–P10 F2. No certificar audio, bloqueo ni permanencia del almacenamiento.
