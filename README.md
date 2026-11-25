# Mapa de disponibilidad de la información — Sabana Centro

Aplicación estática e interactiva para consultar la disponibilidad pública de documentos de planeación y gestión en los 11 municipios del estudio. La app funciona en una URL directa y dentro de un iframe de WordPress.

## Siguiente fase — Seguimiento de los Planes de Desarrollo (implementación local)

**Estado: ejecución local iniciada; sin publicación ni cambios en GitHub.** El título principal del aplicativo será **“Seguimiento de los primeros dos años de los Planes de Desarrollo Municipales (2024-2027) - Región Sabana Centro”**. El nuevo seguimiento de avances materiales y presupuestales será la experiencia principal y ocupará la parte superior de la página. La visualización actual de disponibilidad documental se conservará como contenido secundario en la parte inferior.

### Fuente, calidad y esquema de datos

La nueva fuente será un Excel con una fila por meta de producto de los planes de desarrollo municipales. Los campos informados para esa fuente son: Municipio; Categoría de la meta; Meta de cuatrienio; Avance programado 2024; Avance real 2024; Avance programado 2025; Avance real 2025; Presupuesto programado 2024; Presupuesto ejecutado 2024; Presupuesto programado 2025; Presupuesto ejecutado 2025; Avance de la meta a la fecha; Porcentaje de ejecución presupuestal 2024; y Porcentaje de ejecución presupuestal 2025.

Este Excel debe incorporarse como fuente independiente; no debe reemplazar `data/disponibilidad.xlsx`, que seguirá alimentando la sección secundaria existente.

### Permisos de edición y publicación

La fuente editable debe quedar bajo control del usuario: solo él debe tener permiso para modificarla. La aplicación pública puede consumir una salida de solo lectura con los campos necesarios para visualizar los indicadores; no necesita permisos de edición sobre la fuente. Si se elige una hoja publicada como CSV, se recomienda separar la hoja de publicación de la fuente maestra privada y publicar únicamente los datos que se quieran mostrar en el sitio. Si la fuente completa no puede exponerse en lectura pública, se necesitará un servicio intermedio que la lea con credenciales guardadas de forma segura. La ubicación y el proveedor de publicación todavía están por decidir.

Al incorporar el Excel se deben validar encabezados, unidades, tipos numéricos, identificadores, datos faltantes y duplicados. Las celdas vacías no equivalen a cero. Los errores `#N/A` y `#VALUE!` serán corregidos en el archivo fuente por el usuario; `#DIV/0!` se mostrará como `0`, pero un denominador programado igual a cero no hará que una meta entre al cálculo regional. No se deben sumar avances materiales de metas expresadas en unidades distintas. Las reglas de agregación regional acordadas se detallan en la sección «Resumen regional».

### Auditoría preliminar del Excel recibido

Se revisó `PlanesdeDesarrolloSabanaCentro-Fase2.xlsx`. Tiene cinco hojas: `Consolidado ` (nombre con espacio final), `Hoja1`, `Dashboard boceto`, `Consolidado PowerBi` y `Listas`. **La única hoja fuente será `Consolidado `**: contiene 36 columnas y aproximadamente 3.470 filas de metas para los 11 municipios. Se ignorarán las demás hojas, incluida `Consolidado PowerBi`. Al automatizar la lectura se debe normalizar el espacio final del nombre de la hoja.

La hoja principal contiene, además de municipio, meta de producto, frente temático, indicador, unidad de medida, línea base, meta de cuatrienio, categoría y grupo municipal, campos de avance a la fecha y de avance esperado/real para 2024 y 2025, campos de presupuesto programado/ejecutado para ambos años, porcentajes presupuestales, fecha de corte y campos metodológicos. La fecha actual indicada en los registros es 18 de noviembre de 2026.

