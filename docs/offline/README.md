# Fluentia — Evolución offline y manos libres

Objetivo: aprendizaje de idiomas sin internet durante sesiones auditivas de hasta una hora; aprovechar Fluentia existente, sin crear otro proyecto. Priorizar descarga completa, voz local y mínima interacción. Pantalla bloqueada es objetivo sujeto a viabilidad técnica, no garantía.

Rama de trabajo: feature/offline-learning, creada desde main. No hacer merge ni publicar en producción sin autorización. Trabajar con commits pequeños, verificar cambios y actualizar este archivo al cerrar cada etapa. No guardar conversaciones personales ni secretos: repositorio público.

## Roadmap
| Fase | Estado | Alcance |
|---|---|---|
| 1 | Completada (estática) | [Auditoría técnica](phase-01-audit.md) |
| 2 | En ejecución (2.04) | [Plan PWA](phase-02-pwa-plan.md) |
| 3 | Pendiente | Descarga de todos los mazos e índices, inventario/versiones, progreso, integridad, cuota, reintentos y gestión |
| 4 | Pendiente | Motor TTS común, voces locales verificadas, selector y errores |
| 5 | Pendiente | Manos libres, secuencia, pausas, duración, repetición, prueba de bloqueo y alternativas |
| 6 | Pendiente | Recuperación activa, repetición espaciada, progreso local |
| 7 | Pendiente | Auditoría y validación integral física |

## Seguimiento de fase 2
- [x] 2.01 Preparación: compatibilidad confirmada, baseline corregido y aplicado, cero alertas altas/críticas; riesgo moderado candidato documentado.
- [x] 2.02 Identidad PWA: manifiesto, iconos y metadatos validados en CI.
- [x] 2.03 Integración: dependencias definitivas y build aprobados.
- [ ] 2.04 Service Worker: implementación y validación de navegador en curso.
- [ ] 2.05 Instalación.
- [ ] 2.06 Conectividad.
- [ ] 2.07 Actualizaciones.
- [ ] 2.08 Pruebas.
- [ ] 2.09 Auditoría.
- [ ] 2.10 Cierre.
 
Último trabajo: cierre de 2.03 e implementación inicial 2.04. Próxima acción: verificar CI de shell, corregir hallazgos y cerrar 2.04 antes de 2.05. No publicar ni hacer merge.

## Prompt para retomar en un chat nuevo

> Retomemos la evolución offline de Fluentia en https://github.com/JesusRiddle/fluentia-app, rama feature/offline-learning. Lee README.md, docs/offline/README.md, docs/offline/phase-01-audit.md y docs/offline/phase-02-pwa-plan.md en esa rama, verifica su estado y continúa desde la siguiente etapa pendiente según mi autorización. Conserva la arquitectura y la identidad visual, código compacto, sin redundancias, pruebas y auditoría al cierre de cada etapa. Actualiza el seguimiento con resultados reales, decisiones, pendientes y próxima acción. No hagas merge ni avances de fase sin autorización. Si únicamente solicito planeación, no modifiques código funcional. Responde en español con un resumen breve de cambios, verificaciones y bloqueos.

## Registro de decisiones
- D01: Mantener React/Vite/GitHub Pages; separar shell (F2), datos (F3) y TTS (F4).
- D02: Preferir injectManifest sujeto a compatibilidad verificada en 2.01.
- D03: Descarga inicial completa de JSON multilingües; tamaño observado 7.37 MB más recursos generados.
- D04: Actualización controlada; preservar preferencias y sesiones; scope y caches exclusivos.
- D05: Modo manos libres genérico; verificar audio con pantalla bloqueada físicamente antes de prometerlo.

