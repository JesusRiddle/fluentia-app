# Guía editorial de Fluentia

Versión 1.3 · 20/12/2026. Referencia para crear, ampliar y auditar módulos JSON de `public/data/`. Reglas: O = obligatoria, C = obligatoria si aplica, R = recomendada. Las reglas específicas prevalecen. No exige revisar retroactivamente todos los mazos; aplicar a cada alta o revisión autorizada.

## 1. Idiomas

| Clave | Variante |
|---|---|
| es | Español de México (referencia) |
| en | Inglés de Estados Unidos |
| fr | Francés de Francia |
| it | Italiano de Italia |
| pt | Portugués de Brasil |
| de | Alemán de Alemania |

- **IDI-01 (O).** Respetar la referencia española y variante de cada idioma.
- **IDI-02 (O).** Equivalencia natural, idiomática y real; preservar significado, intención, intensidad y registro.
- **IDI-03 (O).** Completar todas las traducciones habilitadas; sin vacíos, marcadores ni traducciones inventadas.
- **IDI-04 (C).** Alemán: cobertura completa del módulo antes de declararlo disponible.
- **IDI-05 (R).** Verificar dudas con fuentes lingüísticas fiables de la variante.
- **IDI-06 (O).** Un JSON multilingüe por módulo; idioma en `translations` y `notes` si corresponde.
- **IDI-07 (O).** Definir clave, variante, escritura y convenciones antes de incorporar otro idioma.
- **IDI-08 (O).** Habilitar idiomas por módulos completos: omitir idioma no habilitado en todas sus tarjetas; nunca traducciones parciales ni primera tarjeta provisional. Nuevas tarjetas completas en todos los idiomas habilitados. App comprueba primera tarjeta; CI rechaza cobertura parcial.
- **IDI-09 (O).** Conservar IDs, orden semántico, otros idiomas y metadatos; no eliminar conceptos por dificultad. Ejecutar las tres pasadas editoriales.
- **IDI-10 (C).** Nuevo idioma requiere actualización coordinada del selector App, locales de `ttsEngine.js`, VoiceControl, `contentManifest.js`, índices/generadores y pruebas de los modos y buscador; no duplicar configuración de voz.

## 2. Modelo de datos e identidad

- **DAT-01 (O).** JSON UTF-8 válido, sin comentarios, comas finales ni claves duplicadas.
- **DAT-02 (O).** Contrastar esquema y consumidores reales; conservar tipos, campos y compatibilidad; no añadir campos sin soporte.
- **DAT-03 (O), NOM-03 (O).** ID de texto no vacío, único por módulo y permanente; corregir/reordenar sin renumerar. No reutilizar IDs eliminados para otro concepto.
- **DAT-04 (O).** Conservar `image_url`, imágenes y metadatos; retirar únicamente mediante corrección explícita justificada.
- **DAT-05 (O), NOM-04 (O).** Orden semántico de `cards`: insertar en bloque temático, no por ID ni al final por comodidad.
- **DAT-06 (C).** Nuevo módulo: verificar catálogo `src/data/modules.js`, ruta, nivel y conteos generados; no editarlos manualmente.
- **DAT-07 (O).** Entregar JSON completo y registro de altas, bajas, correcciones y reorganizaciones.
- **DAT-08 (O).** Preservar `module` y `level` (junto con idioma forman clave histórica de repaso). Cambio de identidad requiere evaluación independiente.
- **NOM-01 (O).** Archivos nuevos: `nivel_nombre_del_tema.json`, español, minúsculas, sin tildes ni espacios, guiones bajos. No renombrar existentes por cosmética.
- **NOM-02 (O).** Módulos nuevos: prefijo temático único y secuencia de al menos tres dígitos (`via_001`); respetar convenciones existentes.
- **NOM-05 (O).** IDs independientes de posición; comprobar historial. Excepción `a1_numeros.json`: `n21`, `n-1` representan valor entero usado por filtros `numberRanges.js`. No introducir campo de orden adicional.

## 3. Forma lingüística

