# Mapa de disponibilidad de la información — Sabana Centro

Aplicación estática e interactiva para consultar la disponibilidad pública de documentos de planeación y gestión en los 11 municipios del estudio. La app funciona en una URL directa y dentro de un iframe de WordPress.

## Siguiente fase — Seguimiento de los Planes de Desarrollo (implementación local)

**Estado: ejecución local iniciada; sin publicación ni cambios en GitHub.** El título principal del aplicativo será **“Seguimiento de los primeros dos años de los Planes de Desarrollo Municipales (2024-2027) - Región Sabana Centro”**. El nuevo seguimiento de avances materiales y presupuestales será la experiencia principal y ocupará la parte superior de la página. La visualización actual de disponibilidad documental se conservará como contenido secundario en la parte inferior.

### Fuente, calidad y esquema de datos

La nueva fuente será un Excel con una fila por meta de producto de los planes de desarrollo municipales. Los campos informados para esa fuente son: Municipio; Categoría de la meta; Meta de cuatrienio; Avance programado 2024; Avance real 2024; Avance programado 2025; Avance real 2025; Presupuesto programado 2024; Presupuesto ejecutado 2024; Presupuesto programado 2025; Presupuesto ejecutado 2025; Avance de la meta a la fecha; Porcentaje de ejecución presupuestal 2024; Porcentaje de ejecución presupuestal 2025; y `Subclasificación Políticas sociales`.

Este Excel debe incorporarse como fuente independiente; no debe reemplazar `data/disponibilidad.xlsx`, que seguirá alimentando la sección secundaria existente.

### Permisos de edición y publicación

La fuente editable debe quedar bajo control del usuario: solo él debe tener permiso para modificarla. La aplicación pública puede consumir una salida de solo lectura con los campos necesarios para visualizar los indicadores; no necesita permisos de edición sobre la fuente. Si se elige una hoja publicada como CSV, se recomienda separar la hoja de publicación de la fuente maestra privada y publicar únicamente los datos que se quieran mostrar en el sitio. Si la fuente completa no puede exponerse en lectura pública, se necesitará un servicio intermedio que la lea con credenciales guardadas de forma segura. La ubicación y el proveedor de publicación todavía están por decidir.

Al incorporar el Excel se deben validar encabezados, unidades, tipos numéricos, identificadores, datos faltantes y duplicados. Una ejecución anual en blanco con programación positiva se interpreta como 0 porque corresponde a una meta sin reporte de la alcaldía. La ausencia total de presupuesto no se interpreta como cero y se muestra como “Los datos de Presupuesto no están disponibles en este momento.” Los errores `#N/A` y `#VALUE!` se conservan como datos no disponibles; `#DIV/0!` se muestra como `0`, pero un denominador programado igual a cero no entra al cálculo regional. No se deben sumar avances materiales de metas expresadas en unidades distintas. Las reglas de agregación regional acordadas se detallan en la sección «Resumen regional».

### Auditoría preliminar del Excel recibido

Se revisó `data/PlanesdeDesarrolloSabanaCentro-Fase2.xlsx`, reemplazado por `PlanesdeDesarrolloSabanaCentro-Fase2(version2).xlsx`. Tiene cinco hojas: `Consolidado ` (nombre con espacio final), `Hoja1`, `Dashboard boceto`, `Consolidado PowerBi` y `Listas`. **La única hoja fuente es `Consolidado `**: contiene 41 columnas y el rango `A1:AO3476`. Se ignoran las demás hojas, incluida `Consolidado PowerBi`. El pipeline normaliza el espacio final del nombre de la hoja.

La hoja principal contiene, además de municipio, meta de producto, frente temático, subclasificación de Políticas Sociales, indicador, unidad de medida, línea base, meta de cuatrienio, categoría y grupo municipal, campos de avance a la fecha y de avance esperado/real para 2024 y 2025, las columnas fuente `Porcentaje de avance`, `Porcentaje de avance 2025` y `Porcentaje de avance promedio`, campos de presupuesto programado/ejecutado para ambos años, porcentajes presupuestales, fecha de corte y campos metodológicos. La versión 2 contiene 41 columnas y reemplaza la fuente anterior; no se suman ambas versiones.

La clasificación contiene cinco frentes, pero la aplicación muestra exclusivamente Seguridad y Convivencia Ciudadana, Políticas Sociales y Desarrollo Económico y Empleo. En el Excel hay 2.675 filas de metas clasificadas en esos tres frentes; la aplicación filtra además los siete municipios con datos solicitados: Nemocón, Tocancipá, Gachancipá, Cajicá, Tenjo, Sopó y Cota. No se muestran ni agregan datos de Movilidad y Seguridad Vial, Servicios Públicos y Vivienda ni de los otros municipios.

La columna `Avance de la meta a la fecha` tiene 2.648 valores numéricos diligenciados y 827 celdas vacías en la versión 2, frente a 215 valores y 3.260 vacíos en la fuente anterior. No se reconstruye a partir de los años: los valores se conservan como `cumulativeProgress`. Las columnas anuales se conservan por meta y municipio. Cuando una ejecución anual está vacía y existe programación positiva, la aplicación muestra 0 y lo incluye como ejecución no reportada; el avance acumulado sigue mostrando “Sin dato” si la fuente no lo informa.

Los valores numéricos que aparecen en las columnas presupuestales de 2024/2025 se usan cuando están disponibles. Las columnas nuevas de porcentaje de avance son la fuente canónica del avance material: se toma `Porcentaje de avance` para 2024 y `Porcentaje de avance 2025` para 2025, y se promedia `Porcentaje de avance promedio` cuando se requiere el promedio de esa columna. El Excel almacena estos porcentajes como decimales y el pipeline los convierte a escala 0–100 para la interfaz. En la versión 2 no se detectaron `#N/A`, se detectaron 52 `#VALUE!` y los errores `#DIV/0!` se convierten explícitamente en 0, tal como indicó el usuario; los `#VALUE!` no se reinterpretan como cero.

La versión 2 incorpora `Subclasificación Políticas sociales`. Para el subgráfico presupuestal, las categorías `Salud`, `Medio ambiente` y `Cultura` se conservan como segmentos independientes; `Educación`, `Inclusión y desarrollo social`, `Deporte y recreación`, `Mujer y género` y cualquier valor vacío se agrupan en **Otros**. El cálculo suma el presupuesto ejecutado de 2024 y 2025 por meta.

La fila 3160 de `Consolidado ` corresponde a una meta de Tocancipá del frente Desarrollo Económico y Empleo. Se incluye en el análisis y en los agregados; no se realiza ninguna asignación territorial por inferencia.

Las columnas `Categoría del municipio` y `Grupo` del Excel no coinciden de forma consistente con los valores usados por el mapa documental actual. Para cumplir la presentación sincronizada, las tarjetas municipales tomarán siempre categoría y grupo de `src/data/disponibilidad.json`; las columnas del Excel de seguimiento solo se comparan y cuentan en `quality.sourceClassificationDifferences` para auditoría, nunca sustituyen la clasificación canónica del mapa.

### Implementación de la fuente entregada — 10 de diciembre de 2026

El propósito de este cambio es hacer funcional la Fase 2 con el archivo entregado por el usuario sin modificar la fuente independiente de disponibilidad documental. El pipeline lee por defecto `data/PlanesdeDesarrolloSabanaCentro-Fase2.xlsx`, usa únicamente la hoja `Consolidado ` y limita los datos del seguimiento a los tres frentes priorizados y a Nemocón, Tocancipá, Gachancipá, Cajicá, Tenjo, Sopó y Cota. El mapa y las tarjetas del seguimiento conservan los 11 municipios del estudio; Chía, Cogua, Tabio y Zipaquirá muestran “Los datos aún no están disponibles” hasta que se cargue su información. El módulo documental inferior también conserva sus 11 municipios.

En la revisión de esta fuente hay presupuesto para Cajicá, Nemocón, Tenjo, Tocancipá y parte de Cota. Sopó y Gachancipá no tienen presupuesto reportado; Cota no lo tiene para 2024. Una meta cuenta como **sin asignación presupuestal** cuando `Presupuesto programado` está vacío o es igual a cero en 2024 y 2025. Si todas las metas del municipio están en esa situación, las secciones correspondientes muestran en gris “Los datos de presupuesto por meta no están disponibles para este municipio”. Una celda de ejecución material o presupuestal vacía con programación positiva se convierte en 0 por la decisión del usuario de interpretar la falta de respuesta de la alcaldía como ejecución aparente de 0. Los errores `#N/A` y `#VALUE!` siguen siendo datos no disponibles.

