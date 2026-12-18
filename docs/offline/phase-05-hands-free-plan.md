# Fase 5 — Aprendizaje manos libres

Estado: 6/6 etapas aprobadas técnicamente en cc0205f ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50380564362) y [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50380572147)). CI de referencia antes de auditoría: 8ea47ac, push 50378573191 y PR 50378576709 exitosos. Baseline técnica F4 decb6c0, CI push 50369490360 y PR 50369495407 aprobadas. Android físico y deuda focalizada F3 pendientes.

## Etapas cerradas técnicamente (6/6)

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

## Contrato 5.01 — aprobado para implementación

- App selecciona el modo y carga el mismo mazo; manos libres será una vista opcional independiente, con propietario TTS propio. Salir, cambiar idioma o mazo cancela sesión y pausas. Flashcards y Práctica conservan sus flujos.
- StudyMode usa traducciones, ejemplos y filtros existentes; PracticeMode usa preguntas propias. La sesión manos libres toma una instantánea de tarjetas válidas del mazo, sin alterar marcas ni respuestas. Secuencia: español, pausa de evocación, traducción, pausa entre tarjetas. Ejemplos opcionales solo si existen.
- StudyTimer es una alarma global independiente basada en deadline; no reutilizar su alarma como controlador de sesión. Duración configurable hasta 60 minutos, con deadline propio; detener al agotarse o completar la secuencia.
- ttsEngine es el único motor. Actualmente idle también representa cancelación/interrupción; 5.02 debe exponer finalización natural inequívoca por solicitud, sin romper consumidores actuales. Solo finalización natural permite avanzar; error, interrupción o pérdida de propietario detienen o pausan sin saltar contenido.
- Estados de sesión: lista, reproduciendo, pausada, terminada, error. Una sola solicitud y una sola espera activas; invalidar generación antes de cancelar. Reanudar repite el segmento interrumpido, sin duplicar avance. No iniciar automáticamente al montar.
- Verificar voces locales de ambos idiomas antes de iniciar; si faltan, mostrar explicación y regreso al estudio textual. No requerir instalación ni descarga para mazos disponibles online.
- Visibilidad y suspensión: pausa conservadora cuando se detecte pérdida de continuidad; no recuperar reproducciones atrasadas en ráfaga. Bloqueo, llamadas y Bluetooth requieren comprobación física. No garantizar continuidad con pantalla apagada.
- Sin persistir progreso pedagógico nuevo ni modificar almacenamiento de estudio. Configuración de sesión en memoria inicialmente; F6 conserva su alcance.

Aceptación: inicio explícito, secuencia ordenada, pausas configurables, fin seguro, ausencia de avance por cancelación/error, aislamiento de otros modos, navegación y cambio de idioma seguros, recuperación textual y web online. Validación acumulativa en 5.06.

5.02: `ttsEngine.speak` admite `onComplete` exclusivamente para fin natural; `handsFreeSequence.js` construye segmentos y pausas configurables; `handsFreeSession.js` ejecuta secuencialmente, verifica voces locales y detiene ante interrupciones. Integración visual realizada en 5.03–5.04.

5.03: controlador con inicio, pausa, reanudación y detención; deadline de 1–60 minutos (10 por defecto, incluye pausas). `HandsFreeMode.jsx` ofrece configuración y controles independientes, con limpieza al desmontar. Vista conectada en 5.04; validación acumulativa aprobada en 5.06.

5.04: Home y App ofrecen manos libres como tercer modo, con carga de mazo compartida, limpieza al salir o cambiar idioma y retorno directo a Flashcards. Sin cambios de almacenamiento. Aislamiento funcional verificado en 5.06.

5.05: pausa preventiva al ocultar el documento o recibir pagehide; reanudación explícita, sin reproducción automática al volver. Pantalla encendida recomendada. La comprobación física de llamadas, Bluetooth y bloqueo sigue diferida.

5.05 adicional: pausa nativa TTS cancela el segmento sin avanzar; deadline comprobado antes del avance. Protocolo físico pendiente: iniciar sesión en Android, bloquear/desbloquear, recibir llamada, desconectar/reconectar Bluetooth y cambiar de aplicación; comprobar ausencia de avance indebido, reanudación explícita o salida textual y conservación de preferencias. No afirmar continuidad con pantalla bloqueada. Ejecutar junto con validación física diferida.

5.06: corregida carrera entre publicación idle y finalización natural (invalidar generación antes de programar el siguiente segmento); interrupción por otro propietario durante la pausa; entradas numéricas vacías y explicación del ciclo de vida. Añadido verificador de secuencia/sesión y ampliada regresión Chromium de aprendizaje: reproducción completa, pausa/reanudación, pagehide, voces ausentes, retorno textual, persistencia de repaso y Práctica. Suite acumulativa F1–F5 aprobada en cc0205f ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50380564362) y [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50380572147)). Ambos jobs completaron todos los pasos: unidad TTS/manos libres, lint, build, integridad de shell/contenido, buscador, npm audit (umbral alto), identidad y trece suites Chromium. Web Speech simulado, no evidencia de audio físico. No se modifican mazos, catálogo, despliegue ni dependencias.

Cierre técnico completo. CI documental 4ef8866 aprobada (push 50392456241 y PR 50392468912). Auditoría transversal F1–F5 registrada en el seguimiento; F6 no iniciada. Protocolo físico Android diferido, incluido bloqueo, llamadas y Bluetooth; riesgos focalizados F3 permanecen abiertos.

## Validación física diferida

Usar origen de prueba aislado y SHA aprobado según [protocolo Android F3](phase-03-android-validation.md); confirmar voces audibles de español y del idioma objetivo sin red con Wi-Fi y USB desconectados. Casos: sesión con pausas y ejemplos activados/desactivados; detener/reanudar a mitad de frase o espera; cambiar idioma y modo; pasar otra app a primer plano; bloquear/desbloquear; recibir llamada; desconectar/reconectar Bluetooth; comprobar plazo real, estado y ausencia de avance indebido. Si el audio se interrumpe, registrar pausa/error y recuperación manual; si no se detecta la interrupción, registrar fallo o limitación sin prometer continuidad. Comprobar retorno textual, preferencias y repasos. Registrar SHA, Android, Chrome, motor de voz, salida de audio y resultado por caso (aprobado/fallido/no ejecutado). No inducir llamadas o desconexiones durante actividad que requiere atención; probar primero en reposo. No ejecutar desde producción.