La clasificación contiene cinco frentes, pero la aplicación debe mostrar exclusivamente Seguridad y Convivencia Ciudadana, Políticas Sociales y Desarrollo Económico y Empleo. En el Excel hay 2.675 filas de metas clasificadas en esos tres frentes; no se deben mostrar ni agregar datos de Movilidad y Seguridad Vial ni de Servicios Públicos y Vivienda en las visualizaciones acordadas.

La columna `Avance de la meta a la fecha` tiene 215 valores numéricos, todos asociados a Cajicá; no presenta valores para Tocancipá ni Sopó. En cambio, las columnas anuales sí contienen otros registros: `Avance 2024` tiene valores numéricos para Cajicá (402 metas), Sopó (352) y Tocancipá (197), más una fila sin municipio; `Avance 2025` tiene valores para Cajicá (402) y Tocancipá (198), más esa misma fila sin municipio. La aplicación distinguirá “avance a la fecha” de los campos anuales, mostrará la cobertura de cada periodo y presentará como “Sin dato” el avance acumulado faltante; no lo reconstruirá a partir de los años.

Los valores numéricos que ya aparecen en las cuatro columnas presupuestales de 2024/2025 —principalmente para Cajicá y Tocancipá— fueron confirmados como válidos y se pueden usar. Para la visualización, los errores `#DIV/0!` se presentarán como `0`, tal como indicó el usuario. El usuario corregirá en el Excel los errores `#N/A` y `#VALUE!`; no se deben reinterpretar esos dos errores como cero.

Hay una fila de meta (fila 3160 de `Consolidado `) sin municipio ni categoría municipal, aunque sí incluye frente, meta e indicadores anuales. **Se excluirá del análisis y de todos los agregados**; no se asignará a un municipio por inferencia.

Las columnas `Categoría del municipio` y `Grupo` del Excel no coinciden de forma consistente con los valores usados por el mapa documental actual. Para cumplir la presentación sincronizada, las tarjetas municipales tomarán siempre categoría y grupo de `src/data/disponibilidad.json`; las columnas del Excel de seguimiento solo se comparan y cuentan en `quality.sourceClassificationDifferences` para auditoría, nunca sustituyen la clasificación canónica del mapa.

### Experiencia propuesta

#### Textos y jerarquía acordados

El encabezado principal usará el título: **“Seguimiento de los primeros dos años de los Planes de Desarrollo Municipales (2024-2027) - Región Sabana Centro”**. Debajo irá la descripción: “Aplicativo para visualizar el avance material y presupuestal de los municipios de Sabana Centro durante los años 2024 y 2025, en el marco de sus Planes de Desarrollo Municipales 2024–2027”.

Se incluirá una aclaración en tamaño menor y color oscuro derivado del fondo: “Los planes de desarrollo municipales se aprueban durante el primer semestre del año en que los alcaldes inician su mandato. Por esta razón, algunos municipios no programaron avances para 2024”. También se explicará que las metas se clasificaron en cinco frentes temáticos —Seguridad y Convivencia Ciudadana, Políticas Sociales, Desarrollo Económico y Empleo, Movilidad y Seguridad Vial, y Servicios Públicos y Vivienda— y que este estudio revisa las metas de producto de los tres primeros, priorizados por la ciudadanía según la Encuesta de Percepción Ciudadana realizada por Sabana Centro Cómo Vamos.

#### Resumen regional

La sección se titulará **“Avance de los Planes de Desarrollo de la región”**. La primera versión mostrará cuatro indicadores regionales: avance material 2024 y 2025, y ejecución presupuestal 2024 y 2025. Se prevén para una expansión posterior del dashboard: cantidad de metas del ámbito analizado; distribución dentro de los tres frentes estudiados; cantidad de metas sin avance; y cantidad de metas completadas. Cualquier métrica presente o futura debe limitarse a Seguridad y Convivencia Ciudadana, Políticas Sociales y Desarrollo Económico y Empleo; Movilidad y Seguridad Vial y Servicios Públicos y Vivienda no se mostrarán en esta experiencia. La arquitectura visual debe permitir añadir indicadores posteriormente sin rehacer la página.

