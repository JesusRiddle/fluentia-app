# Voz local — Motor TTS

## Contrato

- Motor único `src/utils/ttsEngine.js` con adaptador Web Speech inyectable; locales es-MX, en-US, fr-FR, it-IT, pt-BR, de-DE. `prepareSpeechText.js` transforma separador ` / ` sin editar texto visible. No voces descargadas por Fluentia, servicios remotos ni fallback silencioso.
- Inventario dinámico (voiceschanged y actualización manual). Solo voces localService === true del idioma compatible, coincidencia exacta preferida; fallback únicamente a otra voz local del mismo idioma. localService no acredita audio offline.
- Preferencia independiente `fluentia_tts_voices_v1` por idioma (URI/locale/nombre); automática/restablecimiento, voz desaparecida, storage corrupto/denegado recuperables. No cambiar claves previas.
- Estados idle, starting, speaking, paused, error; propietario y generación por solicitud, reemplazo/cancelación invalidan callbacks tardíos. Cleanup solo propio; no nueva síntesis si falla cancelar. API speak/cancel/pause/resume/consulta y suscripción. Timeout inicio 10 s, reproducción 15–300 s por texto/velocidad, suspendido en pausa voluntaria. `onComplete` solo fin natural, nunca error/interrupción.
- StudyMode y PracticeMode comparten motor sin alterar marcas/puntuación/temporizador. Auto-Play de Flashcards: al voltear, palabra objetivo y ejemplo objetivo disponible tras un segundo desde fin natural; controles manuales independientes. Cancelar la secuencia al navegar, voltear, desactivar Auto-Play, ocultar la app, desmontar o iniciar otro audio. VoiceControl separa diagnóstico de shell/contenido, errores de API, voz ausente, gesto requerido, timeout y fallo genérico; recuperación por gesto y alternativa textual.
- La configuración de español se usa en Manos libres. No prometer reproducción física con pantalla apagada.

## Regresiones

`verify-tts-engine.mjs` valida seis locales, selección, desaparición, storage, propietarios, eventos tardíos y timeout; Chromium usa voz simulada.

## Protocolo Android físico

Usar [prueba sin cable](phase-07-acceptance-plan.md#prueba-física-sin-cable) en producción o candidato aislado con SHA aprobado; registrar Chrome y motor de voz.
1. Descargar contenido y voces desde ajustes del sistema con internet; modo avión, Wi-Fi apagado y USB desconectado.
2. Para los cinco idiomas objetivo: elegir voz local, oír palabra/ejemplo y repetir Práctica; pausa, reanudación, cancelación y navegación.
3. Español: detección/selección y audio audible en Manos libres.
4. Retirar voz o elegir idioma sin voz local: diagnóstico y texto sin fallback remoto; restaurar y reintentar.
5. Registrar resultado por idioma/modo/dispositivo; no inferir audio de localService o CI. Bloqueo/llamadas/Bluetooth en [Manos libres](phase-05-hands-free-plan.md#validación-física).
