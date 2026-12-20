# Validación física Android — Contenido

C01–C12 complementan [P01–P10](phase-02-android-validation.md) y la [prueba sin cable](phase-07-acceptance-plan.md#prueba-física-sin-cable).

## Preparación

Para descarga y uso normal, se puede usar el sitio publicado con conexión inicial. Para origen limpio, cancelación, borrado, fallo inducido o dos builds, usar el [origen aislado](phase-02-android-validation.md#origen-aislado-opcional-preparación-con-usb) con puerto 4174 y SHA exacto aprobado. `adb reverse tcp:4174 tcp:4174`; abrir **http://localhost:4174/fluentia-app/**. Modo avión, Wi-Fi apagado y USB físicamente desconectado durante la prueba offline.

## Casos

Abrir **Ajustes** desde temas para gestionar descargas, persistencia y limpieza. Cerrar no cancela una descarga; reabrir para consultar su estado.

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

Fecha, Android/Chrome, SHA/CI, origen, instalación, C01–C12 por separado de P01–P10, resultado aprobado/falló/no ejecutado, tiempo aproximado, espacio antes/después, errores y evidencia sin datos personales. Cerrar solo casos ejecutados; registrar compilación y limitaciones. En origen aislado, desinstalar únicamente PWA de prueba si se desea; `adb reverse --remove tcp:4174`, detener preview y deshabilitar depuración/revocar autorización temporal.
