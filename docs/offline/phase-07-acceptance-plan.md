# Fase 7 — Auditoría integral y aceptación

Estado: 7.01–7.06 aprobadas en `dd6af87`; auditoría transversal adicional con corrección de checkpoint aprobada en `3e96210`; 7.07 en curso, 7.08 condicionada a aceptación física. Evidencia por SHA y CI del candidato vigente en el PR #56. Registro 7.01 `5249da0` aprobado ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50425174364), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50425180791)). Baseline `7a255f1`: [push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50424706565) y [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50424710789) aprobados. Aplican el [seguimiento](README.md) y los contratos F1–F6.

## Objetivo y condiciones de salida

Una sola web/PWA, estudio textual online aunque fallen las capacidades offline, instalación opcional y preparación de recursos/voces antes de salir de la red. Completar una sesión manos libres de 60 minutos del mazo/idioma seleccionado, con audífonos, pausas de evocación y repaso prioritario, sin conexión ni interacción obligatoria entre tarjetas. No confundir actividad con dominio ni certificar pantalla bloqueada. Conservar progreso, marcas y preferencias durante reparación, actualizaciones e interrupciones.

| Etapa | Entregable y criterio de salida |
|---|---|
| 7.01 ✅ | Baseline, pendientes y matriz de aceptación acordados en este plan. |
| 7.02 ✅ | Continuidad web: revisar acceso sin instalación/SW, fallo de descriptor, almacenamiento denegado, voces ausentes, fallo de Manos libres y regreso textual. Completar regresiones faltantes sin duplicar las existentes. |
| 7.03 ✅ | Recuperación: camino completo de checkpoint desde interfaz, plazo original, descarte, sustitución, errores de cuota de la DB de progreso, preservación de datos y aviso no bloqueante. |
| 7.04 ✅ | Continuidad manos libres: reloj, rondas, consumo acotado, pausa/recuperación y pantalla encendida. Evaluar Wake Lock como mejora mínima si está disponible: solo durante reproducción visible y con liberación al pausar, terminar, desmontar u ocultar; sin dependencia ni garantía cuando el sistema lo deniegue. Preparar escenario de 60 minutos simulado y físico. |
| 7.05 ✅ | Preparar candidato y procedimiento de publicación/rollback: revisar cambios frente a main, CI, alcance, compatibilidad de datos y evidencia; sin tocar despliegue ni publicar. |
| 7.06 ✅ (revalidar cambios posteriores) | Cierre técnico: ejecutar todas las unidades, lint/build, seguridad, inventario e integridad y regresiones acumulativas F1–F7; corregir defectos, verificar Actions y fijar SHA exacto aprobado. |
| 7.07 🔄 | Aceptación física en Android por el usuario sobre origen aislado: P01–P10, C01–C12, voces, recuperación y sesión de 60 min. Registrar resultados y fallos sin declararlos aprobados por simulación. |
| 7.08 | Decisión de cierre: resolver bloqueos de aceptación, sincronizar documentación/PR y presentar recomendación de publicación; merge/publicación solo con autorización expresa. |

## Matriz de aceptación

| Riesgo | Evidencia |
|---|---|
| Web utilizable ante fallo offline | Navegación de temas/búsqueda, Flashcards y Práctica textual sin SW/IDB/voz; error recuperable cuando falten recursos sin red. |
| Recursos y actualizaciones | Shell y paquete íntegros, descarga explícita, cancelación, cuota/corrupción, actualización natural o explícita protegida/limpieza selectiva y preservación de datos. Reutilizar regresiones F2/F3. |
| Aprendizaje verificable | Identidad estable, intervalos, una primera evidencia por sesión y dirección, sin evidencia por reproducción; DB independiente; datos confirmados intactos tras fallos. Reutilizar F6. |
| Restauración desde UI | Inicio, avance, recarga/salida y reapertura, recuperación explícita en dos pasos, mismo plazo y tarjeta/ronda compatible; descarte/fin no ofrecen sesión obsoleta. No reproducir automáticamente al recuperar. |
| Manos libres | Plazo original, rondas sucesivas incluso con mazo corto, audio local, evocación y ejemplos; sin avance por error, ocultamiento o pérdida de propietario. Sesión continua visible, pantalla encendida cuando el equipo lo permita. |
| Candidato seguro | CI acumulativa aprobada, sin vulnerabilidades altas/críticas ni de producción bajo baseline; revisar avisos residuales y compatibilidad/rollback sin borrar progreso. |
| Android real | Escenario original y protocolos acumulativos registrados en dispositivo; no equiparar voz simulada, reloj controlado o localService con audio efectivo. |