El script `data:followup` se ejecuta automáticamente como parte de `pnpm build`, de modo que el JSON público se reconstruye desde el Excel versionado antes de compilar la aplicación. Cada ajuste posterior a esta lógica debe conservar esta explicación y actualizarla si cambia la fuente, el universo municipal o la interpretación de los faltantes.

La actualización del 10 de diciembre de 2026 devuelve el mapa de seguimiento a los 11 municipios para que la ausencia de información no oculte el territorio estudiado. Para los cuatro municipios sin registros solo se muestra el aviso corto solicitado y se desactiva el acceso al detalle. También se retiró el botón “Abrir en pantalla completa” del módulo **Mapa de disponibilidad de la información**, porque la aplicación se publicará dentro de un iframe.

La actualización posterior incorpora las dos columnas anuales de porcentaje de avance y la columna `Porcentaje de avance promedio` del Excel. El indicador regional anual promedia los porcentajes fuente válidos de cada año, en lugar de reconstruirlos dividiendo nuevamente los avances absolutos; una celda `#DIV/0!` entra como 0. Con la fila 3160 incluida, los promedios actuales de las columnas fuente son 105,1% para 2024 (1.818 valores) y 105,6% para 2025 (1.821 valores). El promedio de `Porcentaje de avance promedio` es 91,4% sobre 1.817 valores válidos. Los porcentajes se mantienen por meta para el detalle municipal.

La actualización siguiente agrega, al seleccionar uno de los siete municipios con datos, un resumen municipal en la tarjeta junto al mapa. El resumen muestra el promedio municipal de `Porcentaje de avance promedio`, total de metas, metas no programadas por año (avance esperado igual a 0 o sin información), metas sin avance por año (avance real igual a 0), metas sin ejecución presupuestal (presupuesto programado positivo y ejecución igual a 0), metas sin asignación presupuestal (presupuesto programado vacío o igual a 0 en 2024 y 2025) y la distribución de las metas entre los tres frentes priorizados. El total de metas y el total en los tres rubros coincidían en la primera versión porque el pipeline detallado excluía los otros dos frentes.

En el desglose por meta, la columna **Avance total y porcentaje** aparece inmediatamente después del frente temático. Usa exclusivamente `Avance de la meta a la fecha` y `Meta de cuatrenio` para mostrar el avance acumulado y su porcentaje. El semáforo sigue los umbrales solicitados: rojo por debajo de 25%, amarillo desde 25% y por debajo de 40%, y verde desde 40%; cuando no se puede calcular el porcentaje se muestra “Sin dato”.

La tarjeta que aparece junto al mapa permanece estática y solo identifica el municipio, su categoría, su grupo y el acceso al detalle. Al entrar en **Ver avance del plan de desarrollo**, el dashboard se divide en **Datos generales** y **Avance de las Metas**. Datos generales reúne la distribución por frente temático, las líneas estratégicas y los sectores encargados. Avance de las Metas contiene la comparación 2024/2025 de metas programadas y con avance, los conteos de metas no programadas, sin avance, sin ejecución presupuestal, el gauge de total y tres frentes, y los gráficos presupuestales. En la tabla se eliminaron las unidades de medida de los valores de avance para facilitar la lectura; las unidades siguen disponibles en la fuente Excel.

La aplicación ahora se organiza en un menú interno de cuatro páginas, sin iframes anidados: **Inicio** (landing pedagógica), **Avance** (indicadores regionales, mapa municipal y acceso al detalle), **Metas por frente temático** (todas las metas de los municipios con datos, con selector de municipio) y **Mapa de disponibilidad** (módulo documental de los 11 municipios). La página activa se conserva en el hash de la URL (`#avance`, `#metas` o `#disponibilidad`) para permitir enlaces directos. La navegación sigue siendo compatible con el iframe de WordPress: el contenido se monta dentro del mismo documento y el observador de tamaño continúa enviando la altura actualizada al contenedor autorizado.

La pestaña **Inicio** funciona como una landing pedagógica antes de la exploración de datos. Su hero invita a consultar el avance municipal y presenta el periodo 2024–2027. La descripción usa el pasado —“cómo se gestionó tu territorio”— para referirse a los dos primeros años de gobierno. Incluye dos llamados a la acción apilados: uno lleva a **Avance** y otro, con color alternativo, lleva directamente a la explicación de qué es un Plan de Desarrollo Municipal. La tarjeta informativa del hero reutiliza la geometría oficial del mapa de disponibilidad, filtrada por código para incluir únicamente los 11 municipios de Sabana Centro. Se dibuja sin relleno para mostrar el contorno exterior y las divisiones internas correctas, con el periodo centrado arriba y la referencia a los 11 municipios centrada abajo; las 38 geometrías vecinas de contexto no se incluyen en esta tarjeta. La landing presenta a Sabana Centro como una subregión clave de Cundinamarca ubicada en la Sabana de Bogotá e integrada por 11 municipios. Luego define el Plan de Desarrollo Municipal y aclara la participación del Consejo Territorial de Planeación y del Concejo Municipal en su aprobación. Estas dos instancias usan iconos lineales de mapa y parlamento. También muestra una cadena de cinco pasos: formulación y planeación, debate y aprobación, Plan de Desarrollo aprobado, Planes de Acción anuales e Informe de Gestión y rendición de cuentas. El subtítulo explica que la gestión pública avanza en una cadena de cinco pasos. La cadena se presenta como un recorrido visual 1 → 2 → 3 ↓ 4 ← 5, con los pasos 04 y 05 centrados bajo el recorrido superior. La sección de transparencia explica el derecho ciudadano a la información pública y destaca la palabra “TUYA” con resaltado naranja, negrilla y subrayado oscuro. La landing cierra con una línea de tiempo extendida de 2022 a 2029, con una línea continua clara detrás de los años. Los años usan exclusivamente la tipografía Brunson y ahora tienen un tamaño duplicado respecto de la versión anterior; 2024 y 2025 aparecen como años evaluados, 2026 y 2027 como segunda mitad del periodo, 2023 y 2028 como inicio y final del mandato, y 2022 y 2029 como contexto exterior difuminado. En el detalle municipal, la acción de retorno se presenta como **Volver a Municipios**.

La landing conserva la identidad visual de la aplicación: tipografía Lato, paleta teal/cyan y amarilla, superficies claras, hero oscuro, bordes precisos, tarjetas moderadas, foco visible, adaptación a pantallas pequeñas y respeto por `prefers-reduced-motion`. El contenido usa lenguaje sencillo en español de Colombia y no modifica el mapa de disponibilidad documental ni sus datos.

La tarjeta informativa del hero se integra visualmente con el fondo, sin superficie ni sombra independiente. La silueta regional ocupa más espacio y los valores **2024–2027** y **11** comparten el mismo tamaño destacado; sus textos explicativos también aumentaron. Los resaltados de **¡No!** y **TUYA** usan una forma irregular, inclinada y con variaciones de tinta para parecer trazos de marcador manual.

La silueta del mapa se amplió nuevamente hasta ocupar más espacio dentro de la columna del hero, y las leyendas **Periodo de seguimiento** y **municipios de Sabana Centro** tienen ahora mayor tamaño para reforzar la lectura de la tarjeta.

La sección de aprobación del PDM y la cadena pedagógica de cinco pasos usan una tipografía 2 px mayor en sus etiquetas, títulos y descripciones para mejorar la lectura.

Los bloques de la línea de tiempo mantienen una proporción cuadrada acorde con el tamaño ampliado de los años y tienen mayor separación entre sí para evitar que se perciban como una banda continua.

La línea de tiempo amplió el ancho disponible de sus ocho bloques para que los cuadrados se ajusten mejor a los años, con separación horizontal reforzada en escritorio y valores adaptados para cuatro y dos columnas en pantallas pequeñas.

La altura mínima de cada bloque también aumentó para que los años ampliados y sus descripciones permanezcan dentro de los límites visuales.

Los cuadrados de la línea de tiempo tienen más separación entre sí, mientras que los pares extremos **2022–2023** y **2028–2029** mantienen una distancia menor para representar mejor el inicio y el cierre del periodo.

