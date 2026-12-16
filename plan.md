# Plan de implementación — Mapa de disponibilidad de la información

## 1. Alcance y decisiones interpretadas

Se construirá una aplicación web estática, independiente y embebible por iframe para Sabana Centro Cómo Vamos. El propósito es mostrar a la ciudadanía, periodistas y funcionarios qué tan disponible está la información pública relevante para revisar el avance e inversión de los planes de desarrollo municipal 2024–2027 durante 2024 y 2025.

La aplicación trabajará con los 11 municipios del estudio: Cajicá, Chía, Cogua, Cota, Gachancipá, Nemocón, Sopó, Tabio, Tenjo, Tocancipá y Zipaquirá. Los municipios se identificarán internamente por código DANE, no por el nombre.

La fuente será el Excel entregado por el usuario. Se ignorará por completo `Observaciones`. Las columnas `Grupo` y `Categoría del Municipio` se tratarán como metadatos de filtro, no como indicadores documentales. Los ocho indicadores documentales serán:

- Plan de acción ejecutado 2024 (`Plan 2024`).
- Plan de acción ejecutado 2025 (`Plan 2025`).
- Plan de acción programado 2024.
- Plan de acción programado 2025.
- Informe de gestión 2024.
- Informe de gestión 2025.
- Ejecución presupuestal 2024.
- Ejecución presupuestal 2025.

El estado normal mostrará y calculará únicamente los primeros cuatro indicadores. Un control destacado, con el texto solicitado, permitirá **agregar información para la contrastación de información de gestión y presupuestal** e incorporar los cuatro indicadores adicionales. En ambos modos el filtro de año permitirá `Ambos`, `2024` y `2025`; el denominador y la escala se recalcularán según la selección.

Los valores significan `0 = no disponible`, `1 = disponible` y `2 = documento alternativo`. Los valores `2` se mostrarán aparte y no sumarán al conteo de disponibles. Sus descripciones serán:

- Cajicá: Ejecución presupuestal 2024 y 2025 → “Estados financieros anuales”.
- Gachancipá: Informe de gestión 2025 → “Otro informe sobre las decisiones y el manejo de los recursos”.

La validación excluirá explícitamente `Grupo` y `Categoría` de las 88 celdas documentales, evitando interpretar sus números como estados de documentos.

## 2. Diseño propuesto

### Alternativas consideradas

- **Cartografía editorial inmersiva** — 0,08: una narración visual que lleva del mundo a Sabana Centro con capas cartográficas, grandes cifras y controles tipo ficha.
- **Observatorio cívico modular** — 0,06: una interfaz más sobria de tablero público, basada en tarjetas, tabla y comparaciones directas.
- **Atlas de datos luminoso** — 0,04: una composición más experimental, con mapas flotantes, líneas de conexión y estados cromáticos intensos.

### Dirección elegida: Cartografía editorial inmersiva

- **Movimiento de diseño:** scrollytelling cartográfico contemporáneo, con sensación de atlas público y lectura periodística.
- **Principios:** claridad antes que ornamentación; contexto territorial antes del dato; cada indicador debe explicar qué cuenta; los controles deben permanecer legibles y accionables.
- **Filosofía de color:** blanco como superficie de lectura; teal `#008997` como identidad y señal de contexto; amarillo `#FBC809` para llamadas a la acción; escala de disponibilidad de rojo intenso a verde intenso; texturas, iconos y texto para que el color nunca sea la única codificación.
- **Paradigma de composición:** una columna narrativa de ancho controlado con un hero editorial y acelerómetro de planes, seguida de un área de exploración que alterna mapa, tabla y detalle sin depender de una cuadrícula rígida.
- **Elementos distintivos:** acelerómetro semicircular para planes de acción; franja teal con título amarillo sobre el mapa municipal; tarjetas con radio de 20 px y bordes suaves.
- **Interacción:** el usuario siempre podrá explorar por mapa, lista o tabla. El clic, toque, Enter y foco de teclado producirán el mismo detalle. Los filtros actualizan mapa, tabla, resumen, etiquetas accesibles y URL de forma sincronizada.
- **Animación:** se eliminó el mapa mundial por decisión visual posterior. Las transiciones restantes serán cortas y funcionales; `prefers-reduced-motion` desactivará los efectos no esenciales.
- **Tipografía:** Lato para títulos y subtítulos; Roboto para texto, controles, tablas y datos. `lang="es-CO"` e `Intl.NumberFormat('es-CO')` para cifras.
- **Voz:** directa, pública y explicativa. Ejemplos: “¿Qué información puede consultar la ciudadanía?” y “Agrega documentos para contrastar gestión y presupuesto”.
- **Marca:** no se inventará un logotipo; el encabezado usará una marca tipográfica editorial basada en Lato, con una pequeña retícula cartográfica como recurso propio.
- **Color distintivo:** teal `#008997`, usado como hilo visual entre contexto, controles seleccionados y mapa de la región.

