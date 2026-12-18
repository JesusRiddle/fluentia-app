# Fase 4 — Motor TTS y voces locales

Estado: plan aprobado para iniciar 4.01; implementación pendiente. Baseline F3 d8686de6ff0fe86c3a6cff7b7fc43ee8f249c338, CI push 50358958936 y PR 50358967745 exitosas. F2/F3 Android físico diferido; no merge ni publicación.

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

## Deuda técnica F3

Revisar con pruebas focalizadas la cancelación mientras se espera el lock de lectores y la apertura de otra ventana durante limpieza de versiones anteriores. Son riesgos potenciales, no defectos confirmados; no bloquean inicio F4 según decisión del usuario. Si se confirma una regresión, corregir antes del cierre F4.

## Ejecución

Comenzar por 4.01, mantener cambios pequeños y guías sincronizadas; ejecutar verificaciones locales pertinentes por etapa y suites completas acumulativas al cierre. No marcar Android físico aprobado sin evidencia. Mantener PR #56 en borrador.