La separación horizontal se reforzó nuevamente para que los espacios entre los cuadrados sean claramente visibles en escritorio, tabletas y móviles.

Las tarjetas regionales de avance físico y ejecución presupuestal usan textos 2 px mayores en etiquetas, títulos, cobertura y notas. Los valores porcentuales principales solo aumentan 1 px para conservar su jerarquía visual.

Los pop-ups de **Grupo** y **Categoría** en la selección municipal tienen botones y paneles de explicación más amplios, con mayor padding y una tipografía más legible.

La aclaración metodológica de los cinco frentes temáticos que aparece en el detalle municipal usa ahora una tipografía mayor para facilitar su lectura.

Las leyendas de las tortas, barras y subdesgloses de los gráficos de comparación presupuestal también tienen una tipografía mayor para facilitar la identificación de cada serie y categoría.

La metadata superior del módulo de disponibilidad —11 municipios, ocho indicadores y fecha de corte— usa viñetas circulares vacías, sin colores semánticos.

La navegación superior muestra únicamente las cuatro páginas como botones de igual ancho. Se retiró la marca visual “SC Sabana Centro Cómo Vamos” del extremo izquierdo para reducir ruido, conservar el foco en las rutas del aplicativo y mantener una distribución uniforme dentro del iframe. El componente sigue conservando el nombre accesible de la navegación y el estado `aria-current` de la pestaña activa.

La selección de un municipio en el mapa documental usa ahora `#002F35`, el mismo color de fondo del título «Mapa coroplético de la disponibilidad de la información», para reforzar la relación visual entre el encabezado y el territorio seleccionado sin modificar la escala cromática de disponibilidad.

El menú ya no muestra el subtítulo “Landing page” debajo de **Inicio**, porque el nombre de la página es suficiente para identificarla. Los encabezados principales de las cuatro pestañas aumentaron de tamaño para mejorar su lectura y jerarquía, manteniendo el desplazamiento horizontal en móviles cuando el ancho disponible no alcanza.

Al pulsar **Ver avance del plan de desarrollo**, la vista conserva la sección regional y reemplaza temporalmente el mapa por el mismo indicador animado de carga usado al inicio. Después de un segundo se abre el detalle municipal; este retraso deliberado permite percibir la transición y evita que el cambio de vista parezca instantáneo.

La transición ahora reutiliza exactamente la animación inicial de `LoadingMap`: la silueta de Sabana Centro se llena verticalmente durante la espera. Se retiró el spinner específico de esta transición y se conserva la regla de `prefers-reduced-motion` del componente compartido.

Cada instancia de `LoadingMap` usa ahora un `clipPath` SVG único. Esto evita que el mapa de carga inicial, que permanece montado de forma oculta, interfiera con la animación al abrir el avance municipal y garantiza que el llenado vuelva a comenzar desde abajo.

La carga inicial conserva el texto **“Cargando mapa”**, mientras que la transición activada por **Ver avance del plan de desarrollo** muestra **“Cargando datos”**. Ambos estados reutilizan la misma silueta y el mismo llenado vertical; `LoadingMap` recibe la etiqueta como propiedad para que el texto visible y la etiqueta accesible permanezcan sincronizados.

En el inicio, la aclaración de los frentes temáticos se presenta como un flujo visual de dos cuadros iguales: el primero muestra los cinco frentes clasificados y el segundo muestra el número 3 junto con la priorización ciudadana de los tres frentes que sí se presentan. Una flecha conecta ambos cuadros en escritorio y se orienta verticalmente en móvil; el primer cuadro se mantiene por debajo de la mitad del ancho de la página para reforzar la lectura de reducción de cinco a tres.

La interfaz usa **Lato** como tipografía única para textos, títulos, controles, indicadores y etiquetas de los mapas. La fuente se carga desde Google Fonts con una familia de respaldo del sistema para conservar la legibilidad si el recurso externo no está disponible.

La actualización visual de esta sesión recalcula la paleta desde cero a partir de `#69A4D3`, siguiendo la lógica explicada en el Reel de referencia: ese cyan es el color **principal**; `#FB8C09` es el **acento de contraste** obtenido por desplazamiento de tono; `#BCE1DB` es la variante **clara** obtenida al reducir la saturación y llevar el brillo a una superficie luminosa; y `#006655` es la variante **oscura** para títulos, foco y contraste. La proporción áurea se usa como criterio de relación entre variantes —61,8% y 38,2%—, no como sustituto de las reglas de accesibilidad. Los estados semánticos como error, alerta presupuestal y éxito mantienen colores propios cuando su significado exige diferenciación. Los tokens viven en `src/styles/global.css` para que los futuros cambios de diseño no tengan que duplicar valores.

La revisión de diseño del 14 de diciembre de 2026 aplica tres referencias externas al código real. La interfaz adopta la dirección **“observatorio editorial”**: una banda superior y una portada verde profunda derivada del menta, superficies claras para el análisis, naranja reservado para selección y acción, bordes precisos y menos tarjetas idénticas con sombras. La jerarquía prioriza el recorrido metodológico → avance regional → selección municipal → detalle, con copy en lenguaje directo y sin etiquetas decorativas innecesarias. El cambio se implementa dentro del stack React/Vite existente, conserva el contrato de iframe y respeta estados de carga, error, vacío, foco y `prefers-reduced-motion`.

Para los gráficos se conservan las medias lunas y el gauge porque forman parte de decisiones visuales ya aprobadas para este proyecto; no se alteran sus cálculos ni denominadores. La revisión aplica criterios de visualización analítica: títulos descriptivos, leyendas explícitas, unidades monetarias, contraste suficiente, lectura sin depender solo del color y microinteracciones que muestran el valor sin ocultar la información. En futuras gráficas nuevas se priorizarán barras, líneas o tablas comparables frente a gráficos circulares decorativos.

El encabezado del detalle de cada municipio incorpora una visualización destacada: **“Por cada 100 pesos programados, mi alcalde invirtió: X”**. `X` se calcula sobre los tres frentes priorizados y los dos años disponibles como `(suma del presupuesto ejecutado válido ÷ suma del presupuesto programado válido) × 100`; solo entran metas con presupuesto programado positivo y presupuesto ejecutado numérico. El resultado se expresa como pesos invertidos por cada 100 pesos programados y, si no existe programación válida, se muestra **“No disponible”**.

En el encabezado municipal, la tarjeta de **Fecha de corte de la fuente** aparece encima del indicador presupuestal. Ambos usan el mismo fondo verde claro y la misma jerarquía cromática para que se entiendan como información contextual de la fuente; el indicador conserva su valor destacado en teal.

Al abrir el dashboard **Avance de las Metas**, las barras de metas no programadas y de resultados crecen desde cero hasta su proporción final. El gauge dibuja progresivamente sus dos arcos y las medias lunas de distribución aparecen por segmentos en secuencia, con un desplazamiento breve entre categorías. Estas animaciones de entrada son puramente visuales, no cambian los cálculos ni los denominadores y se desactivan automáticamente cuando el usuario tiene `prefers-reduced-motion: reduce`.

Cuando todas las metas detalladas de un municipio tienen presupuesto programado vacío o igual a cero en 2024 y 2025, las tarjetas y secciones de ejecución presupuestal no presentan porcentajes que puedan interpretarse como ejecución. En su lugar muestran, en gris oscuro, el mensaje **“Los datos de presupuesto por meta no están disponibles para este municipio”**. En las celdas de las tablas de valores originales por meta se muestra el texto corto **“Dato no disponible”**. La regla no se aplica a municipios con información presupuestal parcial o disponible.

La actualización del dashboard municipal conserva las metas detalladas de los tres frentes priorizados, pero ahora calcula **Total de metas** con las cinco categorías del Excel: también cuenta Movilidad y Seguridad Vial y Servicios Públicos y Vivienda, sin mostrarlas en la tabla de detalle. El indicador **Metas en los tres frentes** continúa usando únicamente los registros detallados, para que la comparación sea explícita. La distribución temática se presenta como una media luna y se ubica a la derecha de las tarjetas compactas de indicadores; en pantallas pequeñas vuelve a una columna para conservar la legibilidad.

Debajo del nombre y del conteo de metas de cada municipio en el detalle se repite la aclaración metodológica de los cinco frentes temáticos. El texto deja explícito que esta revisión presenta únicamente Seguridad y Convivencia Ciudadana, Políticas Sociales y Desarrollo Económico y Empleo, priorizados por la ciudadanía según la Encuesta de Percepción Ciudadana de Sabana Centro Cómo Vamos.