- **ART-01 (C), ART-02 (O).** Sustantivos: artículo definido cuando corresponda (género, número, elisión y uso propio; p. ej. La casa / The house / La maison / La casa / A casa / Das Haus). No forzarlo en nombres propios, verbos, adjetivos o expresiones.
- **GEN-01 (O), ALT-01 (O).** Variantes completas con separador exacto ` / `; `Rojo / Roja`, no `Rojo(a)` ni `Rojo/a`.
- **GEN-02 (C), GEN-03 (C).** Adjetivos: género pertinente en texto principal, sin flexiones inventadas. Sustantivos: forma principal y variantes relevantes en notas.
- **GEN-04 (O).** No separar meras flexiones; sí conceptos distintos (la vaca y el toro como tarjetas diferenciadas).
- **GEN-05 (C).** Explicar terminaciones alemanas relevantes; distinguir forma léxica y flexiones contextuales.
- **GEN-06 (C), ALT-05 (O).** Cada variante conserva concordancia y sentido autónomo: `Estoy cansado. / Estoy cansada.`, `Menos um / Menos uma`, no abreviar segmentos compartidos si cambia sentido/audio. Barras propias de fechas, fracciones y símbolos se conservan.
- **ALT-02 (O), ALT-04 (C).** Solo alternativas naturales del mismo concepto/intención; aclarar diferencias de registro/contexto en notas.
- **ALT-03 (O).** Las barras producen pausas TTS mediante el motor, no alterando el texto ni insertando caracteres artificiales.
- **PLU-01 (C).** Plural de contables en notas objetivo, artículo si corresponde, mayúscula de presentación y sin punto: `(Plural: The houses)`.
- **PLU-02 (O), PLU-03 (O).** No repetir singular ni notas de plural en español; no forzar plurales de incontables/predominantemente singulares.
- **CAP-01 (O).** Mayúscula inicial de presentación en cada alternativa; respetar ortografía (sustantivos alemanes, días/meses ingleses) y grafías sensibles a caja (letras, símbolos, `m`, `mm`, `kg`); números/signos no requieren capitalización.
- **CAP-02 (O), CAP-03 (O).** Sin punto en palabras, frases nominales, saludos breves y etiquetas; punto en oraciones declarativas completas y notas oracionales. Interrogación/exclamación y espacios según idioma.
- **CAP-04 (O).** Ejemplos en notas con ortografía natural, sin mayúscula artificial.
- **VER-01 (O), VER-02 (C).** Verbos aislados en infinitivo; inglés `To` en cada infinitivo. Excepción modales: `Can / To be able to`, nunca `To can`. Expresiones y oraciones conservan forma contextual.
- **VER-03 (O).** Pronombres reflexivos/pronominales según cada idioma, sin calco del español (Despertarse / To wake up / Se réveiller).
- **VER-04 (O), VER-05 (C).** Sin notas de conjugación ni paradigmas en vocabulario ordinario, tampoco irregulares. Reservarlos para futura sección específica de verbos; notas semánticas/uso/registro sí.
- **CON-01 (O).** Contracciones y elisiones naturales u obligatorias, sin duplicar forma completa (`I'm leaving`, `J'ai un problème`).
- **CON-02 (C).** Forma estándar en texto y variante coloquial pertinente en nota `Coloquial:`, con contexto si hace falta. Si la variante es el objeto de aprendizaje, puede ir en texto con registro aclarado.
- **CON-03 (C).** Forma completa de abreviaturas/siglas en texto, forma convencional en nota `Abreviatura:`/`Sigla:`. Si es objeto explícito, puede ir en texto con explicación.
- **CON-04 (O).** Apóstrofo recto ASCII U+0027 en texto/notas; no sustituir otros signos ni tocar IDs/URLs/metadatos.

## 4. Notas, sentido y registro

