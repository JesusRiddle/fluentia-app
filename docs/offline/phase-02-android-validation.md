# 2.10 — Validación física Android

Estado: pendiente de ejecución en dispositivo, diferida por decisión del usuario el 18/12/2026; F3 autorizada sin dar por aprobada 2.10. [PR #56](https://github.com/JesusRiddle/fluentia-app/pull/56) en borrador; no merge ni publicación.

## Entorno local aislado (preferente)

Requiere computadora con Node 22 >=22.13, Git, Android SDK Platform Tools (adb), cable USB de datos y Chrome Android. No instalar APK ni certificado, no publicar servidor en internet. El navegador considera http://localhost un contexto potencialmente confiable; adb reverse transporta la conexión al servidor local de la computadora. La disponibilidad de instalación nativa depende de Chrome y debe comprobarse.

En computadora, clonar en una carpeta nueva para no alterar trabajo existente:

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

La baseline F2 fijada tiene [CI aprobada](https://github.com/JesusRiddle/fluentia-app/actions/runs/50249902592). Así P06 sigue comprobando ausencia de descarga aunque F3 ya avance en la rama. Usar puerto/origen de prueba exclusivo, sin datos previos; verificar el servidor correcto y, si ya hubo una instalación de esa prueba, desinstalarla y limpiar únicamente su origen reservado tras confirmar que no lo comparte otra app. Si se utiliza un build acumulativo, adaptar P03/P06 al estado sin paquete descargado y probar también el paquete completo según el plan F3. Anotar SHA y confirmar CI aprobada para el código correspondiente antes de probar. Mantener el servidor en ejecución. En el Samsung, habilitar opciones de desarrollador y depuración USB temporalmente. Conectar al equipo propio y autorizar su huella RSA. En otra terminal:

```bash
adb devices
adb reverse tcp:4173 tcp:4173
adb reverse --list
```

Si hay varios dispositivos, seleccionar explícitamente con adb -s SERIAL. Abrir Chrome en el teléfono: http://localhost:4173/fluentia-app/ (no la URL publicada). Confirmar que corresponde al build local y que aparece «Aplicación base disponible sin conexión». Si no aparece, registrar error; no cambiar flags de seguridad de Chrome. Si la instalación nativa no está disponible por USB/localhost, usar un origen HTTPS de pruebas distinto de producción, previa autorización, y repetir desde un origen limpio.

## Protocolo

| ID | Acción | Resultado esperado | Estado |
|---|---|---|---|
| P01 | Chrome: instalar desde control de Fluentia o menú | Instalación nativa e icono correcto; distinguir simple acceso directo | Pendiente |
| P02 | Abrir desde lanzador | Standalone, sin barra de dirección normal | Pendiente |
| P03 | Esperar indicador shell listo | Inventario del shell confirmado; sin paquete de mazos ni gestión de descarga de voces por Fluentia | Pendiente |
| P04 | Modo avión y Wi-Fi apagado; desconectar USB | App sigue abierta; comprobar indicador orientativo y ausencia de acceso al servidor (modo avión solo no corta adb reverse) | Pendiente |
| P05 | Cerrar app desde recientes y pestañas del origen, reabrir icono aún sin USB/red; registrar si Android mantiene proceso | Arranque offline, catálogo visible, búsqueda de temas funcional | Pendiente |
| P06 | Abrir mazo no visitado y búsqueda global no cargada | Error claro, sin falso contenido descargado | Pendiente |
| P07 | Reconectar USB, restablecer adb reverse si es necesario, quitar modo avión | Reintentar carga y abrir contenido real; verificar servidor incluso si navigator.onLine no refleja adb reverse | Pendiente |
| P08 | Saludos: voltear tarjeta, reproducir palabra/frase en idiomas disponibles | Audio audible online; registrar idiomas y fallos | Pendiente |
| P09 | Iniciar temporizador de 10 min, cambiar foco y regresar; dejar vencer | Cuenta basada en plazo, aviso, alarma/vibración físicas; registrar si el sistema suspende ejecución | Pendiente |
| P10 | Revisar tema, legibilidad, controles y TalkBack básico | Sin bloqueo ni controles inaccesibles en flujo principal | Pendiente |

Registrar también si Chrome ofrece una instalación o solo acceso directo, y si el relanzamiento usa un proceso persistente o uno nuevo; no equiparar cierre desde recientes a reinicio de todo Chromium. No probar el bloqueo como garantía de voz offline: F4/F5 lo estudian. Si se quiere probar recuperación, usar únicamente el origen de prueba reservado (localhost:4173 por defecto); nunca borrar datos globales de Chrome. No provocar expulsión, llenar almacenamiento ni cambiar flags de seguridad en el dispositivo de uso diario; registrar los casos no reproducibles. Registrar fallos, no convertir ausencia de evidencia en éxito. Si el teléfono queda sin conexión al servidor local durante P04–P06, es el objetivo.

## Registro de resultados

- Fecha:
- Dispositivo / versión Android:
- Chrome:
- SHA y CI:
- Origen de prueba:
- P01–P10 (aprobado / falló / no ejecutado, observaciones):
- Evidencias opcionales: capturas sin datos personales.

## Limpieza

Desinstalar solo la app de prueba si se desea, quitar el mapeo con `adb reverse --remove tcp:4173`, detener preview y deshabilitar depuración USB/revocar autorización si ya no se usa. No borrar datos de Fluentia publicada.

Tras evidencia física, actualizar matriz y seguimiento, revisar PR/CI y cerrar 2.10 únicamente si cumple. F3 cuenta con [protocolo adicional C01–C12](phase-03-android-validation.md); validar acumulativamente sin dar por cumplida ninguna comprobación física. No integrar ni publicar sin evidencia y autorización.
