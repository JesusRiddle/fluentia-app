# Fase 4 — Motor TTS y voces locales

Estado: cierre técnico aprobado en CI del HEAD decb6c0; Android físico diferido y deuda focalizada F3 pendiente.

## Etapas y aceptación

| Etapa | Dependencia | Entregable y criterio |
|---|---|---|
| 4.01 | F3 | Inventariar llamadas TTS, preferencias, idiomas, eventos y pruebas; contrato de estados, propiedad y errores antes de cambiar código. |
| 4.02 | 4.01 | Motor común con adaptador Web Speech API inyectable; ausencia de API no rompe aprendizaje. |
| 4.03 | 4.02 | Inventario dinámico de voces, voiceschanged, locales es/en/fr/it/pt/de; distinguir localService de evidencia física offline; sin fallback remoto silencioso. |
| 4.04 | 4.03 | Selección y preferencias compatibles con claves existentes; voz desaparecida, almacenamiento corrupto o denegado recuperables. |
| 4.05 | 4.02–4.04 | Un propietario de reproducción, cancelación, timeout, eventos tardíos y errores; ninguna reproducción simultánea ni avance por callback obsoleto. |
| 4.06 | 4.05 | Integrar Flashcards y Práctica sin alterar contenido, puntuación, marcas, temporizador ni sesión; alternativa textual siempre disponible. |
| 4.07 | 4.06 | Diagnóstico accesible de voces ausentes, no locales, errores y reintento por gesto; separar estado shell/contenido/audio. |
| 4.08 | 4.07 | Suites unitarias y Chromium con adaptador simulado, regresiones F1–F3 completas, lint/build y auditoría de dependencias. |
| 4.09 | 4.08 | Auditoría final, protocolo Android para seis idiomas en modo avión, evidencia CI push/PR del mismo HEAD y actualización de guías. |

## Restricciones

No descargar voces desde Fluentia, no añadir servicios remotos ni dependencias sin justificación. No prometer audio offline por localService ni por emulación. F5 conserva manos libres, bloqueo, suspensión, llamadas, Bluetooth y alternativa pantalla encendida; F6 conserva pedagogía y progreso. No modificar mazos, catálogo, despliegue ni main.

## Deuda técnica F3 (origen histórico)