**Método acordado para el avance material regional anual (2024 y 2025):** se calcula primero un porcentaje por cada meta y por cada año: `(avance real anual de la meta ÷ avance programado anual de esa misma meta) × 100`. Entran al cálculo solo las metas de los tres frentes incluidos en el estudio que tengan valores numéricos válidos tanto para el avance real como para el programado de ese año, y cuyo avance programado sea mayor que cero. El indicador regional será el promedio aritmético simple de esos porcentajes individuales. No se suman ni se promedian directamente los valores absolutos de avance de metas con unidades diferentes; tampoco se calcula el indicador material regional dividiendo la suma de avances reales por la suma de avances programados. El porcentaje individual no se limitará a 100: si una meta supera su programación, su porcentaje reflejará ese sobrecumplimiento.

El panel mostrará el porcentaje regional junto con la cantidad de metas que efectivamente entraron en el promedio (`n`). Para hacer visible la cobertura, se informará también `n` sobre el total de metas del ámbito analizado (los tres frentes seleccionados, excluida la fila 3160), distinguiendo ese indicador de cobertura del porcentaje de avance. Las metas con avance programado igual a cero o sin programación, y las metas sin valores válidos de avance real o programado, no entran en el promedio ni se convertirán en cero: se contabilizarán aparte como no programadas/sin programación válida o sin datos suficientes, según corresponda. La cobertura y estos recuentos se calcularán por año, porque la disponibilidad puede variar entre 2024 y 2025.

**Método acordado para la ejecución presupuestal regional anual (2024 y 2025):** usando las columnas numéricas de presupuesto ejecutado y programado de las metas comprendidas en los tres frentes, se calcula `(suma del presupuesto ejecutado válido ÷ suma del presupuesto programado válido) × 100`. Se incluyen únicamente registros con presupuesto ejecutado y programado válidos y presupuesto programado mayor que cero. No se promedian los porcentajes presupuestales de cada meta: primero se agregan los montos de la misma moneda/unidad y luego se divide. Se presentarán la cobertura —número de metas incluidas respecto del total del ámbito analizado— y, cuando sea posible, los montos agregados usados en numerador y denominador. Los casos sin programación positiva o con valores faltantes se reportarán separadamente, no como cero.

**Avance acumulado por meta:** se usará el valor fuente de `Avance de la meta a la fecha`. Si no existe un dato válido, la interfaz mostrará **“Sin dato”**; no se inferirá ni se reconstruirá sumando `Avance real 2024` y `Avance real 2025`. Si existen tanto avance acumulado válido como meta de cuatrienio válida y positiva, se podrá mostrar el porcentaje individual `(avance a la fecha ÷ meta de cuatrienio) × 100`, siempre junto al avance en su unidad original. Si falta alguno de esos datos o la meta de cuatrienio no es positiva, el porcentaje se mostrará como no disponible, no como cero. “Sin avance” significa que hay dato válido y el avance acumulado es cero; “completada” significa que ese avance alcanza o supera la meta del cuatrienio. Una meta faltante o no programada no se clasificará como cero ni como completada.

**Tratamiento de errores y exclusiones:** las celdas `#DIV/0!` se muestran como `0` conforme a la decisión del usuario; esto no cambia la regla de elegibilidad de los indicadores: para el avance material y presupuestal, un avance/presupuesto programado igual a cero no es denominador válido y se excluye con su conteo separado. Los `#N/A` y `#VALUE!` deben corregirse en la fuente y nunca se interpretan como cero. La fila 3160, que carece de municipio y categoría municipal, queda excluida de todos los cálculos, visualizaciones y denominadores de cobertura. Solo se consideran Seguridad y Convivencia Ciudadana, Políticas Sociales y Desarrollo Económico y Empleo.

#### Mapa y tarjeta municipal

