# Validación física Android — Shell e instalación

P01–P10. Para una prueba de uso normal sin cable, usar la PWA publicada con el procedimiento de [aceptación integral](phase-07-acceptance-plan.md#prueba-física-sin-cable). Para pruebas destructivas, origen limpio, versiones alternativas o candidato no publicado, usar únicamente origen aislado.

## Origen aislado opcional (preparación con USB)

Equipo propio, Git, Node 22 >=22.13, Android SDK Platform Tools (adb), cable USB de datos y Chrome Android. Obtener un SHA exacto aprobado al cierre del lote; no desplegar una rama de pruebas. Se puede usar el artefacto validado en lugar de reconstruirlo.

```bash
git clone https://github.com/JesusRiddle/fluentia-app.git fluentia-pwa-test
cd fluentia-pwa-test
git checkout --detach SHA_APROBADO
git rev-parse HEAD
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Sustituye SHA_APROBADO por el SHA real. Habilita depuración USB temporal y autoriza huella RSA del equipo propio:

```bash
adb devices
adb reverse tcp:4173 tcp:4173
adb reverse --list
```

Elegir dispositivo con `adb -s SERIAL` si hay varios. Abrir Chrome en **http://localhost:4173/fluentia-app/**, origen reservado sin datos previos. Si localhost no permite instalación nativa, registrar limitación y usar HTTPS aislado autorizado; no APK, certificado ni flags. Para contenido usar puerto 4174 con las mismas instrucciones.

## Casos

Abrir **Ajustes** para comprobar conectividad, instalación y shell. Cerrar el diálogo antes de estudiar.

| ID | Acción y aceptación |
|---|---|
| P01 | Instalar mediante Chrome/control; icono e instalación nativa, distinguir acceso directo. |
| P02 | Abrir desde lanzador; standalone sin barra de navegación normal. |
| P03 | Confirmar shell listo y contenido no descargado; no descarga de voces. |
| P04 | Modo avión, Wi-Fi apagado, USB desconectado; comprobar que servidor es inaccesible. |
| P05 | Cerrar recientes y pestañas del origen; reabrir sin red, catálogo/búsqueda de temas disponibles. Registrar si el proceso sobrevivió. |
| P06 | Abrir mazo no visitado e índice no cargado; error claro, sin falso ready. |
| P07 | Reconectar, restablecer adb reverse si se usa el origen aislado y reintentar; contenido real accesible. Indicador de red orientativo. |
| P08 | Flashcards: palabra/frase audible online, anotar idiomas. |
| P09 | Temporizador 10 min, perder/recuperar foco, vencimiento, aviso, alarma y vibración reales; registrar suspensión. |
| P10 | Tema, legibilidad, controles, TalkBack básico; registrar fallos. |

Modo avión por sí solo no corta adb reverse: **desconectar físicamente cable**. No provocar expulsión, llenar almacenamiento ni borrar datos de otros orígenes.

## Registro y limpieza

Fecha, dispositivo/Android/Chrome, SHA y CI, origen, tipo de instalación, P01–P10 (aprobado/falló/no ejecutado), condiciones y evidencia sin datos personales. Cerrar cada caso solo con evidencia real, sin extrapolar al sitio publicado. Tras prueba aislada, desinstalar solo app de prueba si se desea, `adb reverse --remove tcp:4173`, detener preview, deshabilitar depuración/revocar autorización. No borrar Fluentia publicada.
