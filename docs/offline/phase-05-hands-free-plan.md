# Fase 5 — Aprendizaje manos libres

6/6 etapas con cierre técnico aprobado; [evidencia](README.md#evidencia-técnica-consolidada). Validación física diferida.

## Contrato

- Vista opcional independiente, carga el mismo mazo de App; Flashcards y Práctica conservan sus flujos. `HandsFreeMode.jsx` integra `handsFreeSequence.js` y `handsFreeSession.js` con el motor TTS único.
- Inicio explícito. Instantánea de tarjetas válidas: español → pausa evocación → traducción → pausa entre tarjetas; ejemplos opcionales completos (español, pausa, objetivo) en la misma secuencia. No alterar marcas ni registrar progreso pedagógico por exposición.
- Configuración en memoria: duración 1–60 min (10 por defecto), pausas 0–60 s (5 s para recordar, 2 s entre tarjetas). Deadline propio incluye pausas, independiente de StudyTimer. Baseline F5: fin por plazo o secuencia completa. F6.06 integra [continuidad por rondas y checkpoints](phase-06-learning-plan.md#implementación-606), sin seleccionar automáticamente otros mazos. No garantiza una hora física sin interrupción; requiere dispositivo y voz operativos.
- Estados lista/reproduciendo/pausada/terminada/error y controles iniciar/pausar/continuar/detener. Una solicitud o espera activa; solo fin natural de audio avanza; generaciones invalidan eventos obsoletos. Reanudar repite segmento interrumpido.
- Verificar voces locales español/objetivo; pérdida de propietario, error o pausa nativa detienen/pausan sin salto. Visibilidad oculta/pagehide pausan preventivamente; retorno requiere gesto. Cambiar modo/idioma desmonta y cancela.
- Si falla voz o sesión, retorno directo al estudio textual, sin bloqueo web ni modificación de datos. F7.04 incorpora Wake Lock opcional durante reproducción visible; si no se concede o se revoca, mantener la pantalla encendida manualmente. No garantizar segundo plano/bloqueo, ni reanudación automática cuando vuelve la visibilidad.

## Etapas y pruebas

5.01 contrato; 5.02 secuencia/sesión; 5.03 controles/plazo; 5.04 integración/aislamiento; 5.05 ciclo de vida; 5.06 cierre. `verify-hands-free.mjs` prueba secuencia, pausas, fin natural, interrupción, cancelación, deadline y voces; Chromium comprueba ciclo de vida, reproducción simulada, fallback textual, marcas, Práctica y ancho de vista. Todo aprobado técnicamente; no evidencia física.

## Validación física diferida

Usar [origen aislado F3](phase-03-android-validation.md), verificar sonidos de español/objetivo en modo avión con Wi-Fi y USB desconectados. Probar en reposo:
- Sesión con/sin ejemplos, pausar a mitad de frase/espera, continuar, detener, cambio idioma/modo y plazo real.
- Cambiar app, bloquear/desbloquear, llamada y desconectar/reconectar Bluetooth. Registrar interrupción, pausa/error, recuperación explícita, ausencia de avance indebido; si no se detecta, registrar fallo/limitación.
- Regreso textual, preferencias y marcas. Registrar SHA, dispositivo/Android/Chrome, motor de voz, salida y resultado aprobado/falló/no ejecutado por caso.
No certificar funcionamiento bloqueado por simulación; no hacer pruebas de interrupción durante actividad que requiera atención. La aceptación física de una hora con audífonos y sin internet se completa en F7 según el [escenario objetivo](README.md#aceptación-del-objetivo-original-pendiente).