## Aceptación física y publicación

Usar un SHA con CI aprobado y los protocolos [F2](phase-02-android-validation.md), [F3](phase-03-android-validation.md), [F4](phase-04-tts-plan.md#protocolo-android-físico-diferido) y [F5](phase-05-hands-free-plan.md#validación-física-diferida). Añadir F6: evaluar una tarjeta, comprobar historial tras reapertura, iniciar/reanudar/detener Manos libres, conservar progreso al reparar/eliminar recursos. La cuota específica se prueba en entorno aislado, sin llenar el almacenamiento del teléfono.

Primero en reposo: verificar voces locales de español e idioma objetivo y contenido descargado, desconectar físicamente USB, activar modo avión con Wi-Fi apagado, cerrar y reabrir, acceder a un mazo no visitado y reproducir durante 60 minutos. Anotar duración, interrupciones, necesidad de tocar pantalla, audio audible, batería y comportamiento ante bloqueo/retorno. Solo después probar durante la caminata sin manipular el teléfono. Si pantalla bloqueada no funciona, pantalla encendida es alternativa válida únicamente si completa la sesión sin interacción recurrente.

Registrar fecha, SHA, dispositivo/Android/Chrome, motor de voz, origen y resultado por caso: aprobado/falló/no ejecutado. Conservar evidencia sin datos personales. No publicar ni tocar main hasta obtener autorización; si faltan pruebas físicas, informar que el objetivo original no está certificado.

## Implementación 7.02

- Acceso a Service Worker, gestor de almacenamiento y síntesis de voz protegido ante ausencia o excepción del navegador; sin alterar el protocolo, el motor pedagógico ni el fallback online. Las suscripciones liberan el contenedor original.
- La regresión existente de conectividad incorpora denegación conjunta de APIs, cambio de preferencias en memoria, búsqueda, Flashcards y Práctica textual, aviso de progreso no guardado y salida de Manos libres sin voz. Las suites anteriores ya cubren descriptor/caché dañados y registro bloqueado. No se añadió una suite independiente. CI de `441a231`: conectividad aprobada; el fixture de descarga no exponía browserSafety, nueva dependencia del cliente. Se corrigió únicamente la estructura de módulos del servidor de pruebas (`6a3a725`); [push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50425645407) y [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50425650637) aprobados.

## Implementación 7.03

- Revisados los flujos de checkpoint, reclamación, continuación explícita, descarte y transacciones de progreso. Sin cambios de producción: se preservan los contratos de F6.
- Se amplían las regresiones existentes: recuperación desde la interfaz con cambio de propietario, misma tarjeta/ronda/plazo y sin audio automático; detención y descarte con eliminación del checkpoint propio. Error de cuota inducido en contexto aislado sobre la escritura real de IDB de aprendizaje, comprobando transacción abortada, estado no disponible y conservación de registros confirmados. La cuota real de Cache Storage permanece cubierta por las regresiones F2/F3. Ambas ejecuciones iniciales de `8675a8e` ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50426022532), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50426028350)) fallaron al comparar el plazo con un checkpoint no materializado. La prueba consulta ahora IDB con `page.evaluate` y espera explícitamente la condición sobre el registro devuelto, sin reducir las aserciones ni modificar producción. La recuperación UI pasó en `a89f9ca` ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50426331796), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50426338055)); ambos fallaron después porque el override de cuota no rechazó la escritura pequeña de IDB. Se sustituye únicamente esa inyección no fiable por `QuotaExceededError` específico del `put` de prueba, comprobando que se invocó, que la transacción no se confirma y que el historial queda intacto. No se presenta como cuota física real. CI de `f1c309a` aprobado ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50426563276), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50426567395)); no equivale a aceptación física.

## Implementación 7.04

- Una solicitud opcional de [Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API) por tramo de reproducción visible. Liberación en pausa, final, error, ocultamiento, pagehide y desmontaje, incluso cuando la solicitud se resuelve tarde. Si no está disponible, se deniega o el sistema lo revoca, el audio sigue según su contrato y se avisa que hay que mantener la pantalla encendida. No se intenta reproducir en segundo plano ni reanudar automáticamente.
- Se reutiliza la selección calculada mientras no cambien mazo, idioma, rango, historial, marcas o referencia temporal; sin cambios en el motor TTS, plazo, rondas ni checkpoints.
- Regresión unitaria de 60 minutos con reloj controlado, mazo de una tarjeta, 60 rondas y final en el plazo original. Regresión UI del ciclo de Wake Lock con concesión/denegación simuladas y liberación al pausar, terminar, ocultar y salir. CI de `b7d141a` aprobado ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50435383618), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50435387565)); el protocolo físico de arriba sigue siendo obligatorio.