- **NOT-01 (O), NOT-03 (O).** Explicaciones en español, citas en idioma explicado, nota asociada a idioma correspondiente.
- **NOT-02 (O).** `es` contiene el término principal; trasladar aclaraciones editoriales parentéticas a notas, conservar paréntesis genuinos.
- **NOT-04 (C), NOT-05 (R).** Notas breves de género, número, contexto, formalidad, registro, gramática y diferencias cuando aporten valor; no obviedades ni relleno.
- **NOT-06 (O).** `notes` opcional: objeto de cadenas no vacías por idioma, sin arreglos/anidados; combinar sin perder información.
- **REG-01 (O), REG-02 (O).** Equivalencia comunicativa en modismos; respetar intensidad, intención y registro formal/informal/coloquial/vulgar/ofensivo, sin suavizar ni intensificar.
- **REG-03 (C), REG-04 (C).** Etiquetas `Literal:` y `Uso real:` cuando aporten valor; aclarar restricciones y connotaciones ofensivas relevantes.
- **FAL-01 (O), FAL-02 (C), FAL-03 (O).** Equivalencia correcta, no por parecido; nota `Falso amigo:` con sentido erróneo y equivalencia correcta si es útil. Distinguir sentidos válidos compartidos.
- **POL-01 (O), POL-03 (R).** Una tarjeta por sentido relevante; preferir expresión autodesambiguada (La llave de paso) y no mezclar sentidos con barras.
- **POL-02 (C), POL-04 (C).** Aclarar ambigüedad en notas de la cara correspondiente, especialmente español; sin etiqueta Contexto. Fragmento `(Entidad financiera)` sin punto; oración autónoma `(Se refiere a una entidad financiera).` (punto fuera).
- **TRA-01 (O), TRA-02 (C).** Tratamientos de misma intención en una tarjeta, informal / formal; no repetir traducción idéntica. Separar expresiones inherentemente distintas por registro; aclaraciones en notas.
- **TRA-03 (C).** Registro parentético sin punto: (Formal), (Informal), (Coloquial), (Vulgar), (Ofensivo), (Despectivo); ampliar cuando haga falta. `Coloquial:` para variantes CON-02.
- **TRA-04 (O), TRA-05 (C).** Respetar convenciones culturales (Você cotidiano en Brasil); variante principal IDI-01. Diferencias regionales significativas en nota parentética sin punto, p. ej. `(Portugal: O comboio)`, `(Reino Unido: The lift)`; sin acumular variantes menores.

## 5. Progresión y repeticiones

MCER: A1 elemental, A2 cotidiano, B1 autónomo, B2 complejo y matizado, C1 avanzado y preciso, C2 sofisticado/idiomático. La dificultad depende del uso.

- **PED-01 (O), PED-02 (O), PED-03 (C).** Respetar nivel/tema; utilidad, frecuencia y progresión, cubrir conceptos imprescindibles y corregir fuera de alcance. No inflar conteos.
- **PED-04 (R), PED-05 (O).** Orden general→específico/simple→complejo si conviene. Altas, bajas y reorganizaciones justificadas; sin cuotas o listas de ejemplos inmutables.
- **DUP-01 (O), DUP-02 (O), DUP-03 (C), DUP-04 (O).** Revisar duplicados exactos y semánticos intra/intermódulo y nivel; eliminar sin valor previo análisis de contexto e IDs. Una tarjeta por concepto/intención; conservar diferencias significativas, no deduplicación global automática. Orden semántico NOM-04.
- **REP-01 (C), REP-02 (O), REP-03 (O).** Repetir por autonomía de módulos, progresión (complejidad, matiz, estructura) o sentido/uso figurado distinto; sin copiar bloques injustificados.
- **REP-04 (O), REP-05 (C).** Eliminar repeticiones sin razón temática, comunicativa, semántica o pedagógica; sin porcentaje fijo. Documentar justificadas al auditar.

## 6. Imágenes y ejemplos