## 3. Arquitectura técnica

- Vite + React + TypeScript estricto.
- SVG accesible para los 11 polígonos municipales, con contexto gris claro de municipios vecinos.
- `d3-geo` para proyección y `d3-scale` para escalas; se evitarán Leaflet y MapLibre.
- Pipeline de construcción en `scripts/` que lee el Excel, normaliza encabezados y nombres, añade códigos DANE, genera JSON en formato largo y valida el esquema antes del build.
- Configuración separada para descripciones de documentos alternativos.
- Datos compilados en `src/data/` y geometría municipal versionada en `src/geo/`.
- Componentes separados para acelerómetro, filtros, mapa, leyenda, tabla, lista, detalle, resumen y pie de fuente.
- Estado derivado de la URL con `tipo`, `anio`, `grupo`, `categoria`, `modo` y `municipio`; valores inválidos se corrigen a defaults seguros.
- `ResizeObserver` para ajustar la app al ancho del contenedor del iframe y enviar altura mediante `postMessage` solo a los orígenes exactos `https://sabanacentrocomovamos.org` y `https://www.sabanacentrocomovamos.org`.
- Función `track(evento, propiedades)` detrás de un adaptador de analítica. Umami Cloud será el valor por defecto cuando se configure el sitio, sin datos personales.
- Cabeceras de hosting preparadas para `Content-Security-Policy: frame-ancestors` con y sin `www` y dominios de prueba explícitos.
- Fuentes autoalojadas o empaquetadas en la aplicación para que el iframe no dependa de estilos del WordPress.

## 4. Estructura prevista

```text
sabana-mapa/
├── public/
│   ├── manus-routes.json
│   ├── _headers
│   └── iframe-wordpress.html
├── scripts/
│   ├── build-data.ts
│   ├── validate-data.ts
│   └── sources/
├── src/
│   ├── components/
│   ├── data/
│   ├── geo/
│   ├── lib/
│   ├── styles/
│   ├── App.tsx
│   └── main.tsx
├── tests/
│   ├── data.test.ts
│   └── counts.test.ts
├── e2e/
├── plan.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.json
├── vite.config.ts
└── README.md
```

La estructura dejará una ruta y espacio de componentes compartidos para el futuro tablero principal sin mezclarlo con la primera versión del mapa.

## 5. Fases de entrega

### Fase 1 — Datos y geometría

Convertir el Excel a JSON largo, normalizar `Cajica`/`Sopo`/espacios, asignar códigos DANE, validar exactamente 11 municipios y 88 estados documentales, verificar valores 0/1/2 y asegurar las tres descripciones de estados alternativos requeridas. Obtener y simplificar la geometría municipal oficial del DANE, documentando fuente y licencia. Criterio: pruebas de pipeline y conteos esperados pasan; valores fuera del esquema o estados alternativos sin descripción detienen el build con fila y columna en español.

Los conteos completos de disponibilidad esperados a partir del Excel son: Sopó 8, Chía 7, Cota 7, Tenjo 7, Tocancipá 5, Cogua 4, Zipaquirá 3, Cajicá 3 más 2 alternativos, Gachancipá 2 más 1 alternativo, Tabio 2 y Nemocón 0. En modo normal, se calcularán sobre cuatro documentos; los conteos derivados del Excel serán visibles en las pruebas.

### Fase 2 — Mapa base y hero de indicadores

Construir el mapa SVG de Sabana Centro con los 11 municipios identificables y resaltar los municipios del estudio. Añadir el hero con el texto editorial solicitado y un acelerómetro que cuente únicamente planes de acción programados y ejecutados disponibles. Aplicar escala discreta rojo→verde según disponibilidad y texturas para no disponible/alternativo, con franja teal, título amarillo, leyenda y resumen. Entregar vista previa y detenerse para revisión visual.

### Fase 3 — Interacción

Implementar filtros de año, grupo, categoría y tipo documental en una columna lateral compacta junto al mapa; modo normal y botón de contrastación; detalle por municipio; lista alternativa; tabla 11×8; ordenamiento; selección por URL; limpiar filtros; pantalla completa; tooltips y estados accesibles. Ejecutar pruebas de extremo a extremo en escritorio y móvil. Entregar vista previa y detenerse para confirmación.

