# Fluentia

Practica vocabulario y expresiones desde el español con tarjetas y ejercicios. El contenido está organizado por nivel, categoría y tema.

**[Abrir Fluentia](https://jesusriddle.github.io/fluentia-app/)**

## Cómo usarla

1. Elige un idioma: inglés, francés, italiano, portugués o alemán. La disponibilidad de idiomas depende del contenido de cada módulo.
2. Usa **Buscar tema** para encontrar un mazo o **Buscar palabras y frases** para encontrar tarjetas en todos los mazos. Prueba con «coladera baño» y abre la tarjeta que te interese.
3. En **Flashcards**, voltea las tarjetas, escucha la pronunciación y marca las que quieras repasar. En los módulos que ya incluyen ejemplos, puedes leer y escuchar la frase en el reverso y ver su traducción al español.
4. En **Práctica**, escucha la palabra o expresión y elige su equivalente en español.

## Desarrollo local

Fluentia usa React y Vite. Usa **Node.js 22 (22.13.0 o posterior)** y npm.

```bash
git clone https://github.com/JesusRiddle/fluentia-app.git
cd fluentia-app
npm ci
npm run dev
```

Abre la URL que indique Vite. Antes de abrir un PR, ejecuta `npm run lint` y `npm run build`. Puedes probar la compilación con `npm run preview`.

## Evolución offline (rama feature/offline-learning)

Consulta el [seguimiento técnico y prompt de reanudación](docs/offline/README.md), la [auditoría](docs/offline/phase-01-audit.md) y el [plan PWA](docs/offline/phase-02-pwa-plan.md). Esta rama es experimental: no representa la versión publicada. Para comprobar el Service Worker, usa `npm run build` y `npm run preview` en un origen local; `npm run dev` no lo registra. Ejecuta `node scripts/verify-pwa-build.mjs` tras compilar. Las pruebas de navegador se ejecutan en CI; Playwright 1.66.1 está fijado en el lockfile. La CI permanente usa npm ci, verificadores de identidad/build, inventario de contenido y trece suites de Chromium (incluidas descarga y cuota de contenido). La auditoría automatizada 2.09 está aprobada; la instalación y validación física Android (2.10) siguen pendientes. La validación física se difiere por decisión del usuario; no se da por aprobada. Consulta el [protocolo físico Android](docs/offline/phase-02-android-validation.md) y el [plan de Fase 3](docs/offline/phase-03-content-plan.md). 3.01 aprobada en CI: [inventario y contrato](docs/offline/phase-03-content-contract.md). 3.02 aprobada; 3.03 aprobada; 3.04 aprobada; 3.05 aprobada: control explícito, progreso, reparación y eliminación. Se realizó una revisión retroactiva 3.01–3.05 con endurecimiento de integridad y concurrencia; aprobada en 01dccb7. 3.06 aprobada: cuota, persistencia y recuperación selectiva. 3.07–3.09 ejecutadas: versionado, limpieza segura, rendimiento y [cierre automatizado](docs/offline/phase-03-content-contract.md#resultado-309). F3 queda aprobada al pasar CI push y PR del HEAD final; consultar [protocolo físico F3](docs/offline/phase-03-android-validation.md), aún pendiente. PR #56 en borrador acumulativo; sin merge ni despliegue. El shell está validado en Chromium; el control de inicio permite descargar el paquete completo de los cinco idiomas; no hay voz offline certificada.

## Editar contenido

- Los mazos están en [`public/data/`](public/data/). Sigue la [guía editorial](GUIA_EDITORIAL.md) para revisar traducciones, ejemplos e identificadores.
- Registra los mazos nuevos en [`src/data/modules.js`](src/data/modules.js) con su nivel y categoría. Los conteos y los índices de búsqueda se generan al iniciar o compilar la app.

Los PR hacia `main` se validan con GitHub Actions. Cuando se integra un cambio a `main`, se publica automáticamente en GitHub Pages si pasan las validaciones.

Proyecto de [Víctor Pacheco](https://github.com/JesusRiddle).
