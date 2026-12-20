# Validación integral, publicación y recuperación

La migración está publicada; esto es el protocolo permanente para cambios posteriores. La evidencia automatizada y la física son distintas. La prueba original de 60 minutos sigue **pendiente**.

## Cierre de lote

- Fijar SHA de candidato, comparar contra main y comprobar alcance, compatibilidad de datos, ramas y Actions. Mantener lockfile intacto.
- Ejecutar la suite acumulativa mediante Validate Fluentia al cierre (PR hacia main o workflow_dispatch sobre la rama de trabajo), sin publicar. Tres unidades (TTS, Manos libres, aprendizaje), lint/build, identidad, integridad, inventario, cobertura, búsqueda, auditorías npm total y producción con umbral high, 15 regresiones Chromium (14 con preview y rollback aislado), incluyendo:
  - Web sin instalación/SW/IDB/voz, catálogo, búsqueda, Flashcards y Práctica textual; recurso ausente offline con recuperación.
  - Shell y contenido íntegros, dos builds, cancelación, cuota/corrupción, actualización natural y explícita protegida, limpieza selectiva y conservación de datos y cachés ajenas.
  - Primera evidencia por dirección, intervalos y ambigüedad; checkpoint recuperado explícitamente en UI con plazo original, descarte, sustitución, cuota de progreso inducida sin perder datos confirmados.
  - Manos libres: audio simulado, ronda de mazo corto, pausa/error/ocultamiento/pérdida de propietario, reloj controlado de 60 minutos y Wake Lock simulado. Teclado, tema, foco, controles y responsive; no certifica WCAG.
- Revisar resultados reales por SHA, fallos, vulnerabilidades y limitaciones; no ocultar errores ni forzar dependencias. CI de push o dispatch exitoso conserva `fluentia-candidate-<SHA>` por 60 días: fuente, tar.gz de dist e inventario SHA-256. Extraer y verificar `sha256sum -c candidate-dist.sha256` desde el directorio padre de dist. No usar un artefacto parcial. PR CI no genera ese artefacto.
- Si cambió código/datos después, revalidar; las suites anteriores no aprueban otro SHA. No equiparar Chromium, voz simulada, cuota inducida o reloj controlado con aceptación física.

## Prueba física sin cable