## Implementación 7.05 — Candidato y rollback

**Preselección (sin publicar):** fuente `b7d141aed62b5150c79c16542fcc5fc1ba161fca`, CI push/PR aprobados en 7.04. Comparación contra main `5a8092730e009feb386ea3bd61c75cc221080144`: 156 commits por delante, ninguno por detrás, 94 archivos (73 nuevos, 20 modificados, 1 generado eliminado). Cambios en shell/PWA, almacenamiento, TTS, aprendizaje, CI y guías; ningún mazo de `public/data/`, catálogo ni workflow de despliegue modificado. El contador generado `src/data/cardCounts.json` se sustituye por generación en build. PR sin conflictos, en borrador. CI documental de 7.05 `063d74f` aprobada ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50435752951), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50435757747)). El candidato definitivo y su build se fijan con la CI de cierre 7.06.

**Referencia de retorno:** main anterior `5a8092730e009feb386ea3bd61c75cc221080144`; punta de `gh-pages` `79b20f9509518d9a7efff1a27a55254bce201b86`, mensaje de deploy de ese main y sin `sw.js`. Es la referencia Git del sitio anterior, no una comprobación de la URL pública en vivo. Revalidar ambas referencias justo antes de publicar.

**Compatibilidad:** tema e idioma mantienen `fluentia_settings_v1` y `fluentia_target_lang`; marcas mantienen `fluentia:review-cards:v1` y clave por nivel/módulo/idioma. La DB `fluentia-app-learning` v1 (progress/sessions) y `fluentia-app-content-v1` v1 (records y cachés exactas) son nuevas e independientes. La web antigua no lee el historial nuevo ni permite offline, pero no necesita migrarlo/borrarlo. Al regresar a una versión compatible se debe verificar su lectura; los checkpoints vencidos no se recuperan. No bajar ninguna versión de IDB ni limpiar datos de sitio, recursos de otros proyectos o preferencias.

### Puertas antes de publicar (7.06–7.08)

1. Fijar SHA aprobado por CI acumulativo y mantener el artefacto `dist` completo con inventario/hash, shell, descriptor, recursos y `sw.js`. Guardar referencia/artefacto de retorno y verificar que main y gh-pages no cambiaron. No recrear un candidato a partir de archivos parciales. Node 22, `npm ci` y lockfile intacto.
2. Probar exactamente ese SHA en origen local aislado según protocolos F2/F3 (puertos 4173/4174), con datos sintéticos, incluyendo recuperación/reinstalación, hora offline Android y retiro del worker descrito abajo. Verificar también web sin SW. Si se reconstruye el artefacto, comprobar identidad/inventario de salida; si cambia el código o los datos, reevaluar.
3. Solo con autorización expresa y aceptación registrada: integrar PR a main. El workflow existente `deploy.yml` ejecuta lint/build y publica al push a main; por eso ni merge ni ejecución manual de deploy por ahora. Comprobar que el árbol de integración coincide con el candidato y registrar SHA de fuente, commit de gh-pages, estado del deploy y smoke online/PWA (navegación, mazo, búsqueda, Flashcards/Práctica, descarga y voz). Si falla, detener el avance y decidir reparación o retorno. No afirmar éxito de publicación hasta verificar el resultado.

### Retorno sin pérdida de datos (solo si está autorizado)