El mapa conservará la geometría municipal ya incluida, pero no codificará el avance mediante una escala coroplética. Los municipios usarán una apariencia neutral, con una señal de selección/hover coherente con el teal y el amarillo de la identidad. Al seleccionar uno, aparecerá una tarjeta con su nombre, espacio reservado para su escudo, categoría del municipio y grupo del municipio —usando las mismas clasificaciones y valores que el mapa de disponibilidad— y el botón **“Ver avance del plan de desarrollo”**. La tarjeta irá junto al mapa en escritorio y en el flujo debajo del mapa en pantallas pequeñas.

#### Detalle municipal e iframe

El botón abrirá el detalle dentro de la misma aplicación y el mismo origen, con una URL compartible que identifique el municipio; habrá una acción para volver al mapa. Esta estrategia evita una página externa o un segundo iframe anidado. La compatibilidad con iframe es un requisito de aceptación obligatorio, no una mejora opcional: se comprobarán carga directa e incrustada, el ajuste de altura, los orígenes permitidos y WordPress en escritorio y móvil. Si la versión no funciona correctamente en iframe, no se considerará lista ni se publicará.

En el detalle, gráficos compararán valores programados y reales por año y una tabla permitirá revisar las metas por categoría. Para cada meta se conservarán y mostrarán los avances y presupuestos en sus unidades originales. Cuando haya datos válidos, se podrá mostrar el porcentaje de avance anual real/programado y, por separado, el porcentaje de avance acumulado respecto de la meta del cuatrienio; si faltan datos o el denominador no es positivo, se mostrará “Sin dato” o “No disponible”, según el caso, nunca cero implícito. La agregación regional seguirá los métodos descritos arriba y mostrará la cobertura correspondiente.

- Mantener la estética, tipografías, paleta y estilo visual existentes: crema/blanco, teal `#008997` y amarillo `#FBC809`, con el rojo reservado para estados que requieran énfasis.
- Crear un encabezado principal con el título acordado y un panel de indicadores de avance material y ejecución presupuestal, desglosados por año y con cobertura de datos visible.
- Ofrecer una vista de mapa interactivo y una vista de tarjetas (“flashcards”) con los nombres de los 11 municipios. La selección de municipio debe sincronizar mapa, tarjetas, indicadores y detalle.
- Añadir filtros para año, municipio y categoría de la meta, así como un detalle accesible de las metas y sus valores programados, reales y presupuestales. La selección y los filtros deben poder representarse en la URL cuando sea apropiado.
- Usar microanimaciones breves y fluidas para selección, cambios de indicadores, transiciones y estados de carga. Respetar `prefers-reduced-motion`, teclado, foco visible, etiquetas accesibles y áreas táctiles.
- Conservar el funcionamiento tanto en URL directa como dentro del iframe: diseño adaptable, altura comunicada de forma segura por `postMessage` y cabeceras `frame-ancestors` alineadas con el dominio de publicación elegido.

### Secuencia de trabajo y criterio de inicio

1. Incorporar la versión corregida del Excel y verificar que los `#N/A` y `#VALUE!` hayan sido resueltos; usar únicamente la hoja `Consolidado ` y excluir la fila 3160.
2. Implementar los métodos acordados en «Resumen regional», separando cobertura, ausencia de programación y falta de datos de un avance igual a cero.
3. Diseñar el modelo y las validaciones de datos, y preparar pruebas para faltantes, duplicados, denominadores cero, errores de fórmula y unidades incompatibles.
4. Implementar el panel principal con mapa, tarjetas municipales, filtros y detalle, conservando la sección de disponibilidad documental debajo.
5. Probar responsive, accesibilidad, microanimaciones y carga en iframe; validar el ajuste automático de altura y los orígenes permitidos.
6. Elegir dónde se alojará la fuente o su salida de solo lectura antes de integrar datos publicados; ejecutar pruebas, lint y build, y revisar una vista previa antes de proponer cualquier cambio remoto.