## Evidencia 2.01
- Base main: 5a8092730e009feb386ea3bd61c75cc221080144; comparación inicial: 3 commits documentales, 0 detrás.
- Baseline del mismo commit: https://github.com/JesusRiddle/fluentia-app/actions/runs/46071051591; npm ci, lint, build y publicación exitosos según pasos de Actions. No se volvió a ejecutar en esta sesión; código de rama idéntico a main.
- Lockfile: Vite 8.3.4, plugin React 6.1.2, React 19.3.0, ESLint 10.12.0. Node 22.13+ por ESLint; mantener Node 22 en CI.
- Candidato: vite-plugin-pwa 2.0.0, soporte Vite 8 desde 1.3.0; Workbox 7.4.1 como candidato, confirmar metadatos de la versión publicada y módulos importados antes de instalar. Fuentes: https://github.com/vite-pwa/vite-plugin-pwa/releases y https://github.com/vite-pwa/vite-plugin-pwa/blob/main/package.json .
- Pendiente: npm view de versiones/engines/peerDependencies, resolver lockfile y comprobar npm ci, lint, build y npm audit en entorno con acceso al registro. No usar --force ni --legacy-peer-deps. No se obtuvo acceso al registro npm mediante consulta web; no afirmar instalación o auditoría de vulnerabilidades exitosa. Mantener 2.01 abierta hasta disponer de evidencia.

### Revisión adicional 2.01
- Entorno local Node 22.16.0/npm 10.9.2; npm view falló con EAI_AGAIN (DNS de registry.npmjs.org), git remoto también sin DNS.
- Manifiesto upstream confirma rango Vite ^8.0.0 y Workbox ^7.4.1: https://github.com/vite-pwa/vite-plugin-pwa/blob/main/package.json .
- Se añadió workflow aislado .github/workflows/pwa-compatibility.yml (commit 62a8eb50e564bc52fc2f2b2ec26360b1628d2322), sin permisos de escritura ni publicación, que consulta metadatos, valida baseline, instala candidatos en runner desechable, repite npm ci/lint/build y ejecuta npm audit --audit-level=high. No modifica package.json/lockfile del repo.
- Ejecución https://github.com/JesusRiddle/fluentia-app/actions/runs/50238725038 observada inicialmente queued. Revisar conclusión y logs antes de cerrar la etapa. Si falla, corregir la causa y repetir. La integración real del plugin se probará en 2.03.

### Resultado CI y reauditoría transversal
- CI https://github.com/JesusRiddle/fluentia-app/actions/runs/50238725038 concluyó failure exclusivamente por npm audit. Node 22.24.0/npm 10.9.9; metadata, baseline npm ci/lint/build, instalación candidata, npm ci/npm ls/lint/build exitosos.
- Baseline 7 alertas (4 moderadas, 1 alta, 2 críticas); candidato 10 (7 moderadas, 1 alta, 2 críticas). El reporte candidato identifica Vite 8.3.0–8.3.6 y cross-spawn 7.0.0–7.1.0 (críticas), zod <4.6.6 (alta), glob/minimatch/semver (moderadas). Consultar logs para advisories; baseline detallado todavía no capturado. No afirmar identidad de alertas por recuento.
- Próxima prueba: capturar npm audit baseline/candidato completo y --omit=dev, intentar npm audit fix sin force en runner desechable, verificar que no cambie major ni versiones PWA fijadas, repetir npm ci/lint/build/audit. Si quedan altas/críticas, resolver antes de 2.02; moderadas documentar. No aplicar fix --force ni rebajar Workbox a 7.3.0.
- Inventario refinado: 112 módulos disponibles, 41 no disponibles; índices 5.123 MB, total educativo aproximado 12.49 MB antes de imágenes. Plan y auditoría actualizados con arranque robusto, coordinación de temporizador y clientes, consistencia de versiones, pruebas Android aisladas y TTS español.

### Remediación 2.01
- Workflow actualizado en commit 659a9849387e95e4e433a0706e4d789e124bb661: captura auditorías JSON del baseline y candidato, separa producción, aplica npm audit fix sin force, repite npm ci/lint/build, comprueba Vite 8 y versiones PWA fijadas, exige cero altas/críticas y conserva lockfiles e informes como artefacto temporal. Sin permisos de escritura ni publicación; credenciales de checkout no persistidas.
- No se ha aplicado todavía ningún lockfile al repositorio. Tras ejecución exitosa, revisar diferencias y trasladar el baseline corregido a la rama; reservar dependencias PWA permanentes para 2.03. Verificar CI del cambio real y documentar moderadas residuales. Si falla, inspeccionar informes y corregir selectivamente; no cerrar 2.01 por mera instalación.

