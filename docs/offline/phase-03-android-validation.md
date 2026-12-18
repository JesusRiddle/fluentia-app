# Fase 3 — Validación física acumulativa Android

**Pendiente de ejecución.** La etapa 3.09 prepara este protocolo y el cierre automatizado; no certifica Android, instalación nativa, voces offline ni pantalla bloqueada. 2.10 continúa diferida por decisión del usuario. Conservar el [protocolo F2](phase-02-android-validation.md) (P01–P10). Complementar con [voz local F4](phase-04-tts-plan.md#protocolo-android-físico-diferido) y [manos libres F5](phase-05-hands-free-plan.md#validación-física-diferida); no dar por aprobadas las pruebas físicas por CI. Este documento añade las comprobaciones propias del contenido descargado; no redefine las de F2.

## Entorno y preparación

Usar una computadora y teléfono propios, Chrome Android, Node 22 >=22.13, Git y adb de Android SDK Platform Tools. Puerto reservado distinto del de la baseline F2: 4174. No instalar APK ni publicar, no cambiar flags del navegador. Primero verificar que la rama tiene ambos flujos CI exitosos para el mismo SHA que se va a probar (ver [seguimiento](README.md) y [evidencia PR #56](https://github.com/JesusRiddle/fluentia-app/pull/56)).

En una carpeta nueva:

```bash
git clone --branch feature/offline-learning https://github.com/JesusRiddle/fluentia-app.git fluentia-f3-test
cd fluentia-f3-test
git fetch origin feature/offline-learning
git checkout --detach origin/feature/offline-learning
git rev-parse HEAD
npm ci
npm run lint
npm run build
node scripts/verify-pwa-build.mjs
npm run preview -- --host 127.0.0.1 --port 4174 --strictPort
```

Anotar el SHA y comprobar que es el validado; si la rama cambió, fijar explícitamente el SHA aprobado en lugar del HEAD. Mantener preview activo. Con depuración USB temporal y huella RSA autorizada en el equipo propio (ver F2):

```bash
adb devices
adb reverse tcp:4174 tcp:4174
adb reverse --list
```

Seleccionar dispositivo con `adb -s SERIAL` si hay más de uno. Abrir **http://localhost:4174/fluentia-app/** en Chrome (origen de pruebas reservado, no producción). Para una prueba limpia, evitar reutilizar un origen con datos; si ya existe, desinstalar solo la PWA de prueba y eliminar datos de ese origen solo si se confirma que no contiene datos importantes. El puerto diferente aísla F2 y producción. Si Chrome no admite instalación nativa en localhost, registrar y solicitar entorno HTTPS de prueba autorizado; no simular éxito con acceso directo.

## Casos de prueba

| Caso | Acción | Resultado esperado |
|---|---|---|
| C01 | Desde origen limpio, instalar/abrir según P01–P03 y esperar shell | Shell listo; contenido no descargado; 112 mazos, cinco idiomas, tamaño aproximado mostrado según descriptor. No se descarga automáticamente ni solicita persistencia. |
| C02 | Sin descargar, activar modo avión, apagar Wi-Fi y desconectar USB; abrir mazo no visitado y buscar | Catálogo y aplicación base disponibles, contenido ausente con error/reintento claro. No falso ready. Equivalente a P06 antes de descargar. |
| C03 | Reconectar el servidor; pulsar descargar. Durante progreso, cancelar | Cancelación y estado reconciliado sin paquete parcial publicado. Reintentar descarga disponible; no se pierde shell. Si termina antes de cancelar, registrar no ejecutado y repetir en origen de prueba. |
| C04 | Descargar todo por gesto; observar bytes/archivos/estado; opcional solicitar persistencia | Ready solo tras verificación de todos los archivos; permiso por gesto, concesión o rechazo informados, sin garantía indefinida. No descargar voces. |
| C05 | Modo avión, Wi-Fi apagado, USB desconectado; abrir un mazo nunca visitado en los cinco idiomas | Flashcards textuales correctas, voltear, avanzar, marca de repaso, sin bloqueo si voz no disponible. Verificar que no existe acceso al servidor. |
| C06 | Buscar palabras y frases en cada idioma; abrir una tarjeta exacta; volver y probar práctica textual | Resultados y traducciones del idioma seleccionado; mismo ID al abrir, consulta preservada al volver; responder sin depender de voz. |
| C07 | Cerrar app de recientes y todas las pestañas del origen; reabrir icono sin red. Confirmar marcas/idioma | Shell y contenido verificados, búsqueda y mazo no visitado funcionales; marcas y preferencias conservadas. Registrar si sistema conservó proceso, no confundir con reinicio completo. |
| C08 | Dos ventanas si Android lo permite; iniciar operación en una, observar otra; cerrar una durante estudio | Estado ocupado/actualizado; no publicar parcial ni cancelar operación ajena; sesión/temporizador no recargados. Si no puede abrir dos clientes, registrar no ejecutado. |
| C09 | Sin red, intentar eliminación: conservar, luego confirmar eliminar contenido | Conservar no cambia paquete; confirmar retira contenido actual, no shell ni preferencias/repasos. Búsqueda no retiene índice borrado. Descargar/reparar deshabilitado hasta reconectar. |
| C10 | Reconectar y descargar de nuevo; simular interrupción real cortando servidor/USB durante descarga si es reproducible | Error o cancelación honesta, reintento y publicación solo al completar. No llenar almacenamiento ni provocar expulsión en teléfono de uso diario. Cuota/expulsión/corrupción no reproducibles físicamente se registran pendientes (CI las cubre con fixtures). |
| C11 | Probar actualización sobre origen aislado si se dispone de dos builds aprobados con distinto contenido (no modificar mazos reales): descargar A, servir B, posponer, cerrar todas ventanas, reabrir y descargar B | A sigue usable mientras B espera, sin mezcla; B no toma A como descargada. Fallo de B conserva A; limpieza de versiones anteriores únicamente tras B lista y cierre de otras ventanas. No forzar activación. Si no se dispone de fixture, registrar no ejecutado y referenciar CI. |
| C12 | Tema claro/oscuro, orientación admitida, tamaño de texto, TalkBack, foco y estado de progreso; regreso de una sesión | Texto legible, acciones nombradas, confirmación no accidental y sin desbordamiento. Registrar problemas con voz/TTS separado de F3; no certificar WCAG. |

No usar debug global de Chrome, borrar datos de otros orígenes ni llenar almacenamiento. En modo avión, adb reverse puede seguir funcionando por USB: **desconectar físicamente el cable**. Para reconectar, revisar mapeo y servidor aunque el indicador de conectividad sea orientativo.

## Registro y salida

- Fecha; dispositivo/Android; versión Chrome; instalación nativa o acceso directo; SHA y enlaces de CI; origen.
- C01–C12: aprobado / falló / no ejecutado, pasos y evidencias sin datos personales; tiempo aproximado y almacenamiento mostrado antes/después, errores y condiciones. P01–P10 separados según protocolo F2, incluso si se ejecutan en sesión acumulativa.
- Anotar casos de suspensión, bloqueo, audio, alarmas/vibración sin prometer voz o temporizador audible con pantalla bloqueada; pertenecen a validación F2/F4/F5 según contexto.
- Cerrar únicamente comprobaciones realmente ejecutadas y satisfactorias; conservar bloqueos físicos e integración hasta autorización. Si se desea, desinstalar únicamente la PWA de prueba y ejecutar `adb reverse --remove tcp:4174`, detener preview, deshabilitar depuración USB/revocar autorización temporal. No eliminar datos de producción.
