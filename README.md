# Fluentia

Versión 1.1.2 · PWA actualizable.

Vocabulario y expresiones desde el español mexicano, organizados por nivel, categoría y tema.

**[Abrir Fluentia](https://jesusriddle.github.io/fluentia-app/)** · [Guía editorial](GUIA_EDITORIAL.md) · [Mantenimiento y evolución PWA](docs/offline/README.md)

## Estudiar

Elige inglés, francés, italiano, portugués o alemán; busca por tema, palabra o frase.

- **Flashcards:** intenta recordar antes de voltear; consulta traducción, notas, ejemplos y pronunciación. Auto-Play reproduce palabra y ejemplo disponible con un segundo de separación. Marca para repasar o autoevalúa tu recuerdo.
- **Práctica:** escucha o lee la expresión y elige su equivalente en español. Orden aleatorio, vocabulario o repaso prioritario; la primera respuesta (o pista) determina la evidencia de reconocimiento.
- **Manos libres:** escucha español, haz una pausa para recordar (3 segundos por defecto) y escucha la traducción; ejemplos opcionales, rondas, barras de avance y plazo de 1–60 minutos. No registra aciertos por escuchar.

## Usar sin conexión

La web y la app instalable son la misma PWA. Con internet, abre **Ajustes** desde temas: instala si lo deseas, verifica «App lista para abrir sin internet», descarga el contenido y prepara las voces locales de español e idioma objetivo en el dispositivo. La instalación no descarga mazos ni voces. Antes de salir de la red, comprueba audio y acceso a un mazo no visitado. Si falla la voz, puedes estudiar texto; si falla la capacidad offline, sigue usando la web con conexión.

En Ajustes consulta la versión actual y pulsa «Buscar actualizaciones» cuando tengas conexión. Si aparece una nueva versión (con su número cuando el worker lo comunica), consulta «Ver cambios» o elige «Actualizar ahora» desde temas, sin sesión, temporizador, operaciones de contenido ni otras ventanas de Fluentia. Si cambió el paquete, descarga la versión correspondiente antes de volver a estudiar sin red. No borres datos del sitio: allí viven tus preferencias, marcas y progreso.

La PWA está publicada; **la sesión física de 60 minutos sin red ni cable sigue pendiente**. No se garantiza reproducción con pantalla bloqueada ni almacenamiento permanente.

## Desarrollo

React/Vite, Node.js 22 (22.13.0 o posterior).

```bash
git clone https://github.com/JesusRiddle/fluentia-app.git
cd fluentia-app
npm ci
npm run dev
```

Para probar la PWA, usa `npm run build` y `npm run preview`; dev no registra el Service Worker. Consulta el [flujo de cambios, validación y publicación](docs/offline/README.md). Los mazos JSON son la fuente educativa; índices y conteos se generan automáticamente. Cada versión añade sus novedades en [release-notes.json](src/pwa/release-notes.json).