- Preferir fix forward cuando la web sigue funcionando; si hay fallo grave en web, corrupción o actualización incompatible, restaurar el último build **completo** válido. Para volver a otra versión PWA compatible, publicar sus bytes incluidos descriptor y worker; activación natural tras cerrar clientes, verificar shell/contenido sin borrar otro paquete.
- En este primer lanzamiento el sitio anterior no tiene worker. Revertir solo HTML/assets o quitar `sw.js` no retira necesariamente un worker ya activo (ver [ciclo de actualización](https://web.dev/learn/pwa/update)). Preparar en una rama de recuperación autorizada el árbol de la web anterior y un `public/sw.js` temporal que se sirva exactamente en `/fluentia-app/sw.js`, mismo scope, HTTP 200 y JavaScript; no interceptar fetch, no precache, no `skipWaiting`, ni `clients.claim` ni borrados. Ejemplo mínimo para validar en origen aislado:

```js
self.addEventListener('activate', event => {
  event.waitUntil(self.registration.unregister());
});
```

- Validar que la compilación conserva el sitio anterior y sirve el worker de retiro. Conectar, pedir cerrar **todas** las ventanas/standalone de Fluentia tras permitir la actualización, reabrir online y comprobar que no hay registro/controlador de ese scope; repetir si la actualización está esperando. Consultar [unregister](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/unregister): el retorno de la promesa no basta como evidencia. No retirar otros scopes. Conservar el script disponible para clientes antiguos y offline que regresen después; no prometer un rollback instantáneo sin red.
- Simular ida/retorno antes de publicar: desde candidato con progreso, marca, idioma y paquete de prueba, volver a web online anterior + worker de retiro; comprobar web textual y que no hay registro del scope al cerrar/reabrir; volver al candidato y comprobar historial, marcas y preferencias intactos. No certificar offline en la web antigua; conservar evidencias. Si el retiro falla, corregir en aislamiento antes de autorizar la publicación. No realizar este procedimiento sobre producción durante 7.05.

## Implementación 7.06 — Validación acumulativa

- CI de 7.05: tres unidades, lint/build, integridad, identidad, búsqueda, inventario, 14 regresiones Chromium y auditoría de dependencias aprobadas. Cuatro moderadas en desarrollo y cero vulnerabilidades de producción; no aplicar actualizaciones forzadas.
- `scripts/verify-pwa-rollback.mjs`: sirve los assets reales del commit anterior de gh-pages en un origen local efímero, con el worker de retiro indicado arriba. Descarga contenido, registra evocación y marca en el candidato; comprueba la activación natural, la web anterior sin registro y el regreso al candidato con preferencias, registros, paquete y caché ajena conservados. No modifica ni publica la rama gh-pages.
- CI ejecuta suites completas y la regresión nueva. En push/dispatch aprobado conserva `fluentia-candidate-<SHA>` (60 días configurados): tar.gz de dist, inventario SHA-256 por archivo y SHA de fuente. Descargar desde el run aprobado, extraer y verificar `sha256sum -c candidate-dist.sha256` desde el directorio padre de dist. El artefacto es de validación, no publicación. Cierre inicial `dd6af87`: [push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50441308815), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50441313236), 15 regresiones Chromium, rollback aprobado y artefacto existente. La evidencia y SHA vigentes tras la auditoría se fijan en PR #56 al confirmar CI y artefacto.
- Android real, conexión física, autonomía, pantalla y audio siguen pendientes. No equiparar el rollback simulado en Chromium con aceptación física.

## Auditoría transversal posterior al cierre técnico

- F1–F2: se contrastaron alcance, PWA/manifest, registro, precache, continuidad online, reparación y actualización natural. La mejora UX posterior añade activación explícita protegida y conserva la activación natural.
- F3: descriptor anclado, verificación por recurso, locks, staging y punteros, cancelación, cuota, borrado y fallback; no se identificó un defecto que justifique cambiar el protocolo. Se mantienen riesgos residuales documentados (cuota física, última comprobación de clientes y almacenamiento expulsable).
- F4–F5: voz local, propietario del TTS, límites, cancelación, plazo, Wake Lock opcional y regreso textual. No se promete audio con pantalla bloqueada ni en segundo plano.
- F6–F7: identidad, evidencia y progreso separados del contenido, intervalos, selección, ambigüedad, checkpoints y rollback. Detectada una carrera: tras preparar una recuperación, otra pestaña podía reclamarla antes de continuar; el audio antiguo seguía aunque la escritura fuera rechazada como superseded. Revalidar la propiedad al continuar y detener al detectar sustitución al iniciar/escribir, sin borrar el checkpoint nuevo ni bloquear estudio por indisponibilidad de IDB. El gesto de inicio sigue síncrono; puede sonar un fragmento hasta detectar la pérdida. Añadidas regresiones UI y del writer real. También se conserva la protección contra retroceso del reloj antes de reclamar.
- CI: se repite la suite acumulativa y se conserva artefacto de nuevo candidato solo tras aprobar. El cierre anterior sigue como referencia de retorno técnico; no se modifica main, gh-pages, catálogo, mazos, dependencias ni despliegue.
- Aceptación física diferida el 18/12/2026 (CDMX), según decisión registrada en el PR. Las pruebas físicas no se sustituyen por CI.

## Siguiente

7.07 en curso. Validar cambios de navegación inferior y diálogo Ajustes sobre el nuevo candidato tras CI; continuar pruebas físicas de audio, manos libres y recuperación. Mantener KISS, resolver solo defectos comprobados y reservar ejecución manual de suites para 7.06; la CI automática permanece activa. No modificar mazos, catálogo ni configuración de despliegue; integrar a main solo tras CI verde y autorización expresa. La aceptación física restante puede ejecutarse sobre el sitio publicado si el usuario acepta diferirla.
