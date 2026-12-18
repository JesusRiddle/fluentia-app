# Fluentia

Practica vocabulario y expresiones desde el español con tarjetas y ejercicios. El contenido está organizado por nivel, categoría y tema.

**[Abrir Fluentia](https://jesusriddle.github.io/fluentia-app/)**

## Cómo usarla

1. Elige un idioma: inglés, francés, italiano, portugués o alemán. La disponibilidad de idiomas depende del contenido de cada módulo.
2. Usa **Buscar tema** para encontrar un mazo o **Buscar palabras y frases** para encontrar tarjetas en todos los mazos. Prueba con «coladera baño» y abre la tarjeta que te interese.
3. En **Flashcards**, voltea las tarjetas, escucha la pronunciación y marca las que quieras repasar. En los módulos que ya incluyen ejemplos, puedes leer y escuchar la frase en el reverso y ver su traducción al español.
4. En **Práctica**, escucha o lee la palabra o expresión y elige su equivalente en español.

Consulta también la [guía editorial](GUIA_EDITORIAL.md). El modo Manos libres pertenece a la rama experimental descrita abajo; no está publicado.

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

Rama experimental, separada de producción. Una sola aplicación web/PWA; las capacidades offline son opcionales y no deben impedir el estudio online. F1–F5 tienen cierre técnico automatizado y auditoría transversal aprobada en 69cc574; manos libres es un modo opcional con voces locales, alternativa textual y límite configurable de hasta una hora. F6 pendiente de autorización. Android físico y límites residuales de concurrencia pendientes. Consulta el [seguimiento](docs/offline/README.md) y el [plan F5](docs/offline/phase-05-hands-free-plan.md). PR #56 en borrador, sin merge ni despliegue.

Para comprobar el Service Worker usa `npm run build` y `npm run preview`; `npm run dev` no lo registra. CI ejecuta verificadores de build, unidad TTS y manos libres, y trece suites Chromium. No afirmar audio offline físico ni pantalla bloqueada sin evidencia.