La actualización de la comparación municipal reemplaza las barras de una meta individual y el selector de números por dos barras agregadas para cada año: **Programado** muestra el porcentaje de metas programadas sobre las metas evaluadas y **Real** muestra el porcentaje de metas con avance real sobre ese mismo total. Cada barra conserva también el conteo usado, y debajo se mantiene **Real / programado**, entendido como metas con avance real divididas entre metas programadas. Esta comparación queda al inicio del dashboard **Avance de las Metas**, antes de sus demás gráficos, sin alterar el desglose tabular por meta.

El dashboard gráfico de **Avance de las Metas** conserva cinco visualizaciones compactas. El _half-donut gauge_ usa un arco exterior cyan (`#69A4D3`) que recorre toda la semicircunferencia para representar el **Total de metas** de las cinco categorías del Excel, y un arco interior amarillo (`#FB8C09`) proporcional a **Metas en los tres frentes**; ambos arcos son concéntricos, no tienen relleno interior y terminan con extremos redondeados. Las barras apiladas de **No programadas 2024** y **No programadas 2025** usan como total únicamente las metas en los tres frentes detallados: el segmento amarillo es el conteo no programado y el segmento cyan claro es el restante. Finalmente, las barras horizontales comparan por año **Sin avance** (cyan) y **Sin ejecución presupuestal** (amarillo). El promedio municipal y **Sin asignación presupuestal** permanecen como métricas auxiliares para no perder información. En responsive, los gráficos pasan a una columna y conservan etiquetas y valores legibles.

La composición de **Avance de las Metas** coloca arriba el gauge de total y tres frentes, seguido por las metas no programadas y las metas sin avance y sin ejecución. Debajo se presentan dos gráficos presupuestales con la misma composición de tortas: una torta principal por frente temático, con la porción de Políticas Sociales separada, dos líneas de conexión hacia sus bordes y una segunda torta que desagrega Salud, Medio ambiente, Cultura y Otros con los datos de la versión 2. El total y su título aparecen debajo de cada torta; la leyenda incluye la aclaración de que los valores están expresados en millones de pesos colombianos. La tarjeta de porcentaje de avance promedio del municipio se mantiene debajo de los gráficos, junto con la métrica de metas sin asignación presupuestal.

La nueva sección **Datos generales** presenta dos medias lunas: distribución de metas por frente temático y distribución por `Línea Estratégica`. También muestra un gráfico horizontal de la cantidad de metas por `Responsable Agrupado`, con el título visible **Sector encargado de las metas**. La longitud de cada barra es proporcional a la cantidad de metas a cargo y los sectores alternan colores de la paleta menta/naranja para facilitar la comparación. Todos estos campos se leen directamente de la fuente Excel y las categorías sin valor se agrupan como **Sin dato**.

### Notas técnicas para futuras modificaciones del dashboard

El pipeline `scripts/build-followup-data.ts` conserva en cada registro los campos `strategicLine` y `responsibleSector`, tomados respectivamente de `Línea Estratégica` y `Responsable Agrupado`. Si se cambia el nombre de estas columnas en el Excel, también se debe actualizar la lista de encabezados requeridos y el mapeo del pipeline. El JSON `src/data/seguimiento.json` siempre debe regenerarse mediante `pnpm build`; no se debe editar manualmente.

El módulo de seguimiento carga `src/data/seguimiento.json` como un recurso separado para no inflar innecesariamente el JavaScript principal. La petición tiene un límite de 15 segundos: si el recurso no responde, se cancela la carga, se muestra un mensaje de error y se habilita **Reintentar carga**. Esto evita que una demora de red, un bloqueo del iframe o un servidor que no responda deje la interfaz indefinidamente en “Cargando los datos de seguimiento…”.

Los gráficos de presupuesto programado y ejecutado agrupan por `Frente Temático` y acumulan 2024–2025. Cada torta representa la suma de su columna presupuestal para las tres categorías priorizadas; Políticas Sociales se muestra separada y conectada a su desglose por subclasificación. Los valores faltantes aportan cero al total y la cantidad de metas del denominador no se reduce. Todos los importes se muestran en millones de pesos colombianos.

La animación de las barras presupuestales debe controlar directamente la propiedad `height`; no se debe dejar una transformación permanente `scaleY(0)` en la barra, porque la haría invisible después de la animación. El gauge debe conservar el área `gauge` antes de `stacked` y `outcome` en la cuadrícula responsive. Las clases y áreas CSS de estos gráficos están en `src/styles/followup.css` y el marcado se encuentra en `MunicipalityPlanDetail.tsx`.

Los segmentos y barras del dashboard tienen una microinteracción accesible con cursor o foco de teclado: se amplían levemente, oscurecen su propio color y muestran el porcentaje correspondiente. Los arcos del gauge también tienen una transición de énfasis y un texto alternativo mediante tooltip. Las animaciones de entrada del gauge, la media luna, las barras del dashboard y las barras de **Avance de las metas** se activan con `IntersectionObserver` cuando cada bloque entra en el viewport durante el scroll, para que el usuario pueda percibirlas en el momento de lectura.

Las porciones de ambas tortas muestran el valor de cada frente mediante tooltip accesible y foco de teclado; la segunda torta repite esta interacción para cada subclasificación de Políticas Sociales.

Los números de los acelerómetros regionales se desplazan hacia abajo y se reserva espacio adicional bajo el arco para evitar que se superpongan con el punto central del indicador o con la descripción.

Se retiró el sistema de tarjetas municipales usado como acceso directo al seguimiento. La selección de municipio para consultar el avance ahora se realiza desde el mapa neutral; se conserva la tarjeta del municipio seleccionado y su botón para abrir el detalle del plan.

### Lectura de los indicadores regionales

El avance material regional se toma ahora de las columnas fuente `Porcentaje de avance` y `Porcentaje de avance 2025`, convertidas de decimal a porcentaje y promediadas por año. En el corte del 10 de diciembre de 2026 produce 105,1% para 2024 y 105,5% para 2025. Los valores superiores a 100% reflejan sobrecumplimiento promedio entre las metas con porcentaje fuente válido. La columna `Porcentaje de avance promedio` se conserva y su promedio general es 91,4%; no se usa para reemplazar los indicadores anuales.

La ejecución presupuestal usa otro método: suma el presupuesto ejecutado y lo divide entre la suma del presupuesto programado. En 2024 el resultado es 58,8% (`$238.233.197.562 ÷ $405.393.530.172`), con 839 de 1.825 metas incluidas y cobertura de 46%. En 2025 es 86,6% (`$754.832.948.115 ÷ $871.603.111.194`), con 1.045 metas incluidas y cobertura de 57%. La cobertura indica cuántas metas tienen datos suficientes para el cálculo; no es un porcentaje adicional de avance.

### Experiencia propuesta

#### Textos y jerarquía acordados

El encabezado principal usará el título: **“Seguimiento de los primeros dos años de los Planes de Desarrollo Municipales (2024-2027) - Región Sabana Centro”**. Debajo irá la descripción: “Aplicativo para visualizar el avance material y presupuestal de los municipios de Sabana Centro durante los años 2024 y 2025, en el marco de sus Planes de Desarrollo Municipales 2024–2027”.

Se incluirá una aclaración en tamaño menor y color oscuro derivado del fondo: “Los planes de desarrollo municipales se aprueban durante el primer semestre del año en que los alcaldes inician su mandato. Por esta razón, algunos municipios no programaron avances para 2024”. También se explicará que las metas se clasificaron en cinco frentes temáticos —Seguridad y Convivencia Ciudadana, Políticas Sociales, Desarrollo Económico y Empleo, Movilidad y Seguridad Vial, y Servicios Públicos y Vivienda— y que este estudio revisa las metas de producto de los tres primeros, priorizados por la ciudadanía según la Encuesta de Percepción Ciudadana realizada por Sabana Centro Cómo Vamos.

#### Resumen regional

