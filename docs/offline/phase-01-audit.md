# Arquitectura y mantenimiento

| Capa | Responsabilidad |
|---|---|
| React/Vite | App, Home, búsqueda y tres modos de estudio; mazo e idioma compartidos |
| PWA | Manifiesto estático, shell Workbox, actualizaciones y reparación |
| Contenido | Descriptor generado, descarga verificable, Cache Storage e IndexedDB propios |
| Voz | Motor TTS central con propietario y voces locales |
| Datos de estudio | Preferencias, marcas y progreso independientes de descargas |

Node 22 >=22.13; versiones exactas de dependencias en el lockfile. CI de validación con permisos de lectura, Actions fijadas por SHA y checkout sin credenciales persistentes; no usar --force ni --legacy-peer-deps. Producción GitHub Pages bajo `/fluentia-app/`.

- Identidad estable de módulos/tarjetas, claves de preferencias y marcas, búsqueda, temporizador y aprendizaje. La posición no representa dominio.
- Proteger storage corrupto/denegado, APIs no disponibles y solicitudes obsoletas. Las marcas solo se escriben por cambios explícitos combinando el último valor disponible; no sincronización transaccional entre pestañas.
- Temporizador global independiente: cada pulsación suma 10 min, pulsación larga permite desactivar con confirmación; al vencer, alerta visual, chicharra y tres vibraciones si el dispositivo lo permite. No controla Manos libres.
- Mantener continuidad web con recursos offline/voz indisponibles y validar compatibilidad, integridad y regresiones. Ver [reglas transversales](README.md#reglas-transversales).
