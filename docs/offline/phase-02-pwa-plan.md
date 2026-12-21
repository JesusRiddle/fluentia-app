# PWA — Instalación, shell y actualizaciones

## Contrato vigente

- Manifiesto único: Fluentia, id/start_url/scope `/fluentia-app/`, standalone, orientación any, idioma es; PNG 192/512 y maskable 512, apple touch y favicon. Registro explícito solo en producción, injectManifest, sin capturar otros proyectos.
- Instalación por gesto con `beforeinstallprompt` si está disponible; instrucciones mediante menú del navegador si falta o falla, distinguir solicitud aceptada de instalación confirmada (`appinstalled`/standalone).
- Precache revisionado con SHA-256, presupuesto de shell <1 MiB; incluye recursos del shell y el descriptor anclado, no mazos, índices ni imágenes externas. Cache Storage con namespace propio; no borrar por prefijo genérico ni tocar progreso.
- Activación natural tras cerrar todos los clientes o mediante «Actualizar ahora». Activación inmediata y recarga solo a petición expresa desde temas, sin temporizador, carga de mazo, reparación de shell ni operación de contenido; no habilitar ante estado de contenido desconocido/error. Activar tras verificar que el nuevo shell está íntegro y no hay otras ventanas de Fluentia; si hay otra ventana, solicitar su cierre. No recargar automáticamente al detectar una versión. Avisos de instalación, fallo, espera, posposición y reintento.
- Comprobar nuevas versiones al registrar (ciclo del navegador), volver online o recuperar visibilidad; reintento explícito ante fallo. Indicador en Ajustes si hay actualización en espera, fallida o aplicándose. Estado de conexión orientativo; confirmar shell mediante SW y bytes íntegros, al arranque, foco, visibilidad, conectividad y cambio de controlador. Comprobación/reparación ligadas a generación y controlador; nunca afirmar listo por estar online.
- Reparación explícita: descargar y verificar solo recursos exactos del build activo, sin aceptar bytes de versión distinta, sin borrar cachés ajenas. Errores HTTP/red y cancelación obsoleta recuperables. Acceso web no depende de instalar.
- Código: `vite.config.js`, `src/sw.js`, `src/pwa/{install,register}.js`, InstallControl, PwaStatus, UpdateNotice, App y CardSearch.

## Actualizar sin perder el estudio

1. Con conexión, abre Ajustes. Se muestra la versión de la app en ejecución (package.json); «Buscar actualizaciones» solicita una comprobación manual sin forzar activación. Si la comprobación concluye sin novedades, indica que está al día; si falla o no hay red/controlador, no afirma que esté actualizada. La versión disponible se consulta al worker en espera mediante `FLUENTIA_GET_APP_VERSION` (mismo scope y canal de mensaje, espera limitada). Si no responde o no conoce la petición, se indica «No identificada» sin inventar número. «Preparando nueva versión…» significa instalación en curso, no lista. Si falla, reintenta conectado o sigue en la versión disponible.
2. En espera, elige «Más tarde» para continuar o «Actualizar ahora» desde temas y con las guardas satisfechas. El worker comprueba integridad y que el cliente solicitante sea la única ventana del scope antes de skipWaiting. La solicitud explícita recarga al cambiar al controlador solicitado; si se demora, cerrar todas las ventanas y reabrir permite activación natural. No hay garantía de actualización instantánea ni sin red.
3. Tras activar, verifica shell y contenido. Mismo contentId reutiliza paquete compatible; otro contentId requiere descarga explícita de la versión nueva. No borrar paquete anterior hasta completar y verificar el actual, cerrar otras ventanas y confirmar limpieza. Voz, marcas, preferencias y progreso se conservan.
4. Si algo falla, repara shell o contenido por separado; no borres datos del sitio ni reinstales como primera solución. En línea, el texto sigue siendo la alternativa.

## Regresiones a conservar

Identidad/manifest/iconos, instalación sintética, cierre/reapertura, catálogo sin descarga, errores al abrir mazo/índice, recuperación online, varios clientes, posposición, sesión/temporizador, fallo de instalación, reparación incompatible, cuota/corrupción y aislamiento. Comprobar dos builds de UI y contenido, activación natural y explícita, conservación de datos, Flashcards/Práctica, búsqueda y tema. [Protocolo físico P01–P10](phase-02-android-validation.md); no inferir instalación nativa, audio o suspensión real de Chromium.
