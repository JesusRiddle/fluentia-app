# Fase 3 — Validación física acumulativa

Aceptación física en curso; evidencias por SHA en el PR #56. Complementa [F2 P01–P10](phase-02-android-validation.md), [F4 audio](phase-04-tts-plan.md#protocolo-android-físico-diferido) y [F5 manos libres](phase-05-hands-free-plan.md#validación-física-diferida).

## Preparación

Usar instrucciones F2 con la rama acumulativa fijada a SHA con CI push/PR aprobadas y puerto distinto 4174. En carpeta nueva:

```bash
git clone --branch feature/offline-learning https://github.com/JesusRiddle/fluentia-app.git fluentia-f3-test
cd fluentia-f3-test
git checkout --detach SHA_APROBADO
git rev-parse HEAD
npm ci
npm run lint
npm run build
node scripts/verify-pwa-build.mjs
npm run preview -- --host 127.0.0.1 --port 4174 --strictPort
```

Sustituir SHA_APROBADO por el commit exacto. En otro terminal, `adb devices`, `adb reverse tcp:4174 tcp:4174`, `adb reverse --list`. Abrir **http://localhost:4174/fluentia-app/**. Origen de prueba exclusivo; no flags ni producción. Modo avión + Wi-Fi apagado + USB físicamente desconectado para confirmar ausencia de servidor.

## Casos

En compilaciones con engranaje, abrir **Ajustes** desde temas para gestionar descargas, persistencia y limpieza. Cerrar no cancela una descarga; reabrir para consultar su estado.

| ID | Acción y aceptación |
|---|---|
| C01 | Instalar/abrir desde origen limpio: shell listo, contenido no descargado, conteos/bytes según descriptor, sin permisos automáticos. |
| C02 | Sin descarga y sin red: catálogo disponible, mazo/índice no visitado con error y reintento. |
| C03 | Iniciar y cancelar descarga antes de commit; sin parcial publicado; reintento. Si termina antes, no ejecutado. |
| C04 | Descargar por gesto; ready solo al verificar todos los archivos; persistencia opcional y resultado honesto. |
| C05 | Sin red: mazo nunca visitado, cinco idiomas, Flashcards textuales, avance y marca. |
| C06 | Buscar en cada idioma, tarjeta exacta, retorno y Práctica textual. |
| C07 | Cerrar recientes/pestañas, reabrir icono sin red; paquete, búsqueda, marcas e idioma conservados. Registrar proceso. |
| C08 | Dos ventanas si es posible: operación propia/ajena, estado ocupado/actualizado; sesión y temporizador sin recargas. |
| C09 | Sin red: cancelar y confirmar borrado; no perder shell, repaso, ajustes; no retener índice borrado. Descargar/reparar solo al reconectar. |
| C10 | Reconectar, descargar; cortar servidor/USB durante descarga si es reproducible; error/cancelación y recuperación, sin publicación parcial. |
| C11 | Dos builds aprobados en origen aislado con fixture de contenido distinto: conservar A mientras B espera, cerrar todas ventanas, B no usa A, fallo de B conserva A; limpiar A solo después de B lista y cierre de otras ventanas. |
| C12 | Tema, orientación, texto, TalkBack, foco, progreso y confirmaciones, sin desbordamiento; no certificar WCAG. |

No llenar storage ni provocar expulsión en teléfono de uso diario; cuota/corrupción o fixture no reproducibles se registran no ejecutados, no aprobados por CI.

## Registro y limpieza

Fecha, Android/Chrome, SHA/CI, origen, instalación, C01–C12 por separado de P01–P10, resultado aprobado/falló/no ejecutado, tiempo aproximado, espacio antes/después, errores y evidencia sin datos personales. Cerrar solo casos ejecutados; mantener integración/publicación condicionadas. Desinstalar únicamente PWA de prueba si se desea; `adb reverse --remove tcp:4174`, detener preview y deshabilitar depuración/revocar autorización temporal.