La sección se titulará **“Avance de los Planes de Desarrollo de la región”**. La primera versión mostrará cuatro indicadores regionales: avance material 2024 y 2025, y ejecución presupuestal 2024 y 2025. Se prevén para una expansión posterior del dashboard: cantidad de metas del ámbito analizado; distribución dentro de los tres frentes estudiados; cantidad de metas sin avance; y cantidad de metas completadas. Cualquier métrica presente o futura debe limitarse a Seguridad y Convivencia Ciudadana, Políticas Sociales y Desarrollo Económico y Empleo; Movilidad y Seguridad Vial y Servicios Públicos y Vivienda no se mostrarán en esta experiencia. La arquitectura visual debe permitir añadir indicadores posteriormente sin rehacer la página.

**Método acordado para el avance material regional anual (2024 y 2025):** se usan las columnas fuente `Porcentaje de avance` y `Porcentaje de avance 2025`, respectivamente, y se calcula el promedio aritmético simple de los valores válidos. Esas columnas ya expresan `(avance real anual ÷ avance programado anual) × 100`; el pipeline convierte su representación decimal a escala 0–100. Los errores `#DIV/0!` equivalen a 0 y participan como cero. No se suman ni se promedian directamente los valores absolutos de avance de metas con unidades diferentes. La columna `Porcentaje de avance promedio` se conserva para análisis y su promedio se calcula de forma independiente.

El panel mostrará el porcentaje regional junto con la cantidad de metas que efectivamente entraron en el promedio (`n`). Para hacer visible la cobertura, se informará también `n` sobre el total de metas del ámbito analizado (los tres frentes seleccionados, incluida la fila 3160), distinguiendo ese indicador de cobertura del porcentaje de avance. Las metas con avance programado igual a cero o sin programación, y las metas sin valores válidos de avance real o programado, no entran en el promedio ni se convertirán en cero: se contabilizarán aparte como no programadas/sin programación válida o sin datos suficientes, según corresponda. La cobertura y estos recuentos se calcularán por año, porque la disponibilidad puede variar entre 2024 y 2025.

**Método acordado para la ejecución presupuestal regional anual (2024 y 2025):** usando las columnas numéricas de presupuesto ejecutado y programado de las metas comprendidas en los tres frentes, se calcula `(suma del presupuesto ejecutado válido ÷ suma del presupuesto programado válido) × 100`. Se incluyen únicamente registros con presupuesto ejecutado y programado válidos y presupuesto programado mayor que cero. No se promedian los porcentajes presupuestales de cada meta: primero se agregan los montos de la misma moneda/unidad y luego se divide. Se presentarán la cobertura —número de metas incluidas respecto del total del ámbito analizado— y, cuando sea posible, los montos agregados usados en numerador y denominador. Los casos sin programación positiva o con valores faltantes se reportarán separadamente, no como cero.

**Avance acumulado por meta:** se usará el valor fuente de `Avance de la meta a la fecha`. Si no existe un dato válido, la interfaz mostrará **“Sin dato”**; no se inferirá ni se reconstruirá sumando `Avance real 2024` y `Avance real 2025`. Si existen tanto avance acumulado válido como meta de cuatrienio válida y positiva, se podrá mostrar el porcentaje individual `(avance a la fecha ÷ meta de cuatrienio) × 100`, siempre junto al avance en su unidad original. Si falta alguno de esos datos o la meta de cuatrienio no es positiva, el porcentaje se mostrará como no disponible, no como cero. “Sin avance” significa que hay dato válido y el avance acumulado es cero; “completada” significa que ese avance alcanza o supera la meta del cuatrienio. Una meta faltante o no programada no se clasificará como cero ni como completada.

**Tratamiento de errores y exclusiones:** las celdas `#DIV/0!` se muestran como `0` conforme a la decisión del usuario; esto no cambia la regla de elegibilidad de los indicadores: para el avance material y presupuestal, un avance/presupuesto programado igual a cero no es denominador válido y se excluye con su conteo separado. Los `#N/A` y `#VALUE!` deben corregirse en la fuente y nunca se interpretan como cero. La fila 3160 se incluye porque la fuente la identifica como una meta de Tocancipá. Solo se consideran Seguridad y Convivencia Ciudadana, Políticas Sociales y Desarrollo Económico y Empleo.

#### Mapa y tarjeta municipal

El mapa conservará la geometría municipal ya incluida, pero no codificará el avance mediante una escala coroplética. Los municipios usarán una apariencia neutral, con una señal de selección/hover coherente con el teal y el amarillo de la identidad. Al seleccionar uno, aparecerá una tarjeta con su nombre, espacio reservado para su escudo, categoría del municipio y grupo del municipio —usando las mismas clasificaciones y valores que el mapa de disponibilidad— y el botón **“Ver avance del plan de desarrollo”**. La tarjeta irá junto al mapa en escritorio y en el flujo debajo del mapa en pantallas pequeñas.

#### Detalle municipal e iframe

El botón abrirá el detalle dentro de la misma aplicación y el mismo origen, con una URL compartible que identifique el municipio; habrá una acción para volver al mapa. Esta estrategia evita una página externa o un segundo iframe anidado. La compatibilidad con iframe es un requisito de aceptación obligatorio, no una mejora opcional: se comprobarán carga directa e incrustada, el ajuste de altura, los orígenes permitidos y WordPress en escritorio y móvil. Si la versión no funciona correctamente en iframe, no se considerará lista ni se publicará.

En el detalle, gráficos compararán valores programados y reales por año y una tabla permitirá revisar las metas por categoría. Para cada meta se conservarán y mostrarán los avances y presupuestos en sus unidades originales. Cuando haya datos válidos, se podrá mostrar el porcentaje de avance anual real/programado y, por separado, el porcentaje de avance acumulado respecto de la meta del cuatrienio; si faltan datos o el denominador no es positivo, se mostrará “Sin dato” o “No disponible”, según el caso, nunca cero implícito. La agregación regional seguirá los métodos descritos arriba y mostrará la cobertura correspondiente.

- Mantener la estética, tipografía Lato y la paleta recalculada: superficies claras, cyan `#69A4D3`, cyan oscuro `#006655` y amarillo `#FB8C09`, con el rojo reservado para estados que requieran énfasis.
- Crear un encabezado principal con el título acordado y un panel de indicadores de avance material y ejecución presupuestal, desglosados por año y con cobertura de datos visible.
- Ofrecer una vista de mapa interactivo y una vista de tarjetas (“flashcards”) con los nombres de los 11 municipios. La selección de municipio debe sincronizar mapa, tarjetas, indicadores y detalle.
- Añadir filtros para año, municipio y categoría de la meta, así como un detalle accesible de las metas y sus valores programados, reales y presupuestales. La selección y los filtros deben poder representarse en la URL cuando sea apropiado.
- Usar microanimaciones breves y fluidas para selección, cambios de indicadores, transiciones y estados de carga. Respetar `prefers-reduced-motion`, teclado, foco visible, etiquetas accesibles y áreas táctiles.
- Conservar el funcionamiento tanto en URL directa como dentro del iframe: diseño adaptable, altura comunicada de forma segura por `postMessage` y cabeceras `frame-ancestors` alineadas con el dominio de publicación elegido.

### Secuencia de trabajo y criterio de inicio

1. Usar la versión entregada del Excel, verificar encabezados y errores, y leer únicamente la hoja `Consolidado `, incluyendo la fila 3160 identificada como Tocancipá.
2. Implementar los métodos acordados en «Resumen regional», separando cobertura, ausencia de programación y falta de datos de un avance igual a cero.
3. Diseñar el modelo y las validaciones de datos, y preparar pruebas para faltantes, duplicados, denominadores cero, errores de fórmula y unidades incompatibles.
4. Implementar el panel principal con mapa, tarjetas municipales, filtros y detalle, conservando la sección de disponibilidad documental debajo.
5. Probar responsive, accesibilidad, microanimaciones y carga en iframe; validar el ajuste automático de altura y los orígenes permitidos.
6. Elegir dónde se alojará la fuente o su salida de solo lectura antes de integrar datos publicados; ejecutar pruebas, lint y build, y revisar una vista previa antes de proponer cualquier cambio remoto.

**Estado de decisiones:** la fuente (`Consolidado `), los cuatro métodos de agregación regional, los siete municipios y el tratamiento de faltantes descritos arriba están acordados para esta entrega. La integración se mantiene local hasta validar el preview, la compatibilidad de iframe y la ubicación de la fuente de solo lectura. No se publicarán cambios en GitHub ni se pondrá en producción esta fase sin autorización del usuario.

## Actualizar el Excel de disponibilidad documental (módulo secundario)