### Fase 4 — Accesibilidad y responsive

Completar roles, etiquetas, foco visible, `aria-live`, navegación por teclado, Escape, alternativa tabular y hoja inferior móvil. Ajustar puntos de quiebre a 960 y 600 px del iframe, probar a 360, 768 y 1240 px, respetar áreas táctiles de 44 px y `prefers-reduced-motion`. Ejecutar axe/Lighthouse y corregir violaciones serias o críticas. Entregar vista previa y detenerse.

### Fase 5 — Integración iframe

Probar la página de integración con Bootstrap 3 y jQuery 3.7, ajuste de altura por `ResizeObserver`/`postMessage`, origen autorizado, fallback de altura, aislamiento CSS, `frame-ancestors` y comportamiento con carga diferida de WP Rocket. Entregar `iframe-wordpress.html` listo para un bloque HTML personalizado. Entregar vista previa y detenerse.

### Fase 6 — Analítica, despliegue y documentación

Conectar el adaptador de analítica configurable, verificar eventos sin datos personales, preparar build estático para Cloudflare Pages o el proveedor confirmado, completar README en español y generar URL pública. No se publicará una versión final sin confirmación explícita del usuario sobre dominio/proveedor cuando llegue esta fase.

## 6. Calidad y seguridad

- Vitest para validación, normalización y conteos por filtro.
- Playwright en Chromium y WebKit para móvil y escritorio.
- Lighthouse con objetivo de accesibilidad ≥95 y rendimiento ≥90.
- TypeScript estricto, ESLint, formato automático y `npm audit` en integración continua.
- Dependencias fijadas en lockfile y política de scripts de pnpm revisada antes de instalar.
- No usar `innerHTML` con datos; escapar contenido dinámico mediante React.
- Sin base de datos, servidor de aplicación ni Supabase.
- La página será funcional tanto en URL directa como dentro del iframe.

## 7. Elementos pendientes que se confirmarán durante las fases

1. Fuente exacta y licencia de la geometría municipal oficial del DANE, verificada antes de incorporarla.
2. Dominio final de despliegue y dominio de pruebas que deben aparecer en `frame-ancestors`.
3. Identificador/URL del sitio de Umami Cloud, si se desea activar la analítica en producción.
4. Revisión visual del acelerómetro, la franja del mapa y del vocabulario de los filtros antes de completar interacción.

## 8. Fase 2 — Seguimiento material y presupuestal de los Planes de Desarrollo

### Alcance y decisiones aprobadas

La nueva experiencia se incorporará en la parte superior de la aplicación React/Vite existente; el mapa de disponibilidad documental seguirá funcionando, sin cambios en su fuente, datos ni lógica, debajo de la nueva experiencia. La única fuente del seguimiento será la hoja `Consolidado ` del Excel aprobado, normalizando el espacio final del nombre. Solo se exponen las metas de Seguridad y Convivencia Ciudadana, Políticas Sociales, y Desarrollo Económico y Empleo. Se excluyen Movilidad y Seguridad Vial y Servicios Públicos y Vivienda. La fila 3160 se incluye como una meta identificada de Tocancipá. Los importes presupuestales numéricos observados han sido autorizados para su uso. `#DIV/0!` se muestra como cero; `#N/A` y `#VALUE!` nunca se convierten a cero y se atenderán con la fuente corregida por el usuario.

### Diseño

- **Dirección:** atlas cívico editorial que extiende la identidad cartográfica y cromática ya existente; no se crea una marca, paleta ni sistema de tipografías paralelo.
- **Principios:** explicar primero el contexto, separar avance anual de avance acumulado, mostrar cobertura al lado de cada resumen y mantener los datos faltantes inequívocos.
- **Color:** crema/blanco para lectura, teal `#008997` para identidad y selección, amarillo `#FBC809` para acciones y énfasis; el mapa base es neutral y no codifica avance con coropletas. Los gráficos incluyen rótulos/unidades y no dependen únicamente del color.
- **Composición:** título, descripción, nota metodológica y nota de los cinco frentes; cuatro indicadores regionales anuales; mapa neutral y panel dinámico de municipio, más tarjetas seleccionables para los 11 municipios; detalle municipal dentro de la misma app; módulo existente debajo.
- **Interacción y movimiento:** selección sincronizada entre mapa y tarjetas, navegación de detalle mediante URL compartible y vuelta al mapa; transiciones cortas en selección y carga. Se respetan teclado, foco visible, etiquetas accesibles y `prefers-reduced-motion`.
- **Tipografía:** se heredan Lato para encabezados y Roboto para texto, etiquetas y valores; formatos numéricos en español colombiano.