**Estado de decisiones:** la fuente (`Consolidado `), los cuatro métodos de agregación regional y el tratamiento de faltantes descritos arriba están acordados; la implementación local comenzó. Antes de la integración final de datos falta recibir el Excel con `#N/A` y `#VALUE!` corregidos y elegir la ubicación/proveedor de la fuente de solo lectura. No se publicarán cambios en GitHub ni se pondrá en producción esta fase sin autorización del usuario y sin validar la compatibilidad de iframe. La solicitud, los acuerdos, las reglas y el avance deben permanecer documentados aquí para revisión de otros agentes.

## Actualizar el Excel de disponibilidad documental (módulo secundario)

1. Para actualizar únicamente el módulo secundario de disponibilidad, reemplaza `data/disponibilidad.xlsx` por una versión con la misma hoja principal y las columnas documentales del proyecto. No uses este archivo como fuente del nuevo módulo de seguimiento.
2. Si se agregan años o tipos documentales, actualiza `scripts/build-data.ts` y sus pruebas.
3. Ejecuta `pnpm data:check` para validar municipios, 88 celdas actuales, estados 0/1/2 y descripciones de documentos alternativos.
4. Ejecuta `pnpm build` para generar los JSON de datos y la geometría filtrada en `src/data/` y `src/geo/`.

La columna `Observaciones` se ignora por completo. Los nombres se normalizan y la llave de cada municipio es su código DANE. La geometría fuente está en `data/Municipios_Cundinamarca.geojson`; el pipeline conserva los 11 códigos del estudio y la simplifica.

## Desarrollo y pruebas

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm lint
pnpm format:check
pnpm audit
```

El servidor local escucha en el puerto 3000. La vista de preview de WebDev queda disponible cuando el servidor esté ejecutándose.

## Iframe de WordPress

El archivo `public/iframe-wordpress.html` contiene el fragmento listo para copiar en un bloque **HTML personalizado**. Antes de pegarlo, reemplaza `https://TU-DOMINIO-ELEGIDO.example/` por la URL pública final de la aplicación y el mismo origen en `trustedOrigin`. El listener acepta únicamente mensajes del origen de la app, comprueba que provengan del iframe y acepta alturas entre 420 y 100.000 px; este rango permite que quepan los detalles municipales extensos sin descartar el autoajuste.

El documento `public/_headers` configura `frame-ancestors` para `sabanacentrocomovamos.org` y `www.sabanacentrocomovamos.org`. Añade dominios de prueba específicos antes del despliegue si hacen falta.

## Analítica

La función `track` está en `src/lib/analytics.ts`. Por defecto no envía datos personales. Para activar Umami Cloud, se debe añadir el script oficial del sitio y configurar `VITE_ANALYTICS_ENABLED`; el adaptador usará `window.umami.track` cuando esté disponible.

## Fuentes

Los documentos provienen del Excel de disponibilidad verificado al 21 de octubre de 2026. La geometría fue entregada para este proyecto y queda documentada en `docs/geometria-fuentes.md`, junto con la referencia institucional al DANE/MGN y a DIVIPOLA.

## Estado de la implementación local — 20 de noviembre de 2026

La aplicación compila localmente con 2.674 metas de seguimiento; se excluye la fila 3160 y el módulo de disponibilidad documental continúa debajo. Se probaron la navegación por URL y el iframe temporal en la página WordPress pública desde el navegador, sin guardar ni modificar WordPress. En el Excel fuente analizado siguen pendientes de corrección 13.775 `#N/A` y 4 `#VALUE!`; los 770 `#DIV/0!` se presentan como cero según la regla aprobada.

Pasaron 16 pruebas, ESLint, Prettier, `pnpm data:check`, TypeScript mediante `pnpm build` (`tsc -b`) y `pnpm audit --prod`. La auditoría completa de desarrollo encontró avisos en Vitest/Tinypool y `xlsx`; no se actualizaron dependencias. Ver [el informe de auditoría y sus enlaces a los avisos](docs/security-audit-2026-11-20.md). La verificación de `frame-ancestors` en el hosting definitivo queda pendiente hasta elegirlo. No se han hecho commits, pushes ni publicaciones.
