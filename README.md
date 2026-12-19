# Fluentia

Vocabulario y expresiones desde el español mexicano, organizados por nivel, categoría y tema.

**[Abrir Fluentia](https://jesusriddle.github.io/fluentia-app/)** · [Guía editorial](GUIA_EDITORIAL.md)

## Estudio

- Elige inglés, francés, italiano, portugués o alemán; busca un tema o una palabra/frase.
- Flashcards: voltear tarjetas, pronunciación, ejemplos disponibles y marcas para repasar.
- Práctica: escuchar o leer la palabra/expresión y elegir su equivalente en español.

## Desarrollo local

React/Vite, Node.js 22 (22.13.0 o posterior).

```bash
git clone https://github.com/JesusRiddle/fluentia-app.git
cd fluentia-app
npm ci
npm run dev
```

Para probar el Service Worker, ejecutar `npm run build` y `npm run preview`; dev no lo registra. Validar lint/build y CI según el [seguimiento técnico](docs/offline/README.md).

## Desarrollo offline

Rama experimental `feature/offline-learning`, [PR #56 en borrador](https://github.com/JesusRiddle/fluentia-app/pull/56). Objetivo: estudiar hasta una hora sin conexión en caminadora, con audífonos y mínima interacción. Una sola web/PWA: instalación, descarga, voz local y modo Manos libres son opcionales, todavía no publicados. F1–F5 aprobadas técnicamente; F6 aprobada técnicamente (6.01–6.07): contrato, persistencia, recuperación activa, repetición espaciada, reconocimiento y continuidad de Manos libres; suites acumulativas F1–F6 verdes. F7 iniciada (auditoría integral y aceptación; 7.01–7.06 aprobadas; auditoría posterior con CI pendiente, 7.07 física diferida; ver candidato en PR #56). Android físico pendiente de ejecución por el usuario. Ver [estado, reglas, evidencia y prompt](docs/offline/README.md) y [plan F7](docs/offline/phase-07-acceptance-plan.md). No publicar ni modificar main sin autorización.