### Remediación validada y aplicación del baseline
- CI https://github.com/JesusRiddle/fluentia-app/actions/runs/50239723301: success. Baseline corregido 0 alertas; candidato PWA 4 moderadas, 0 altas/críticas; auditorías de producción original y candidata 0. Vite 8.4.4, cross-spawn 7.1.2, zod 4.6.7, ESLint 10.17.0, minimatch 11.0.18, semver 6.3.2 en baseline corregido.
- Artefacto 17201482065 inspeccionado: package.json conserva las declaraciones originales; SHA-256 del lockfile baseline 26850ad1aeb5678e2039b6276246f67505ab2d866d0e348acda8e32000736e19. No incorporar todavía el lockfile candidato PWA.
- Riesgo moderado residual candidato: glob/minimatch (advisories GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4), propagado a workbox-build y vite-plugin-pwa. Solo cadena de build en el candidato; mitigación: patrones y rutas definidos por código confiable, checkout aislado, sin credenciales persistentes para pruebas, no aceptar patrones externos ni forzar downgrade. Reevaluar al integrar plugin en 2.03; si cambia exposición o severidad, reconsiderar decisión. No afirmar riesgo cero.
- Workflow de aplicación .github/workflows/pwa-security-baseline.yml (64329de0f71c9527050ba0b19a78bd8230fe8c59): descarga artefacto exacto, verifica checksum y manifiesto, valida npm ci/lint/build/audit con permisos de lectura y luego, únicamente si pasa, un segundo job sin ejecutar npm aplica solo package-lock.json a feature/offline-learning con push normal y comprobación del blob original. No modifica main. Pendiente verificar ejecución y commit real. Tras éxito retirar workflow temporal de aplicación y registrar estado final.

### Cierre 2.01
- Ejecución https://github.com/JesusRiddle/fluentia-app/actions/runs/50240323997: ambos jobs validate y apply exitosos. Lockfile exacto validado con checksum, npm ci, lint, build y npm audit antes de aplicarlo.
- Commit permanente b4527501218bb81aca0a23859bc71f3565c2075d; blob de package-lock.json confirmado 9a053322c6447762a36c5b9e7acfb43974eadbfd; Vite 8.4.4. package.json no modificado.
- Workflow temporal de aplicación retirado en 3e29020f261c41f869a752b5adb65be91df492ee. Conservar evidencia histórica; no reutilizar artefacto temporal como fuente permanente.
- Baseline: 0 alertas en la auditoría ejecutada; candidato PWA: 4 moderadas de build, 0 altas/críticas y 0 de producción. Riesgo residual documentado arriba; reevaluar en 2.03. La integración PWA no ha comenzado.
- 2.01 completada. Próxima etapa 2.02: manifiesto, iconos y metadatos; sin instalar plugin hasta 2.03.

### Implementación 2.02
- Commit faca6c49c9b62c10487c8e66754b3e6030b15fab: manifiesto estático public/manifest.webmanifest con id/start_url/scope /fluentia-app/, standalone, idioma es, colores #6D5CE7 y #F7F7FA; favicon de Vite sustituido por marca real de Fluentia (cuadrados superpuestos), iconos PNG 192/512, maskable 512 y Apple 180. HTML en español, título y metadatos, enlaces con %BASE_URL%.
- Decisión: conservar manifiesto estático como fuente única; en 2.03 configurar plugin sin generar un segundo manifiesto ni duplicar enlace HTML (manifest: false, revisar comportamiento real), salvo migración explícita que preserve identidad y rutas. No se instaló plugin ni se registró SW.
- Commit ac6594be8d38aadd7dc954e23d128afc7e7c3199: workflow PWA identity, valida npm ci/lint/build/audit, manifiesto compilado, rutas, dimensiones, integridad PNG y zona segura maskable. Pendiente conclusión CI; instalación real Android sigue pendiente para 2.10.

