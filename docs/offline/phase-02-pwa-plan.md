# Fase 2 — PWA

9/10 etapas cerradas; 2.10 física diferida. Evidencia y riesgos: [seguimiento](README.md).

## Contrato vigente

- Manifiesto único: Fluentia, id/start_url/scope `/fluentia-app/`, standalone, orientación any, idioma es; PNG 192/512 y maskable 512, apple touch y favicon. Registro explícito solo en producción, injectManifest, sin capturar otros proyectos.
- Instalación por gesto con `beforeinstallprompt` si está disponible; instrucciones mediante menú del navegador si falta o falla, distinguir solicitud aceptada de instalación confirmada (`appinstalled`/standalone).
- Precache shell revisionado con SHA-256, presupuesto <1 MiB; F3 añade solo descriptor anclado, no mazos, índices ni imágenes externas. Cache Storage con namespace propio; no borrar por prefijo genérico ni tocar progreso.
- Activación natural tras cerrar todos los clientes o mediante «Actualizar ahora». Activación inmediata y recarga solo a petición expresa desde temas, sin temporizador ni operación de contenido, y tras verificar que la nueva shell está íntegra y no hay otras ventanas de Fluentia; si hay otra ventana, solicitar su cierre. No recargar automáticamente al detectar una versión. Avisos de instalación, fallo, espera, posposición y reintento.
- Estado de conexión orientativo; confirmar shell mediante SW y bytes íntegros, al arranque, foco, visibilidad, conectividad y cambio de controlador. Comprobación/reparación ligadas a generación y controlador; nunca afirmar listo por estar online.
- Reparación explícita: descargar y verificar solo recursos exactos del build activo, sin aceptar bytes de versión distinta, sin borrar cachés ajenas. Errores HTTP/red y cancelación obsoleta recuperables. Acceso web no depende de instalar.
- Código: `vite.config.js`, `src/sw.js`, `src/pwa/{install,register}.js`, InstallControl, PwaStatus, UpdateNotice, App y CardSearch.

## Etapas

| ID | Entregable | Estado |
|---|---|---|
| 2.01–2.03 | Preparación, identidad, integración | Aprobadas |
| 2.04–2.06 | Shell, instalación simulada, conexión/errores | Aprobadas |
| 2.07–2.09 | Actualización, CI y auditoría | Aprobadas |
| 2.10 | Instalación, standalone y audio real Android | Diferida |

## Matriz de aceptación

28 de 31 criterios aprobados en CI (baseline 2.09). Se conservan las siguientes regresiones en F3–F7:

- Instalación: manifiesto, iconos y eventos sintéticos (3 aprobados); instalación y standalone físicos (2 pendientes).
- Offline: primera visita online, cierre y reapertura con perfil persistente Chromium, recarga, catálogo, errores de mazo/índice sin descarga y recuperación al reconectar (6).
- Actualizaciones: dos builds, fallo de instalación, posposición, sesión, temporizador, varios clientes, preferencias/repasos (7).
- Aprendizaje: cinco idiomas y ausencia simulada, Flashcards/teclado/repasos, Práctica, búsqueda/retorno, tema, temporizador/alarma/vibración simulada, responsive (7); pronunciación física online (1 pendiente).
- Seguridad y almacenamiento: aislamiento, limpieza JS obsoleto, cuota CDP y recuperación, shell corrupto/expulsado, HTTP 503/offline/fallo de instalación y rechazo de reparación incompatible (5).

La CI F2 contenía nueve suites Chromium (hoy trece). F3 amplía cobertura sin eliminar los casos sin descarga. No confundir simulación con Android. Ejecutar [protocolo 2.10](phase-02-android-validation.md) antes de cierre definitivo; suspensión y timeout físico siguen pendientes.