### Método de cálculo

Para cada frente permitido y año, el avance material de una meta es `avance real anual / avance programado anual × 100`; el KPI regional de avance material es el promedio simple de los porcentajes por meta. Solo entran filas con avance real y programado numéricos válidos y programación mayor que cero. No se agregan unidades heterogéneas, no se usa la razón entre sumas de avance material y no se recorta el sobrecumplimiento por encima del 100%. Se mostrarán el número de metas incluidas, su cobertura respecto del total de metas válidas del ámbito de tres frentes y los conteos aparte de no programadas/sin programación válida y sin datos suficientes.

La ejecución presupuestal por año es `suma de presupuesto ejecutado válido / suma de presupuesto programado válido × 100`, con pares programado/ejecutado válidos y presupuesto programado mayor que cero. Se suman montos de la misma unidad monetaria antes de dividir; no se promedian los porcentajes por meta. Se acompaña de cobertura y, cuando sea posible, importes agregados. El avance acumulado por meta procede exclusivamente de `Avance de la meta a la fecha`: si no hay dato válido se muestra “Sin dato”, sin reconstruirlo sumando 2024 y 2025. Su porcentaje frente a la meta de cuatrienio solo se calcula si ambos datos son válidos y la meta del cuatrienio es positiva. “Sin avance” requiere dato válido igual a cero; “completada” requiere avance acumulado válido mayor o igual a la meta del cuatrienio.

### Arquitectura e integración

La aplicación sigue siendo estática, sin backend ni base de datos nuevos. Se mantendrá `scripts/build-data.ts` y `data/disponibilidad.xlsx` exclusivamente para el módulo documental. Se añadirá un pipeline independiente, por ejemplo `scripts/build-followup-data.ts`, que lea el libro recibido mediante ruta configurable y resuelva explícitamente la hoja `Consolidado `; su salida normalizada incluirá únicamente las tres temáticas, conservará valores de meta/unidad/avance/presupuesto e incluirá la fila 3160 identificada como Tocancipá. El Excel maestro no se incorporará al repositorio; la fuente y su salida pública de solo lectura se separan, y el proveedor/ubicación de la salida queda pendiente. El JSON de seguimiento será consumido como bundle estático y validado por pruebas.

Se añadirán tipos y funciones de cálculo propios de seguimiento para no mezclar esta lógica con los tipos de disponibilidad. Componentes propuestos: `src/components/followup/FollowupDashboard.tsx`, indicadores regionales, mapa municipal neutral, selector de tarjetas, ficha de municipio y vista de detalle; lógica en `src/lib/followup-types.ts`, `src/lib/followup-metrics.ts` y estado URL de detalle. Se reutilizarán la geometría simplificada `src/geo/municipios-sabana-centro.json`, los códigos DANE y las clasificaciones de municipio ya existentes. El escudo tendrá un espacio reservado sin sustituirlo por un escudo inventado. No se añadirán dependencias de gráficos: se usarán SVG accesibles y componentes/estilos existentes.

La ruta seguirá siendo `/`; el municipio y la vista de detalle se representarán con parámetros de URL, por lo que se mantiene el manifiesto actual de rutas. Se preservará el `postMessage` de altura con destinos exactos para el dominio WordPress con y sin `www`, los encabezados `frame-ancestors` y el snippet de WordPress. El listener validará una altura entre 420 y 100.000 px; el rango permite crecer en vistas de detalle extensas. La selección desde mapa, tarjeta y URL debe ser coherente en carga directa e iframe.

### Estructura de módulos a añadir

```text
scripts/build-followup-data.ts
src/data/seguimiento.json
src/lib/followup-types.ts
src/lib/followup-metrics.ts
src/lib/followup-url.ts
src/components/followup/
  FollowupDashboard.tsx
  RegionalIndicators.tsx
  NeutralMunicipalityMap.tsx
  MunicipalityCards.tsx
  MunicipalityPlanCard.tsx
  MunicipalityPlanDetail.tsx
src/styles/followup.css
 tests/followup.test.ts
```

Los nombres son una propuesta de organización; se pueden ajustar a las convenciones reales del repo sin alterar las decisiones de datos ni la experiencia aprobada.

- **Animación:** se eliminó el mapa mundial por decisión visual posterior. Las transiciones restantes serán cortas y funcionales; `prefers-reduced-motion` desactivará los efectos no esenciales. La introducción de «Mapa de Disponibilidad de la información» usa fondo crema liso, sin fotografía ni desvanecimiento ligado al scroll.