- **IMG-01 (O), IMG-04 (O).** Tarjetas ordinarias autosuficientes con texto; no requieren buscar, generar ni asignar imágenes ni condicionar publicación a ellas.
- **IMG-02 (O).** `image_url` vacío para nuevas tarjetas, preservar rutas existentes salvo cambio explícito.
- **IMG-03 (C).** Colores: muestra por `hex` válido sin archivo; vacío para conceptos sin color concreto (claro/oscuro).
- **EJE-01 (O).** `examples` opcional e independiente; cada idioma objetivo tiene `text` y `es` no vacíos. Sin clave española independiente ni habilitar idioma por ejemplo.
- **EJE-02 (O), EJE-07 (C).** Al crear/revisar integralmente, una frase por idioma habilitado y tarjeta elegible. No ejemplos para oraciones ya completas; para palabras, números, símbolos, fórmulas o expresiones breves, añadir si ilustran uso pertinente. Omitir sin valor, justificar excepción; la ausencia de ejemplos no impide disponibilidad.
- **EJE-03 (O), EJE-04 (O).** Frase breve, completa, natural y contextualizada, con término/flexión válida y sentido concreto. Nivel, variante y registro apropiados; sin complejidad ni vocabulario accesorio innecesarios.
- **EJE-05 (O).** Español mexicano natural y fiel a cada frase; puede variar la frase entre idiomas.
- **EJE-06 (O).** Ortografía, puntuación, apóstrofos, artículos, género y registro naturales; sin mayúsculas artificiales ni barras de flexión.
- **EJE-08 (O).** Flashcards: solo ejemplo objetivo en reverso debajo de traducción/notas; objetivo destacado y español entre paréntesis en cursiva con menor énfasis. JSON sin formato/paréntesis añadidos.
- **EJE-09 (O).** No mostrar ejemplo en anverso ni antes de responder en Práctica. Búsqueda puede mostrar par; Manos libres lo reproduce solo si está habilitado. Cambios en Práctica se deciden aparte.
- **EJE-10 (O).** Control de voz independiente para ejemplo objetivo en Flashcards; Auto-Play reproduce palabra objetivo y, si existe, ejemplo objetivo un segundo después del fin natural. No autoaudio español. Manos libres: español→pausa→objetivo si ejemplos habilitados.
- **EJE-11 (O).** Sin ejemplo, estudio/práctica siguen operativos; no usar notas como sustituto de examples.

Ejemplo de fragmento (no sustituye traducción ni notas):

```json
{"examples":{"en":{"text":"She is wearing a red dress.","es":"Ella lleva puesto un vestido rojo."}}}
```

## 7. Compatibilidad con Práctica, offline y progreso

- **PRA-01 (O), PRA-02 (R).** Revisar coincidencias de español y traducciones/alternativas dentro del módulo por idioma; distinguir duplicados de equivalencias legítimas. Desambiguar naturalmente sin alterar objetivo.
- **PRA-03 (O).** Documentar ambigüedad legítima, no inventar diferencias ni eliminar tarjetas válidas. Práctica excluye distractores con solapamiento textual normalizado y omite preguntas potencialmente ambiguas; no cambiar lógica dentro de edición de mazos.
- **PRA-04 (C).** Práctica genera de dos a cuatro opciones realmente distintas; si no hay dos, omite la pregunta y ofrece Flashcards. Requisito técnico, no cuota editorial. Ver [contrato de aprendizaje](docs/offline/phase-06-learning-plan.md#selección-ambigüedad-y-sesiones).
- **OFF-01 (O).** Mazo multilingüe como fuente única; índices, conteos, imágenes y descriptor generados, no editarlos ni duplicarlos por modo.
- **OFF-02 (O).** Texto/ejemplos independientes de audio/imágenes; normalización en motor común, no en texto.
- **OFF-03 (O).** Identidad y marcas permanentes; preferencias/progreso fuera de JSON y paquete descargable, conservar al reparar o actualizar.
- **OFF-04 (O).** Exposición, audio y posición no acreditan dominio; el [contrato de aprendizaje](docs/offline/phase-06-learning-plan.md#evidencia-y-alcance-pedagógico) separa evocación productiva, reconocimiento y exposición; no cambiar mazos ni introducir datos personales en repo.

## 8. Procedimiento editorial

Identificar módulo, tema, nivel e idiomas; revisar contenido relacionado; editar respetando reglas e identidad. Tres pasadas:

1. **Estructural:** JSON/esquema/tipos, IDs e identidad estables, orden, metadatos/imágenes, excepciones de números, catálogo si aplica, idiomas completos y pares de ejemplo válidos.
2. **Lingüística:** equivalencia natural y regional, ortografía, artículos, género, plural, infinitivos, alternativas, registro, notas, falsos amigos, desambiguación, ejemplos fieles.
3. **Pedagógica:** nivel, utilidad, imprescindibles, organización, duplicidades justificadas, ejemplos elegibles sin relleno, ambigüedad de Práctica y registro de cambios.

Resolver hallazgos y repetir comprobaciones afectadas. Entregar JSON completo y cambios; no publicar errores conocidos. CI valida estructura, cobertura, identidad e índices, no calidad lingüística/pedagógica. Documentar excepciones y dudas pendientes; no certificar una revisión no realizada.

Estado técnico y alcance: [mantenimiento PWA](docs/offline/README.md).