1. Para actualizar únicamente el módulo secundario de disponibilidad, reemplaza `data/disponibilidad.xlsx` por una versión con la misma hoja principal y las columnas documentales del proyecto. No uses este archivo como fuente del nuevo módulo de seguimiento.
2. Si se agregan años o tipos documentales, actualiza `scripts/build-data.ts` y sus pruebas.
3. Ejecuta `pnpm data:check` para validar municipios, 88 celdas actuales, estados 0/1/2 y descripciones de documentos alternativos.
4. Ejecuta `pnpm build` para generar los JSON de datos y la geometría filtrada en `src/data/` y `src/geo/`.

La columna `Observaciones` se ignora por completo. Los nombres se normalizan y la llave de cada municipio es su código DANE. La geometría fuente está en `data/Municipios_Cundinamarca.geojson`; el pipeline conserva los 11 códigos del estudio y la simplifica.

### Regla de lectura para planes de acción ejecutados

La salida documental conserva en cada municipio el campo `entregoPlanEjecutado`, construido a partir de la columna «Entrego o confirmo la información» entregada para esta actualización. El valor `1` se guarda como `true` y el valor `0` como `false`; la fuente editable principal `data/disponibilidad.xlsx` no se reemplaza.

En el detalle municipal, la tarjeta usa el texto **«Disponibilidad pública de los documentos relacionados con la ejecución del Plan de Desarrollo Municipal 2024-2027.»** como introducción. El estado `0` se presenta como **«No publicada»**. Para un plan de acción ejecutado con estado `0`, cuando `entregoPlanEjecutado` es `true`, la celda usa un naranja claro y la etiqueta exacta **«No publicada, pero provista por la alcaldía»**. La regla se limita a los planes ejecutados y distingue la entrega confirmada de la publicación visible en las páginas municipales. Además, cuando corresponde, se muestra debajo del texto introductorio el mensaje exacto **«La alcaldía entregó información sobre los planes de acción»**.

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

El servidor local escucha en el puerto 3000. La vista de preview de WebDev queda disponible cuando el servidor esté ejecutándose. `vite.config.ts` permite los dominios de forwarding `.us4.manus.computer` y `.us5.manus.computer`, porque el preview puede recibirse desde cualquiera de esas terminaciones y Vite bloquea por defecto los hosts externos. Esta excepción se limita al servidor de desarrollo y no cambia los orígenes permitidos para el iframe de producción.

### Publicación en GitHub Pages

El workflow `.github/workflows/deploy-pages.yml` compila la aplicación con GitHub Actions y publica `dist` en GitHub Pages cada vez que cambia `main`. En producción, Vite usa la base `/Fase-2-sccv/`, mientras que el preview local conserva `/`. La URL esperada es `https://teez-21.github.io/Fase-2-sccv/`.

Para activar el sitio, en GitHub abre **Settings → Pages**, selecciona **GitHub Actions** como fuente de publicación y ejecuta el workflow `Deploy to GitHub Pages`. El repositorio actual es privado; la disponibilidad pública de Pages depende del plan y de la configuración de visibilidad de la cuenta. No se crea un repositorio adicional.

## Iframe de WordPress

El archivo `public/iframe-wordpress.html` contiene el fragmento listo para copiar en un bloque **HTML personalizado**. Antes de pegarlo, reemplaza `https://TU-DOMINIO-ELEGIDO.example/` por la URL pública final de la aplicación y el mismo origen en `trustedOrigin`. El listener acepta únicamente mensajes del origen de la app, comprueba que provengan del iframe y acepta alturas entre 420 y 100.000 px; este rango permite que quepan los detalles municipales extensos sin descartar el autoajuste.

El documento `public/_headers` configura `frame-ancestors` para `sabanacentrocomovamos.org` y `www.sabanacentrocomovamos.org`. Añade dominios de prueba específicos antes del despliegue si hacen falta.

## Analítica

La función `track` está en `src/lib/analytics.ts`. Por defecto no envía datos personales. Para activar Umami Cloud, se debe añadir el script oficial del sitio y configurar `VITE_ANALYTICS_ENABLED`; el adaptador usará `window.umami.track` cuando esté disponible.

## Fuentes

Los documentos provienen del Excel de disponibilidad verificado al 21 de octubre de 2026. La geometría fue entregada para este proyecto y queda documentada en `docs/geometria-fuentes.md`, junto con la referencia institucional al DANE/MGN y a DIVIPOLA.

## Estado de la implementación local — 10 de diciembre de 2026

La aplicación compila localmente con las metas de seguimiento detalladas de los siete municipios solicitados; la fila 3160 se incluye como una meta adicional de Tocancipá y el módulo de disponibilidad documental continúa debajo. El JSON también conserva conteos municipales de las cinco categorías para el total y la media luna del dashboard. La versión 2 contiene 52 `#VALUE!` y 6.312 `#DIV/0!` dentro del universo leído; los `#DIV/0!` se presentan como cero según la regla aprobada y los `#VALUE!` permanecen como datos no disponibles.

Pasaron 19 pruebas, ESLint, Prettier, TypeScript mediante `pnpm build` (`tsc -b`) y `git diff --check`. La verificación de `frame-ancestors` en el hosting definitivo queda pendiente hasta elegirlo. No se han hecho commits, pushes ni publicaciones.

### Gráficas de presupuesto por frente — estado sin datos y escalas

La torta de **Presupuesto ejecutado por frente temático** y la gráfica de **Presupuesto programado por frente temático** comparten la regla de disponibilidad presupuestal del dashboard municipal. Si todas las metas del municipio tienen el presupuesto programado vacío o igual a cero en 2024 y 2025, ambas visualizaciones no muestran datos: se reemplazan por un panel gris oscuro con el mensaje exacto **«Los datos de presupuesto no están disponibles en este momento»**. Esta condición se limita a la ausencia total de asignación presupuestal; no convierte en indisponible una gráfica cuando solo falta una parte de sus valores.

Cuando hay datos, las tortas ejecutada y programada usan el acumulado 2024–2025 por frente y mantienen la categoría de Políticas Sociales conectada mediante dos líneas a la torta de Salud, Medio ambiente, Cultura y Otros. Los totales quedan debajo del gráfico y la aclaración de unidades queda debajo de la leyenda.

### Ajuste de gráficos presupuestales — 16 de diciembre de 2026

Por solicitud del usuario, se reemplazó la composición anterior —torta ejecutada junto a un panel de desglose y barras para presupuesto programado— por una composición consistente en ambos indicadores. El segmento de Políticas Sociales se separa ligeramente de la torta principal y dos líneas visuales apuntan desde sus bordes hacia la torta secundaria de subclasificaciones. El total dejó de estar dentro del círculo y ahora aparece debajo de cada gráfico. Los importes se convierten visualmente a millones de pesos colombianos y la aclaración se muestra debajo de la leyenda.

Se modificaron `src/components/followup/MunicipalityPlanDetail.tsx`, `src/styles/followup.css` y este README. La validación posterior pasó: `pnpm test` (20 pruebas), `pnpm lint`, `pnpm format:check`, `pnpm build` y `git diff --check`. No se hizo commit ni push de este ajuste visual.

### Registro de cambios y ejecuciones — 16 de diciembre de 2026

La fuente `data/PlanesdeDesarrolloSabanaCentro-Fase2.xlsx` fue reemplazada por `PlanesdeDesarrolloSabanaCentro-Fase2(version2).xlsx`, con SHA-256 `3363f649b854c5b1e9715788855e65e589d071928d15effcd4b97e7446d43afe`. La fuente anterior tenía SHA-256 `44d26add504fe6a72a9a30c2845399421013db0759267f301428d356ae6c462`. Se preservó sin cambios `data/disponibilidad.xlsx`.

La comparación de `Avance de la meta a la fecha` confirmó el objetivo del usuario: la versión 2 contiene 2.648 valores numéricos diligenciados y 827 vacíos, mientras que la versión anterior tenía 215 valores y 3.260 vacíos. El pipeline no suma avances anuales para completar esta columna. Tras `pnpm data:followup`, el bundle quedó con 1.826 metas, 1.799 avances acumulados numéricos, 27 metas sin avance acumulado, 0 errores en esa columna, mínimo 0, máximo 206.907 y promedio 451,82959.

