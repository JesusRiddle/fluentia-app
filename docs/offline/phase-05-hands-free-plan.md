# Manos libres — Sesión, audio y continuidad

## Contrato

- Vista opcional independiente, carga el mismo mazo de App; Flashcards y Práctica conservan sus flujos. `HandsFreeMode.jsx` integra `handsFreeSequence.js` y `handsFreeSession.js` con el motor TTS único.
- Inicio explícito. Instantánea de tarjetas válidas: español → pausa evocación → traducción → pausa entre tarjetas; ejemplos opcionales completos (español, pausa, objetivo) en la misma secuencia. No alterar marcas ni registrar progreso pedagógico por exposición.
- Configuración en memoria: duración 1–60 min (10 por defecto), pausas 0–60 s (3 s para recordar, 2 s entre tarjetas). Deadline propio incluye pausas, independiente de StudyTimer. La sesión continúa por rondas hasta el plazo; [selección y checkpoints](phase-06-learning-plan.md#selección-ambigüedad-y-sesiones), sin seleccionar automáticamente otros mazos. No garantiza una hora física sin interrupción; requiere dispositivo y voz operativos.
- Estados lista/reproduciendo/pausada/terminada/error y controles iniciar/pausar/continuar/detener. Una solicitud o espera activa; solo fin natural de audio avanza; generaciones invalidan eventos obsoletos. Reanudar repite segmento interrumpido. Durante la sesión, resumen de configuración, tiempo restante, ronda, barra de tiempo transcurrido (incluidas pausas) y barra de segmentos de la ronda; no representan aprendizaje alcanzado. Controles de reproducción destacados.
- Verificar voces locales español/objetivo; pérdida de propietario, error o pausa nativa detienen/pausan sin salto. Visibilidad oculta/pagehide pausan preventivamente; retorno requiere gesto. Cambiar modo/idioma desmonta y cancela.
- Si falla voz o sesión, retorno directo al estudio textual, sin bloqueo web ni modificación de datos. Se solicita Wake Lock opcional una vez por tramo de reproducción visible; se libera al pausar, terminar, ocultar, pagehide, error o desmontar, incluso si la solicitud se resuelve tarde; si no se concede o se revoca, mantener la pantalla encendida manualmente. No garantizar segundo plano/bloqueo, ni reanudación automática cuando vuelve la visibilidad.

## Regresiones

`verify-hands-free.mjs` prueba secuencia, pausas, fin natural, interrupción, cancelación, deadline, rondas y voces; Chromium comprueba ciclo de vida, Wake Lock, recuperación, reproducción simulada, fallback textual, marcas, Práctica y ancho de vista. No evidencia física.

## Validación física

Usar [prueba sin cable](phase-07-acceptance-plan.md#prueba-física-sin-cable), verificar sonidos de español/objetivo en modo avión con Wi-Fi y USB desconectados. Probar en reposo:
- Sesión con/sin ejemplos, pausar a mitad de frase/espera, continuar, detener, cambio idioma/modo y plazo real.
- Cambiar app, bloquear/desbloquear, llamada y desconectar/reconectar Bluetooth. Registrar interrupción, pausa/error, recuperación explícita, ausencia de avance indebido; si no se detecta, registrar fallo/limitación.
- Regreso textual, preferencias y marcas. Registrar SHA, dispositivo/Android/Chrome, motor de voz, salida y resultado aprobado/falló/no ejecutado por caso.
No certificar funcionamiento bloqueado por simulación; no hacer pruebas de interrupción durante actividad que requiera atención. La aceptación física de una hora con audífonos y sin internet sigue pendiente según el [escenario objetivo](phase-07-acceptance-plan.md#prueba-física-sin-cable).
