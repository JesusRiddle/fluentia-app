# 2.10 — Validación Android

Aceptación física en curso; evidencias por SHA en el PR #56. Aplican P01–P10 y [C01–C12](phase-03-android-validation.md), audio F4 y Manos libres F5. No publicar ni probar sobre producción.

## Entorno local aislado

Computadora propia, Git, Node 22 >=22.13, Android SDK Platform Tools (adb), cable USB de datos, Chrome Android. Baseline F2 fija: `ab7ba634dcaa60fb1dc16b687527ed35d4f1c821` ([CI](https://github.com/JesusRiddle/fluentia-app/actions/runs/50249902592)); alternativamente SHA acumulativo con CI push/PR verdes, casos P03/P06 sin paquete descargado.

```bash
git clone --branch feature/offline-learning https://github.com/JesusRiddle/fluentia-app.git fluentia-pwa-test
cd fluentia-pwa-test
git checkout --detach ab7ba634dcaa60fb1dc16b687527ed35d4f1c821
git rev-parse HEAD
npm ci
npm run lint
npm run build
node scripts/verify-pwa-build.mjs
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

En otro terminal, habilitar depuración USB temporal y autorizar huella RSA del equipo propio:

```bash
adb devices
adb reverse tcp:4173 tcp:4173
adb reverse --list
```

Elegir dispositivo con `adb -s SERIAL` si hay varios. Abrir Chrome en **http://localhost:4173/fluentia-app/**, origen reservado sin datos previos. Si localhost no admite instalación nativa, registrar fallo y solicitar HTTPS de pruebas aislado autorizado. No instalar APK/certificado, publicar, cambiar flags ni limpiar datos globales.

## Casos

En compilaciones con engranaje, abrir **Ajustes** para comprobar conectividad, instalación y shell. Cerrar el diálogo antes de estudiar.

| ID | Acción y aceptación |
|---|---|
| P01 | Instalar mediante Chrome/control; icono e instalación nativa, distinguir acceso directo. |
| P02 | Abrir desde lanzador; standalone sin barra de navegación normal. |
| P03 | Confirmar shell listo y contenido no descargado; no descarga de voces. |
| P04 | Modo avión, Wi-Fi apagado, USB desconectado; comprobar que servidor es inaccesible. |
| P05 | Cerrar recientes y pestañas del origen; reabrir sin red, catálogo/búsqueda de temas disponibles. Registrar si el proceso sobrevivió. |
| P06 | Abrir mazo no visitado e índice no cargado; error claro, sin falso ready. |
| P07 | Reconectar, restablecer adb reverse y reintentar; contenido real accesible. Indicador de red orientativo. |
| P08 | Flashcards: palabra/frase audible online, anotar idiomas. |
| P09 | Temporizador 10 min, perder/recuperar foco, vencimiento, aviso, alarma y vibración reales; registrar suspensión. |
| P10 | Tema, legibilidad, controles, TalkBack básico; registrar fallos. |

Modo avión por sí solo no corta adb reverse: **desconectar físicamente cable**. No provocar expulsión, llenar almacenamiento ni borrar datos de otros orígenes.

## Registro y limpieza

Fecha, dispositivo/Android/Chrome, SHA y CI, origen, tipo de instalación, P01–P10 (aprobado/falló/no ejecutado), condiciones y evidencia sin datos personales. Cerrar 2.10 solo con evidencia real. Tras prueba, desinstalar solo app de prueba si se desea, `adb reverse --remove tcp:4173`, detener preview, deshabilitar depuración/revocar autorización. No borrar Fluentia publicada.