La ejecución también confirmó 2.675 metas de los tres frentes priorizados en la fuente antes del filtro municipal, 1.826 registros incluidos de los siete municipios, 852 filas de otros municipios excluidas, 1.275 diferencias de categoría y 1.819 diferencias de grupo frente al mapa. Los errores globales del bundle quedaron en 0 `#N/A`, 6.312 `#DIV/0!` y 52 `#VALUE!`; `#DIV/0!` sigue representándose como cero y `#VALUE!` como dato no disponible.

Por decisión del usuario, la fila 3160 dejó de excluirse del seguimiento. La fila fue inspeccionada directamente en la hoja `Consolidado ` y contiene la meta 237 de Tocancipá, frente Desarrollo Económico y Empleo; por tanto, se incorporó sin inferir ni reasignar su municipio. Se modificaron `scripts/build-followup-data.ts`, `src/lib/followup-types.ts`, `tests/followup.test.ts`, `plan.md`, `TODO.md` y este README. El pipeline dejó de emitir el contador obsoleto `excludedRow3160` y la prueba ahora exige que el registro `excelRow: 3160` exista.

La ejecución inicial `pnpm data:followup && pnpm test` detectó una referencia residual a `excludedExcelRow`; se eliminó esa condición auxiliar. La segunda ejecución generó 1.826 metas, pero encontró una expectativa antigua de 1.817 valores anuales. Se actualizaron las expectativas con los valores derivados del Excel: 1.818 valores válidos en 2024 con promedio 105,08641%, 1.821 valores válidos en 2025 con promedio 105,61034% y 1.817 valores válidos de promedio fuente con media 91,43264%.

La primera validación completa se detuvo en `pnpm format:check` porque Prettier detectó el pipeline modificado. Después de ejecutar `pnpm exec prettier --write scripts/build-followup-data.ts`, la validación final pasó completamente: `pnpm test` (19 pruebas), `pnpm lint`, `pnpm format:check`, `pnpm build` (incluye `data:build`, `data:followup`, `tsc -b` y Vite) y `git diff --check`. El build final generó 1.826 metas, con 1.275 diferencias de categoría y 1.819 de grupo frente al mapa; se conservaron 6.312 errores `#DIV/0!`, 28 `#VALUE!` y 0 `#N/A`. Quedaron modificados el README, `TODO.md`, `plan.md`, el pipeline, los tipos, la prueba y `src/data/seguimiento.json`. No se hizo commit ni push.

Después de incorporar la versión 2 del Excel, la validación vigente pasó completamente: `pnpm test` (20 pruebas), `pnpm lint`, `pnpm format:check`, `pnpm build` —incluye `data:build`, `data:followup`, TypeScript y Vite— y `git diff --check`. El build regeneró también los datos documentales sin modificar su fuente y produjo el bundle de seguimiento con 1.826 metas y la fila 3160 incluida. No se hizo commit, push ni publicación; los cambios permanecen únicamente en el entorno local para revisión y autorización expresa.

### Revisión visual y de experiencia: menú por páginas

La reorganización por páginas se revisó localmente aplicando los criterios de UI UX Pro Max, Taste y Anti-slop en modo DURING. El proyecto no contiene `DESIGN.md`; la dirección visual vigente usa superficies claras, cyan `#69A4D3`, cyan oscuro `#006655`, amarillo `#FB8C09` y Lato. Esta decisión evita introducir una dirección genérica y mantiene continuidad con el nuevo sistema visual.

Los ajustes realizados en esta revisión tienen estos propósitos:

- La marca y las pestañas principales conservan áreas táctiles mínimas de 44 px, con una altura ligeramente mayor para las pestañas y una lectura cómoda en teclado.
- Los subtítulos de las pestañas usan tonos más oscuros para mantener contraste WCAG AA sobre las superficies claras de la paleta menta.
- Los controles `select` muestran cursor de interacción y los controles deshabilitados muestran cursor de estado no disponible, de modo que la affordance no dependa únicamente del color.
- Los anclajes del mapa y del detalle reservan espacio bajo la navegación sticky para que el encabezado de cada página no quede oculto después de una navegación o de usar atrás y adelante.
- En pantallas pequeñas, las pestañas siguen siendo desplazables horizontalmente, pero ahora usan snap de desplazamiento y targets de mayor altura. El overflow queda contenido en la barra de navegación, no en el documento completo.

No se modificaron las fuentes editables, los cálculos, el modelo de datos, el mapa de disponibilidad ni el mecanismo de ajuste de altura para iframe. Estos cambios permanecen locales y todavía no tienen commit ni push.

### Menú superior con botones uniformes

El menú principal ahora distribuye sus cuatro destinos en botones de igual ancho dentro de la barra superior. La marca institucional y el subtítulo «Landing page» se retiraron porque ya no aportaban información necesaria a la navegación; los botones comparten la misma proporción para que ninguna página parezca más importante por ocupar más espacio. En móvil, los cuatro botones mantienen exactamente el mismo ancho de 148 px y se desplazan horizontalmente dentro de la barra para conservar legibilidad, targets táctiles y acceso al estado activo.

### Limpieza conservadora con Ponytail

Se aplicó Ponytail con criterio conservador: se eliminó `src/components/MunicipalityList.tsx` porque no tenía imports ni callers en la aplicación actual, y se retiraron únicamente reglas CSS huérfanas asociadas a la marca, el encabezado antiguo, el pie de página obsoleto y selectores de componentes que ya no se renderizan. No se eliminaron validaciones, pruebas, accesibilidad, seguridad, manejo de errores, datos generados, compatibilidad con iframe ni lógica de navegación. Durante la limpieza se repararon selectores y cierres CSS afectados por la eliminación; Prettier se ejecutó después de esa reparación.

La comprobación local final pasó con `pnpm format:check`, `pnpm test -- --run` (19 pruebas), `pnpm lint`, `pnpm build` y `git diff --check`. No se hizo commit, push ni publicación. No se realizó todavía una auditoría visual completa en el preview ni una prueba de incrustación real en WordPress; esas son las comprobaciones pendientes y constituyen el riesgo residual de esta limpieza.

### Reorganización de Avance y exploración detallada — 16 de diciembre de 2026

El dashboard municipal ahora permanece dentro de la pestaña **Avance** después de seleccionar un municipio y abrir “Ver avance del plan de desarrollo”; ya no cambia automáticamente a la pestaña de metas. La pestaña **Metas por frente temático** quedó reservada para la sección **Exploración detallada**, con filtro municipal, filtro por frente y búsqueda de meta o indicador. El municipio seleccionado se conserva mediante `planMunicipio` y `planVista` en la URL.

Se añadió al final del dashboard municipal el botón inferior derecho **“Ir a exploración detallada”**. Este botón lleva a la pestaña de metas con la tabla ya filtrada por el municipio seleccionado. Se actualizó `FollowupDashboard.tsx`, `MunicipalityPlanDetail.tsx` y `followup.css`. La validación pasó con `pnpm test` (20 pruebas), `pnpm lint`, `pnpm format:check`, `pnpm build` y `git diff --check`. La navegación se comprobó en la previsualización con Tocancipá: el dashboard permaneció en Avance y la tabla abrió en Metas con Tocancipá seleccionado. No se hizo commit ni push de este ajuste.

### Selector municipal por tarjetas en Avance — 16 de diciembre de 2026

En la pestaña **Avance**, el selector tipo mapa de la exploración municipal se reemplazó por una página dinámica con tarjetas anchas para los 11 municipios. Cada tarjeta muestra el nombre, categoría y grupo; al pasar el cursor, recibir foco o quedar seleccionada, se rellena con una microanimación horizontal usando el color teal de la página. Las tarjetas conservan `aria-pressed`, navegación por teclado, foco visible y adaptación responsive a tres, dos y una columna.

Este cambio solo afecta el selector municipal del seguimiento en `FollowupDashboard.tsx` y añade `MunicipalitySelectionGrid.tsx` y sus estilos en `followup.css`. El mapa de disponibilidad documental y sus componentes no fueron tocados. La validación posterior pasó con `pnpm test` (20 pruebas), `pnpm lint`, `pnpm format:check`, `pnpm build` y `git diff --check`. No se hizo commit ni push.

La revisión del repositorio confirma que el selector actual de **Avance** usa `MunicipalitySelectionGrid` en `FollowupDashboard.tsx`; no se renderiza un mapa para elegir municipios. Se conserva `NeutralMunicipalityMap.tsx` como rastro técnico del selector anterior, pero no tiene referencias activas desde el dashboard. El historial identifica el reemplazo en el commit `3a605e4` (**Mejorar gráficos presupuestales y navegación**). El mapa de disponibilidad documental es un componente distinto y continúa funcionando como mapa.