Revisar con pruebas focalizadas la cancelación mientras se espera el lock de lectores y la apertura de otra ventana durante limpieza de versiones anteriores. Son riesgos potenciales, no defectos confirmados; no bloquean inicio F4 según decisión del usuario. La auditoría transversal F1–F5 corrigió y verificó ambos escenarios focalizados en 69cc574 ([push](https://github.com/JesusRiddle/fluentia-app/actions/runs/50393659612) y [PR](https://github.com/JesusRiddle/fluentia-app/actions/runs/50393668859)). Persiste el límite posterior al último censo de clientes, además de suspensión física; ver seguimiento.

## Ejecución

Continuar por la primera etapa pendiente, mantener cambios pequeños y guías sincronizadas; revisar cambios por etapa sin ejecutar suites; ejecutar pruebas acumulativas al cierre, o durante auditorías solicitadas. No marcar Android físico aprobado sin evidencia. Mantener PR #56 en borrador.

## Registro histórico de implementación

Los siguientes resultados conservan su contexto de ejecución; los pasos indicados como pendientes en cada etapa se completaron en las etapas siguientes salvo validación física y deuda explícita.

## Resultado 4.01 — Inventario y contrato

Baseline inspeccionado dde431a9d1cdf4371243105515f681f166c28caa; CI push 50360878160 y PR 50360891122 exitosas antes de F4.

- App.jsx: cancela síntesis al navegar/cambiar idioma; aviso de API ausente. Preferencias existentes: fluentia_settings_v1 (tema), fluentia_target_lang (idioma); autoPlay en memoria.
- StudyMode.jsx: palabra/frase, velocidad en memoria, pausa/reanudación, identificador de solicitud, temporizador de autoplay de 150 ms, cancelación al navegar/desmontar. Riesgo: eventos tardíos tras desmontaje y falta de timeout de reproducción; revisar captura de tarjeta en autoplay.
- PracticeMode.jsx: traducción de pregunta, autoplay diferido, repetición, velocidad en memoria, cancelación en cambio de pregunta/rango y cleanup; sin seguimiento de errores/eventos. Pregunta escrita opcional o automática si falta API.
- browserSafety.js detecta API, no voces; prepareSpeechText.js normaliza barras espaciadas sin alterar contenido visible. Ambos modos duplican locales en-US/fr-FR/it-IT/pt-BR/de-DE, sin selección explícita de voz ni español hablado.
- verify-pwa-learning.mjs simula speak/start/end y comprueba idioma/texto; no acredita audio físico. Mantener regresiones de ausencia de API, práctica textual, foco, temporizador, marcas y contenido offline.

Contrato para 4.02–4.07:
- Un motor compartido con adaptador inyectable; API mínima speak, cancel, pause, resume, consulta/suscripción de estado y voces. Sin dependencias nuevas. Mantener normalización existente.
- Estados idle, starting, speaking, paused, error; disponibilidad de API y voces separada del estado de reproducción. Cada solicitud tiene identificador y propietario; reemplazo cancela la anterior, cleanup solo cancela la propia; invalidar identificador antes de cancelar nativamente. Ignorar eventos tardíos, limpiar timeout y referencias en toda terminación; no avanzar por error/cancelación. Timeout de inicio y reproducción acotado, sin penalizar pausa voluntaria.
- Solicitud con texto no vacío, locale explícito y velocidad válida. Locales existentes más es-MX; coincidencia exacta preferida, luego mismo idioma. No elegir otro idioma ni voz remota silenciosamente. localService es indicio, no certificación offline; inventario inicialmente vacío puede cambiar con voiceschanged.
- Preferencias de voz por idioma en clave nueva versionada si se requieren; no alterar claves existentes ni persistir objetos nativos. Recuperar voz desaparecida, storage denegado/corrupto. No cambiar persistencia de velocidad/autoplay sin necesidad.
- Errores distinguibles: API ausente, voz local no disponible, gesto requerido, fallo nativo y timeout; cancelación normal no es error visible. Alternativa textual siempre accesible; reintento explícito. No tocar shell, contenido, puntuación ni temporizador.
- Pruebas diferidas: adaptador falso con eventos síncronos/tardíos, inventario vacío y cambiante, cancelación entre propietarios, timeout, excepciones, storage y seis locales; suites acumulativas al cierre. Android físico sigue diferido.

Siguiente: 4.02, implementar motor común sin integrar todavía los modos (4.06).

## Resultado 4.02

Motor base en `src/utils/ttsEngine.js` (5d4dbaa): adaptador Web Speech inyectable, instancia compartida, normalización, estado observable, propietario y generación, controles de reproducción y API ausente. No conectado aún a los modos. Inventario/selección local en 4.03–4.04; robustez de cancelación, excepciones, eventos y timeout en 4.05. No usar el motor en UI hasta completar esas etapas. Pruebas diferidas al cierre por decisión del usuario. Siguiente: 4.03.

## Resultado 4.03

Inventario dinámico en `src/utils/ttsEngine.js` (ac5e5d3): seis locales centralizados, consulta de voces y suscripción a voiceschanged con cleanup, coincidencia exacta antes de variante del mismo idioma, clasificación localService estricta y selección explícita de voz local. Sin voz local compatible, el motor informa local-voice-unavailable y no llama speak. Inventario vacío o consulta fallida se trata como no disponible; se vuelve a consultar al reproducir. No acredita audio físico ni garantiza que el sistema operativo no use red. Preferencias y recuperación de voz desaparecida quedan en 4.04; integración UI en 4.06. Pruebas acumulativas pendientes. Siguiente: 4.04.

## Resultado 4.04

Preferencias en `src/utils/ttsEngine.js` (26ad25f): clave independiente `fluentia_tts_voices_v1`, identificador serializable por URI/locale/nombre, selección por idioma y restablecimiento automático mediante null. Solo admite voces locales compatibles del inventario actual. Si desaparece la preferida, usa otra local compatible sin borrar la preferencia original; si no hay ninguna, informa error sin fallback remoto. Storage corrupto/denegado no impide selección en memoria. Conserva claves previas, velocidad y autoplay. UI de selección pendiente de integración; pruebas acumulativas al cierre. Siguiente: 4.05.

## Auditoría intermedia 4.01–4.04

Revisión estática del HEAD eff3f9d y correcciones c7c5b35. 4.01: contrato congruente con separación shell/contenido/audio y conservación de preferencias F1–F3. 4.02: comprobar métodos esenciales del adaptador y evitar propagación de excepción al cancelar; no iniciar otra solicitud si falla cancelación. 4.03: tolerar locales inválidos y entradas nulas; usar locale real de voz seleccionada para variantes regionales. 4.04: normalizar locale en identificador persistido y tolerar objetos de voz inválidos. No hay migración necesaria de preferencias de producción: motor aún no integrado. En 4.05 completar timeout, excepciones de pausa/reanudación, estados y cancelación; en 4.06 adaptar mocks existentes a voces explícitas y preservar pregunta escrita, autoplay, marcas y temporizador. No se ejecutaron suites en esta auditoría estática; validación acumulativa pendiente. No se certifica Android. Siguiente 4.05.

## Resultado 4.05

Motor (cac2eac): invalidación de generación y limpieza de timeout antes de cancelación nativa, rechazo de control de otro propietario, timeout de inicio de 10 s y reproducción ajustada a longitud/velocidad (15–300 s), suspendido durante pausa y reiniciado al reanudar. Excepciones nativas recuperables, cancelación/interrupción normal sin error visible, gesto requerido distinguible y eventos tardíos descartados. Sin avance pedagógico desde callbacks. Límites provisionales sujetos a validación acumulativa; si cancelación nativa falla, no iniciar otra solicitud. Siguiente 4.06: integrar modos y reemplazar llamadas directas, conservar alternativa textual y adaptar mocks. Pruebas diferidas.

## Resultado 4.06

Integración StudyMode (5d0b622), PracticeMode (6a73bdc) y App (0659730): motor único, propietarios por montaje, suscripción React al estado, cancelación al navegar/desmontar, locales centralizados y alternativa escrita en práctica ante ausencia de voz o error. Sin cambios intencionales en contenido, puntuación, marcas ni temporizador de sesión. Selección visual y diagnóstico accesible en 4.07. Los mocks Chromium anteriores requieren inventario de voces locales explícito en 4.08; no se ejecutaron suites. Siguiente 4.07.

## Resultado 4.07

VoiceControl (d1893aa) integrado en App (02682b2): sección independiente de pronunciación, selección automática o explícita por seis idiomas, actualización manual y por voiceschanged, mensajes de API ausente, voces locales ausentes/no locales, timeout, gesto requerido y fallo genérico. Reintento mediante controles existentes; alternativa textual preservada. Español configurable para el motor, sin añadirlo al catálogo de idiomas objetivo ni incorporar nuevos contenidos hablados. Validación accesible y visual pendiente de suites 4.08. Siguiente 4.08: pruebas acumulativas y regresiones.

## Validación 4.08 en curso

Prueba unitaria del motor 3403d37, mock Chromium con voces explícitas e1d880d y CI acumulativa 16f3426. Pendiente comprobar resultados push/PR, corregir fallos y ampliar cobertura de timeout, diagnóstico visual y riesgos residuales F3 antes de cerrar 4.08. No avanzar 4.09 sin evidencia.

## Auditoría intermedia 4.01–4.07 durante 4.08

HEAD revisado 9b68037. CI anterior 50367200772: unidad TTS aprobada, lint falló por refs durante render; propietarios corregidos con estado estable (5642323, 9b68037). Revisión estática del motor y modos: retención de utterance nativa, guardia de inicio cancelado y prioridad de API ausente (6334b0f); restablecimiento de preferencia sin voces y simplificación de diagnóstico (e325242). Contrato F1–F3 preservado por alcance de cambios; no implica regresiones aprobadas. Pendiente CI del nuevo HEAD, cobertura timeout y diagnóstico visual, riesgos residuales F3. No avanzar 4.09 hasta validar.

## Cierre candidato 4.08–4.09

CI push 50368581385 y PR 50368591628 exitosas en 141925f (unidad, lint, build, auditoría de dependencias y 13 suites Chromium). Timeout virtual añadido en aa98c45; diagnóstico de selección/reset añadido a regresión Chromium. Los dos riesgos focalizados F3 siguen sin evidencia específica; conservar como deuda explícita, no como pruebas aprobadas. Cierre técnico condicionado a CI verde del HEAD final.

### Protocolo Android físico (diferido)

1. Registrar modelo, Android, navegador, versión instalada y motor de voz. Descargar contenido y voces desde ajustes del sistema con conexión.
2. Activar modo avión, desactivar Wi-Fi y reabrir PWA. Confirmar shell y contenido disponibles por separado.
3. Para en-US, fr-FR, it-IT, pt-BR y de-DE: elegir voz local, reproducir palabra y ejemplo, repetir en práctica; comprobar sonido audible, pausa, reanudación, cancelación y navegación. Para es-MX comprobar voz del sistema offline y detección/selección en Fluentia; desde F5 reproducir también español en Manos libres.
4. Retirar una voz o elegir idioma sin voz local; comprobar diagnóstico y alternativa escrita, sin fallback remoto. Restaurar voz y reintentar por gesto.
5. Registrar aprobado/fallido/no probado por idioma, modo y dispositivo. No inferir audio físico de localService o Chromium. Bloqueo de pantalla, llamadas y Bluetooth pertenecen a F5.

## Cierre técnico

HEAD decb6c04a704be53177914f72a2c675613c55377: push 50369490360 y PR 50369495407 exitosos. 4.01–4.09 cerradas técnicamente; Android físico y deuda focalizada F3 no certificados. [F5](phase-05-hands-free-plan.md) también cerrada técnicamente; F6 pendiente de autorización. No merge ni despliegue.
