# Fase 7 — Auditoría integral y aceptación

Estado: 7.01–7.03 aprobadas; 7.04 implementada, CI pendiente. Registro 7.01 `5249da0` aprobado ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50425174364), [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50425180791)). Baseline `7a255f1`: [push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50424706565) y [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50424710789) aprobados. Aplican el [seguimiento](README.md) y los contratos F1–F6.

## Objetivo y condiciones de salida

Una sola web/PWA, estudio textual online aunque fallen las capacidades offline, instalación opcional y preparación de recursos/voces antes de salir de la red. Completar una sesión manos libres de 60 minutos del mazo/idioma seleccionado, con audífonos, pausas de evocación y repaso prioritario, sin conexión ni interacción obligatoria entre tarjetas. No confundir actividad con dominio ni certificar pantalla bloqueada. Conservar progreso, marcas y preferencias durante reparación, actualizaciones e interrupciones.

| Etapa | Entregable y criterio de salida |
|---|---|
| 7.01 ✅ | Baseline, pendientes y matriz de aceptación acordados en este plan. |
| 7.02 ✅ | Continuidad web: revisar acceso sin instalación/SW, fallo de descriptor, almacenamiento denegado, voces ausentes, fallo de Manos libres y regreso textual. Completar regresiones faltantes sin duplicar las existentes. |
| 7.03 ✅ | Recuperación: camino completo de checkpoint desde interfaz, plazo original, descarte, sustitución, errores de cuota de la DB de progreso, preservación de datos y aviso no bloqueante. |
| 7.04 ✅ | Continuidad manos libres: reloj, rondas, consumo acotado, pausa/recuperación y pantalla encendida. Evaluar Wake Lock como mejora mínima si está disponible: solo durante reproducción visible y con liberación al pausar, terminar, desmontar u ocultar; sin dependencia ni garantía cuando el sistema lo deniegue. Preparar escenario de 60 minutos simulado y físico. |
| 7.05 | Preparar candidato y procedimiento de publicación/rollback: revisar cambios frente a main, CI, alcance, compatibilidad de datos y evidencia; sin tocar despliegue ni publicar. |
| 7.06 | Cierre técnico: ejecutar todas las unidades, lint/build, seguridad, inventario e integridad y regresiones acumulativas F1–F7; corregir defectos, verificar Actions y fijar SHA exacto aprobado. |
| 7.07 | Aceptación física en Android por el usuario sobre origen aislado: P01–P10, C01–C12, voces, recuperación y sesión de 60 min. Registrar resultados y fallos sin declararlos aprobados por simulación. |
| 7.08 | Decisión de cierre: resolver bloqueos de aceptación, sincronizar documentación/PR y presentar recomendación de publicación; merge/publicación solo con autorización expresa. |

## Matriz de aceptación

| Riesgo | Evidencia |
|---|---|
| Web utilizable ante fallo offline | Navegación de temas/búsqueda, Flashcards y Práctica textual sin SW/IDB/voz; error recuperable cuando falten recursos sin red. |
| Recursos y actualizaciones | Shell y paquete íntegros, descarga explícita, cancelación, cuota/corrupción, actualización natural/limpieza selectiva y preservación de datos. Reutilizar regresiones F2/F3. |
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
- Regresión unitaria de 60 minutos con reloj controlado, mazo de una tarjeta, 60 rondas y final en el plazo original. Regresión UI del ciclo de Wake Lock con concesión/denegación simuladas y liberación al pausar, terminar, ocultar y salir. Suites manuales diferidas a 7.06, CI pendiente; el protocolo físico de arriba sigue siendo obligatorio.

## Siguiente

7.05. Mantener KISS, resolver solo defectos comprobados y reservar ejecución manual de suites para 7.06; la CI automática permanece activa. No modificar mazos, catálogo, despliegue ni main.