Usar el [sitio publicado](https://jesusriddle.github.io/fluentia-app/) para uso normal, sin computadora, USB ni adb. Registrar fecha, teléfono/Android/Chrome, motor de voz, origen y SHA del deploy comprobado en Actions (el cliente puede tener una versión anterior; verificar actualización y estado, registrar si no se puede confirmar versión exacta). Los candidatos no publicados y pruebas destructivas requieren [origen aislado](phase-02-android-validation.md); si se prepara con USB, desconectarlo físicamente antes del escenario offline.

1. Con conexión, abrir desde temas; en Ajustes verificar que no hay actualización pendiente y que el shell está listo. Instalar si se desea, preparar todos los mazos/índices y voces locales desde el sistema. Comprobar audio de español e idioma objetivo con audífonos.
2. Activar modo avión, desactivar Wi-Fi/datos y desconectar USB, si existe. Confirmar ausencia de internet real; mantener Bluetooth para audífonos si se necesita. Cerrar recientes y pestañas de Fluentia y reabrir sin red; registrar si el proceso sobrevivió. Abrir mazo nunca visitado, buscar una tarjeta exacta, usar Flashcards y Práctica textual.
3. En reposo, elegir mazo e idioma, entrar a Manos libres, seleccionar Vocabulario o Repaso prioritario y duración de 60 minutos, pausas y ejemplos según preferencia. Iniciar por gesto, mantener app visible. Verificar audio audible, evocación, traducción, ejemplos si habilitados y rondas hasta el plazo, sin tocar entre tarjetas; no basta ver una cuenta regresiva. Si pantalla se bloquea o Wake Lock falla, registrar y usar pantalla encendida únicamente si permite completar sin interacción recurrente.
4. Registrar duración real con reloj independiente, interrupciones, batería, audio por idioma, necesidad de interacción y estado final. Separadamente, probar pausa/continuación, cambio de aplicación, bloqueo, llamada y Bluetooth, sin avanzar indebidamente ni reanudar por sí solo. Recuperar checkpoint en dos pasos con plazo original; descartar/detener y comprobar que no ofrece sesión obsoleta. Evaluar una tarjeta en Flashcards y otra en Práctica, confirmar historial tras reapertura. No confundir exposición con aprendizaje medido.
5. Solo después de probar en reposo, realizar el escenario real en caminadora sin manipular el teléfono durante la marcha. Si no completa el plazo sin conexión/interacción recurrente, dejar la prueba como fallo o pendiente; no declarar objetivo certificado.

Protocolos complementarios: [P01–P10](phase-02-android-validation.md), [C01–C12](phase-03-android-validation.md), [voz por idioma](phase-04-tts-plan.md#protocolo-android-físico), [interrupciones](phase-05-hands-free-plan.md#validación-física). No llenar almacenamiento del teléfono, inducir corrupción o borrar datos de producción; hacer cuota, limpieza, rollback y dos builds en aislamiento, con datos sintéticos.

### Registro

| Campo | Registrar |
|---|---|
| Identidad | Fecha, dispositivo, OS, navegador, motor de voz/salida, origen, SHA/CI |
| Caso | ID o escenario, duración/condiciones, red/USB, interacción, resultado aprobado/falló/no ejecutado |
| Evidencia | Observaciones, error/limitación, evidencia sin datos personales, acción de seguimiento |

No confundir reportes previos con aprobación del build actual. No certificar pantalla bloqueada, almacenamiento permanente, memoria, WCAG ni autonomía universal.

## Publicar y verificar (solo con autorización expresa)

1. Revisar CI verde y compatibilidad; registrar pruebas físicas ejecutadas y pendientes. Si faltan pruebas físicas críticas, informar riesgo y no declarar aceptación integral. Mantener referencia/artefacto completo válido de retorno.
2. Integrar a main solo cuando se autorice. `deploy.yml` ejecuta lint/build al push a main o dispatch y publica a gh-pages; no invocarlo durante el lote. Confirmar árbol de integración, SHA de fuente, commit de gh-pages y éxito de deploy/Pages.
3. Smoke de sitio publicado: temas, mazo, búsqueda, Flashcards/Práctica, actualización, shell, descarga y voz. Confirmar versión al cerrar/reabrir; no afirmar que todos los clientes se actualizaron. Si falla, detener avance y decidir corrección o retorno.

## Retorno sin pérdida de datos

Preferir fix forward si la web sigue funcionando. Si hay fallo grave, restaurar un build completo válido (incluye descriptor y worker), nunca solo HTML/assets. Para volver a otra PWA compatible, publicar bytes correspondientes y activar naturalmente cerrando clientes; verificar shell/contenido, conservar paquetes compatibles, progreso y preferencias; no bajar versiones IDB ni borrar datos del sitio.

La regresión permanente de rollback usa la última web histórica sin worker, commit de gh-pages `79b20f9509518d9a7efff1a27a55254bce201b86`. Si alguna vez se requiere volver a web sin PWA, quitar sw.js no retira un worker activo. Solo con autorización, servir temporalmente en el mismo scope y URL `/fluentia-app/sw.js` (HTTP 200, JavaScript) un worker de retiro sin fetch, precache, skipWaiting, clients.claim ni borrados:

```js
self.addEventListener('activate', event => {
  event.waitUntil(self.registration.unregister());
});
```

Validar en origen aislado, con progreso/marca/idioma/paquete sintéticos y caché ajena: candidato → web anterior con worker de retiro → candidato. Cerrar todas las ventanas/standalone cuando espere actualización, reabrir online y comprobar ausencia real de registro/controlador del scope (no basta la promesa unregister); comprobar web textual y retorno con datos intactos. Conservar script para clientes antiguos que vuelvan a conectarse; no prometer rollback instantáneo offline. La web previa no lee historial nuevo ni permite offline, pero no requiere borrarlo. Mantener versiones y claves históricas descritas en los contratos.