### Cierre 2.02
- CI https://github.com/JesusRiddle/fluentia-app/actions/runs/50241033286: success; npm ci, lint, build, validación de identidad compilada y auditoría aprobados. Instalación física sigue pendiente para 2.10. Siguiente etapa 2.03.

### Integración 2.03 — en curso
- Commit c0d4ff77c1e866b55041d2fb16fd59f9fe8dc0b4: VitePWA injectManifest, manifest:false, injectRegister:false, scope por base existente; SW mínimo de checkpoint sin caché ni listeners, override ESLint y verificador del build (shell presente, índices/mazos excluidos, sin registro automático ni manifiesto duplicado).
- CI https://github.com/JesusRiddle/fluentia-app/actions/runs/50241549162 resuelve vite-plugin-pwa 2.0.0 y workbox-build/window 7.4.1 en runner aislado, valida y guarda ambos archivos npm. No instalar módulos workbox-precaching/routing hasta utilizarlos en 2.04. Pendiente confirmar ejecución y aplicar manifiesto/lockfile atómicamente; reevaluar auditoría residual y retirar workflow temporal al cierre. No afirmar build de checkout limpio hasta incorporar dependencias.

### Validación de integración 2.03
- CI https://github.com/JesusRiddle/fluentia-app/actions/runs/50241549162: success; Vite 8.4.4, vite-plugin-pwa 2.0.0, workbox-build/window 7.4.1; 9 entradas precache (465.93 KiB), sin mazos/índices ni registro automático; lint/build y auditorías aprobados (4 moderadas conocidas de build, 0 altas/críticas y 0 producción).
- Artefacto pwa-integration-lock 17201789436 de ejecución anterior. Workflow temporal de aplicación commit 58269d6065823d0bf08325f71c501c84df2fc181 valida archivos exactos con npm ci/lint/build/verificador/audit en job de solo lectura; segundo job aplica ambos archivos en un commit, comprobando blobs originales y configuración, sin ejecutar npm con permisos de escritura. Pendiente confirmación de ejecución y commit. No publicar.

### Corrección de aplicación 2.03
- CI 50241719106: validate exitoso; apply falló con fatal: bad object c0d4ff77... porque checkout fetch-depth: 1 omitía el commit de comparación. No hubo escritura de dependencias.
- Commit c1232c17d2a91621489f8c16c77e5b6f9fee2263: fetch-depth: 0 solo en job apply, mantiene comprobaciones y push no forzado. Nueva ejecución https://github.com/JesusRiddle/fluentia-app/actions/runs/50241889916 pendiente de confirmación.

### Cierre 2.03
- CI 50241889916: validate y apply exitosos. Commit 552d38efacefebc042cef5f0c955410beb672c92 aplica ambos archivos npm; blobs 8a7d1d43851309f94a1eadf9ffed2afb21b98c0b y 1709b4454676a14ce40552d552bff851494c8105 confirmados. Workflows temporales retirados en c3c8aae y d503c13. Advertencias de runtime Node 20 de Actions v4 no son fallos; revisar versiones de acciones por separado.

### Implementación 2.04
- Workbox precaching/core/routing declarados directamente a 7.4.1, ya resueltos en lockfile; npm ci debe confirmar consistencia. Registro explícito solo en producción, scope BASE_URL, sin auto reload ni skipWaiting; primera activación toma clientes, actualizaciones esperan cierre de clientes. Cache prefix exclusivo Fluentia; no runtime cache de contenido; navegación fallback únicamente en raíz/index.html propios. No limpiar caches ajenas.
- CI de shell verifica build, auditoría y Chromium real en localhost bajo /fluentia-app/ con Playwright temporal (sin dependencia permanente hasta 2.08), arranque online, recarga/reapertura offline, aislamiento y ausencia de mazos/índices. Prueba física Android pendiente. Indicadores, errores de mazo e instalación UX se desarrollan en 2.05–2.06. Actualización coordinada en 2.07.