### Actualización del selector municipal por tarjetas — 16 de diciembre de 2026

La pestaña **Avance** ahora usa tarjetas anchas para seleccionar los 11 municipios. Cada tarjeta es un control de acción accesible: al pulsarla abre directamente el dashboard municipal en la misma pestaña mediante `planMunicipio` y `planVista=detalle`; ya no requiere un botón intermedio. Se eliminó del selector el bloque inferior **Municipio seleccionado** y el botón **Ver avance del plan de desarrollo**. Las tarjetas conservan el relleno animado al pasar el cursor, el estado seleccionado, el foco visible, `aria-pressed` y una flecha circular en negativo en la esquina inferior derecha para comunicar la navegación.

Debajo de las tarjetas se añadieron dos ayudas desplegables accesibles, **¿Qué es grupo?** y **¿Qué es categoría?**, reutilizando el contenido metodológico del módulo de disponibilidad documental sin modificar ese mapa ni sus componentes. Las ayudas se presentan como controles `details/summary`, con foco visible y comportamiento responsive.

Durante esta modificación se corrigió también una referencia residual a `hasMunicipalityData` en `FollowupDashboard.tsx`, reemplazándola por la comprobación de registros filtrados disponibles. Se ejecutó Prettier y la validación completa: `pnpm test` (20 pruebas exitosas), `pnpm lint`, `pnpm format:check`, `pnpm build` y `git diff --check`. El build regeneró los datos de seguimiento con 1.826 metas y mantuvo incluida la fila 3160. Estos cambios permanecen únicamente locales: no se realizó commit, push ni publicación.

### Conectores presupuestales y navegación fluida — 16 de diciembre de 2026

Se corrigió la composición de las gráficas presupuestales por frente temático. Las líneas ya no usan posiciones fijas: ahora se calculan a partir de los dos ángulos que delimitan la sección **Políticas Sociales** de la primera torta y terminan en el borde de la torta de desglose. El overlay SVG mantiene las conexiones alineadas en escritorio y se oculta cuando las tortas se apilan en pantallas pequeñas para evitar trazos incorrectos entre columnas inexistentes.

El menú superior incorpora una animación tipo **tap pill glide**. Una pastilla activa mide la pestaña seleccionada y se desplaza suavemente entre **Inicio**, **Avance**, **Metas por frente temático** y **Mapa de disponibilidad**. La interacción conserva los estados de teclado, `aria-current`, desplazamiento horizontal en móvil y desactiva la transición cuando el usuario tiene activado `prefers-reduced-motion`.

Se ejecutaron `pnpm test` (20 pruebas exitosas), `pnpm lint`, `pnpm format:check`, `pnpm build` y `git diff --check`. El build mantuvo la regeneración de 1.826 metas y la fila 3160 incluida. Los cambios permanecen locales; no se realizó commit, push ni publicación.

### Ajuste del indicador del menú superior — 16 de diciembre de 2026

Por decisión de diseño, la pastilla redondeada del menú se reemplazó por un indicador rectangular alineado con la forma original de los botones. Se conserva la animación **glide**: el fondo tenue, la sombra y la línea inferior amarilla se desplazan suavemente hasta la pestaña activa, manteniendo la lectura de la sección actual sin usar una forma tipo pill.

### Orientación fija de las tortas presupuestales — 16 de diciembre de 2026

La torta principal de presupuesto ahora se rota dinámicamente para que el centro de **Políticas Sociales** quede siempre a la derecha, equivalente a 180° en la convención visual solicitada. Las líneas de conexión dejaron de depender de los límites variables del segmento: la superior usa las anclas de 90° en ambas tortas y la inferior las anclas de 270° en ambas tortas. Así, la composición mantiene la misma orientación y lectura para todos los municipios y para presupuesto ejecutado y programado.

### Corrección de unidades y anclaje exacto de conectores — 16 de diciembre de 2026

Los totales de las gráficas presupuestales ahora se muestran en **millones de pesos colombianos**, con dos decimales y sin separador de miles para conservar el formato solicitado, por ejemplo: `419528,30`. La aclaración bajo la leyenda ahora dice: **Valores expresados en millones de pesos colombianos; acumulado de 2024 y 2025.**

La causa de la desalineación de las líneas era que se calculaban con porcentajes aproximados del contenedor, aunque cada torta SVG podía tener dimensiones reales distintas. La implementación ahora mide las cajas reales de ambos SVG mediante `getBoundingClientRect` y `ResizeObserver`, calcula los puntos de circunferencia de 90° y 270° y convierte esas coordenadas al overlay. Así las líneas parten y terminan exactamente en las tortas después de cualquier cambio de tamaño, mientras la torta principal conserva Políticas Sociales orientada a la derecha.

La presentación de millones usa truncamiento a dos decimales —no redondeo— para evitar que Cajicá aparezca como `419528,31`; el total visible queda como `419528,30 mill.` según el formato solicitado.

### Rediseño de gráficos presupuestales por año — 16 de diciembre de 2026

La sección presupuestal ahora presenta únicamente dos tortas de **Presupuesto ejecutado por frente temático**, una para 2024 y otra para 2025, cada una con su desglose conectado de Políticas Sociales. Se eliminó la torta de presupuesto programado acumulado. Los valores de las tortas y sus tooltips se muestran en millones de pesos colombianos con separador de miles mediante punto y decimales mediante coma; se eliminó el texto `mill.` junto a cada dato y la unidad queda indicada en la aclaración inferior.

Debajo de las tortas se muestran dos gráficos de barras agrupadas, uno por año, que comparan **Programado** y **Ejecutado** para Seguridad, Políticas Sociales y Desarrollo económico. El eje vertical expresa millones de pesos colombianos, el eje horizontal identifica los frentes y cada barra tiene tooltip accesible con su valor exacto.

La validación posterior pasó con 20 pruebas, ESLint, Prettier, TypeScript, build de Vite y `git diff --check`. No se realizó commit ni push.

### Corrección de barras comparativas — 16 de diciembre de 2026

Las gráficas anuales ahora se titulan **Programado vs ejecutado · 2024** y **Programado vs ejecutado · 2025**. Las barras no eran visibles porque la animación vertical intentaba sobrescribir la altura de los rectángulos SVG con una variable CSS inexistente; se retiró esa animación incompatible y se conservaron las alturas calculadas directamente por los datos del SVG.

Se repitieron las pruebas, lint, formato, TypeScript, build y `git diff --check`; todo pasó correctamente. No se realizó commit ni push.

### Tooltips y barras redondeadas — 16 de diciembre de 2026

Los cuatro gráficos presupuestales —ejecutado 2024, ejecutado 2025, programado vs ejecutado 2024 y programado vs ejecutado 2025— ahora muestran un tooltip visible al pasar el cursor sobre cada porción o barra. El tooltip indica el frente, la serie y el valor en millones de pesos; también aparece al navegar por teclado mediante foco. Las barras comparativas tienen esquinas superiores redondeadas mediante atributos SVG `rx` y `ry`.

### Tooltip ubicado en el desglose — 16 de diciembre de 2026

El tooltip de los segmentos de la torta secundaria ahora se posiciona dentro del contenedor del propio gráfico de **Desglose**, en lugar de aparecer sobre la torta principal. El encabezado visible se simplificó de **Desglose conectado** a **Desglose**. Se conserva el tooltip separado de la torta principal y la navegación por teclado.

### Categorías completas y leyendas con scroll — 16 de diciembre de 2026

El desglose de Políticas Sociales dejó de agrupar categorías en una lista fija: ahora genera una porción para cada subclasificación real encontrada en los datos. En el corte actual son ocho: Salud, Medio ambiente, Cultura, Educación, Inclusión y desarrollo social, Deporte y recreación, Mujer y género y Otros. Su leyenda muestra cuatro elementos simultáneamente y permite desplazarse verticalmente para consultar los demás.

La leyenda de **Líneas estratégicas** en el dashboard también tiene desplazamiento vertical, con cinco elementos visibles al mismo tiempo. Las tortas conservan tooltips por segmento y las leyendas mantienen sus valores.

La validación pasó con 20 pruebas, ESLint, Prettier, TypeScript, build de Vite y `git diff --check`. No se realizó commit ni push.
