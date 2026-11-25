# TODO — Mapa de disponibilidad de la información

## Datos y geometría

- [x] El pipeline lee `data/disponibilidad.xlsx`, ignora `Observaciones`, normaliza encabezados y nombres, usa códigos DANE como llaves y genera datos documentales en formato largo.
- [x] El pipeline valida exactamente 11 municipios sin duplicados, 88 celdas documentales, estados únicamente `0`, `1` o `2`, y reporta errores en español con fila y columna.
- [x] Cada valor `2` tiene descripción separada para el panel de detalle; Cajicá y Gachancipá quedan cubiertos.
- [x] La geometría filtrada y simplificada contiene los 11 municipios, pesa 25.405 bytes y documenta fuente, atribución y licencia en `docs/geometria-fuentes.md`.
- [x] Vitest cubre municipios duplicados, estados inválidos, alternativos sin descripción, normalización y conteos esperados.

## Mapa y narrativa visual

- [x] El encabezado presenta el título solicitado y el texto sobre disponibilidad pública para la revisión de avance e inversión de los planes de desarrollo municipal 2024–2027 durante 2024 y 2025.
- [x] Se incluye la aclaración en texto pequeño sobre la solicitud directa de información adicional a las alcaldías.
- [x] Se retiró la transición mundial solicitada inicialmente y se sustituyó por una franja teal con título amarillo para el mapa municipal.
- [x] El hero incluye un acelerómetro que muestra únicamente los planes de acción programados y ejecutados disponibles en la región, con la leyenda solicitada.
- [x] El mapa SVG identifica y resalta los 11 municipios del estudio.
- [x] La escala coroplética va de rojo intenso a verde teal, con leyenda, trama para estados sin disponibilidad/alternativos, iconos y texto redundante.
- [x] La identidad visual usa blanco, teal `#008997`, amarillo `#FBC809`, Lato, Roboto y tarjetas con radio de 20 px.

## Filtros, vistas y detalle

- [x] El estado normal usa solamente Plan 2024, Plan 2025, Plan de acción programado 2024 y Plan de acción programado 2025.
- [x] El botón “Agregar información para la contrastación de información de gestión y presupuestal” incorpora informes de gestión y ejecución presupuestal y recalcula mapa, resumen y tabla.
- [x] El filtro de año ofrece Ambos, 2024 y 2025; también están los filtros de tipo documental, grupo 1/2 y categoría 1–6.
- [x] Los filtros de grupo y categoría explican capacidades financieras similares y clasificación de la Contaduría General de la Nación según recursos asignados.
- [x] El mapa, la lista de municipios y la tabla se mantienen sincronizados.
- [x] El detalle funciona con clic/toque, Enter y foco; muestra la matriz de 4 tipos por 2 años con Disponible, Documento alternativo y No disponible escritos.
- [x] La tabla ofrece alternativa accesible al mapa y conteos derivados del filtro.
- [x] Filtros y municipio seleccionado viven en la URL; existen limpiar filtros y abrir en pantalla completa.

## Accesibilidad, responsive e integración

- [x] Se implementan `lang="es-CO"`, `Intl.NumberFormat('es-CO')`, foco visible, teclado, Escape, `aria-live`, etiquetas de municipio y soporte para lectores de pantalla.
- [x] La app responde al ancho del contenedor mediante `ResizeObserver`, fue revisada a 375, 1280 y en build estático, y mantiene controles táctiles de al menos 44 px.
- [x] La app envía altura por `postMessage` únicamente a `https://www.sabanacentrocomovamos.org`.
- [x] Se entrega `public/iframe-wordpress.html` con listener seguro por origen, compatible con iframe en WordPress y carga diferida.
- [x] `public/_headers` configura `Content-Security-Policy: frame-ancestors` para el dominio con y sin `www`.

## Calidad, analítica y entrega

- [x] Vitest, TypeScript estricto, ESLint, Prettier, `pnpm audit --prod` y `data:check` están configurados y pasan.
- [ ] Añadir suite Playwright Chromium/WebKit y automatizar Lighthouse en CI cuando se confirme el proveedor de CI.
- [x] `track(evento, propiedades)` está aislado por proveedor, preparado para Umami Cloud y no envía datos personales.
- [x] README en español explica actualización del Excel, reconstrucción, pruebas, iframe y analítica.
- [x] El build estático queda configurado como `pnpm install --frozen-lockfile=true && pnpm build`, publicando `dist`.
- [ ] Publicar requiere confirmar proveedor/dominio final y reemplazar `TU-DOMINIO-ELEGIDO.example` en el fragmento WordPress.
- [x] Se entregó preview de escritorio y móvil para revisión de la fase implementada.

## Fase 2 — Seguimiento de los Planes de Desarrollo (implementación local iniciada)

**Avance verificado al 20 de noviembre de 2026:** el pipeline independiente generó 2.674 metas y el dashboard, los cálculos regionales, el mapa neutral, las tarjetas y el detalle están implementados localmente. La URL directa de detalle y el retorno al mapa conservaron el municipio seleccionado. El módulo documental siguió cargando debajo. En una prueba temporal en la portada WordPress pública de `www.sabanacentrocomovamos.org` —solo DOM del navegador, sin editar ni guardar WordPress— el iframe cargó, recibió `postMessage` y ajustó la altura de 780 a 10.561 px en escritorio; a 390 px de ancho el diseño móvil apiló el mapa y la tarjeta y reajustó la altura. Se retiró el iframe temporal al terminar.

**Pendientes de cierre:** recibir la fuente corregida por el usuario para `#N/A` y `#VALUE!`, confirmar la entrega de `frame-ancestors` cuando se elija/publice el hosting y resolver la auditoría completa de dependencias de desarrollo. La auditoría de producción no reportó vulnerabilidades; los hallazgos completos y sus boletines están en `docs/security-audit-2026-11-20.md`. No se hicieron commits, pushes ni publicaciones.

### Fuente, modelo y calidad del seguimiento

- [x] Crear una ingesta independiente del pipeline de disponibilidad que lea solo la hoja `Consolidado ` del Excel de seguimiento, normalice el espacio final del nombre, valide columnas/unidades y no modifique `data/disponibilidad.xlsx` ni los datos ya publicados del módulo secundario.
- [x] Limitar la salida de la app a Seguridad y Convivencia Ciudadana, Políticas Sociales y Desarrollo Económico y Empleo; excluir Movilidad y Seguridad Vial, Servicios Públicos y Vivienda y la fila 3160 sin municipio/categoría. No inferir el municipio de filas sin identificación.
- [ ] Usar los valores presupuestales numéricos confirmados por el usuario. Mostrar `#DIV/0!` como `0`; no convertir `#N/A` ni `#VALUE!` a cero. Recibir y usar la versión corregida de esos errores antes de cerrar la integración con la fuente real.
- [x] Mantener `Avance de la meta a la fecha` separado de los campos anuales; si falta el dato acumulado, mostrar “Sin dato” y no sumarlo a partir de los valores de 2024 y 2025.

### Cuatro indicadores regionales y cobertura

- [x] Mostrar avance material 2024 y 2025. Para cada meta/año calcular `(avance real anual ÷ avance programado anual) × 100`, incluyendo solo pares de valores numéricos válidos y programación mayor que cero; el indicador regional será la media aritmética simple de los porcentajes por meta, sin agregar unidades heterogéneas y sin limitar porcentajes mayores al 100%.
- [x] Mostrar para cada avance material el porcentaje regional y el conteo `n` de metas incluidas, con cobertura frente al total de metas del ámbito de los tres frentes; informar aparte metas no programadas/sin programación positiva y metas sin datos válidos. No confundir ausencia de dato o falta de programación con cero.
- [x] Mostrar ejecución presupuestal 2024 y 2025 calculando `(suma del presupuesto ejecutado válido ÷ suma del presupuesto programado válido) × 100`, con pares válidos y programación mayor que cero. No promediar porcentajes presupuestales de las metas; indicar cobertura y, cuando sea posible, los montos agregados usados.
- [x] Probar los cálculos con montos/unidades distintos, avances superiores a programación, datos faltantes, programación cero y el caso `#DIV/0!`, de modo que ninguno se interprete indebidamente como un denominador regional válido.

### Encabezado regional y contexto temático

- [x] Colocar al comienzo el título exacto “Seguimiento de los primeros dos años de los Planes de Desarrollo Municipales (2024-2027) - Región Sabana Centro”, seguido de una descripción breve del aplicativo sobre avances materiales y presupuestales 2024 y 2025 de los planes 2024–2027.
- [x] Incluir la aclaración en texto pequeño y tono derivado del fondo sobre los municipios que no programaron avances en 2024 porque los planes se aprueban durante el primer semestre del mandato.
- [x] Explicar que las metas se clasificaron en cinco frentes temáticos —Seguridad y Convivencia Ciudadana, Políticas Sociales, Desarrollo Económico y Empleo, Movilidad y Seguridad Vial, y Servicios Públicos y Vivienda—, y que solo se muestran los tres primeros, priorizados por ciudadanía según la Encuesta de Percepción Ciudadana de Sabana Centro Cómo Vamos.

### Exploración por municipio y detalle

- [x] Mantener un mapa neutral, sin escala coroplética de avance, y ofrecer además tarjetas seleccionables con los nombres de los 11 municipios. Sincronizar selección por mapa, tarjetas, detalle y URL.
- [x] Al seleccionar un municipio, mostrar una tarjeta dinámica junto al mapa en escritorio y debajo en móvil, con nombre, espacio reservado para escudo, categoría y grupo idénticos a los del mapa de disponibilidad, más el botón exacto “Ver avance del plan de desarrollo”.
- [x] Abrir el detalle del plan dentro de la misma aplicación y origen, mediante URL compartible que identifique al municipio, con acción para volver al mapa. El detalle incluye gráficos de programado vs. real y tabla de metas por categoría; mantiene cada valor en su unidad original y muestra el porcentaje pertinente cuando se pueda calcular.
- [x] En el detalle, “Sin avance” requiere dato acumulado válido igual a cero y “completada” requiere que el avance acumulado válido alcance o supere la meta del cuatrienio. Faltantes y metas no programadas no reciben esas etiquetas.

### Integración con la experiencia existente e iframe

- [x] Mostrar el dashboard de seguimiento como contenido principal superior y conservar debajo el módulo de disponibilidad documental existente, sin alterar su fuente, filtros, datos ni comportamiento.
- [x] Mantener estética, paleta y tipografías del sitio existente, fluidez y microanimaciones breves; respetar `prefers-reduced-motion`, navegación por teclado, foco visible, nombres accesibles y áreas táctiles adecuadas.
- [ ] Validar carga directa y dentro de iframe en WordPress, pantallas de escritorio y móvil, URL compartible, altura dinámica segura, `postMessage` y orígenes `frame-ancestors`. La compatibilidad del iframe es condición de aceptación: si falla, no se considera lista ni se publica la fase.
- [ ] Ejecutar las pruebas existentes y nuevas, `pnpm data:check`, `pnpm test`, `pnpm lint`, `pnpm format:check`, `pnpm build` y `pnpm audit`; revisar la vista previa. No realizar commits ni publicar cambios a GitHub sin autorización posterior del usuario.

## Registro de validación local — 20 de noviembre de 2026

- Pasaron 16 pruebas, ESLint, Prettier, `pnpm data:check` y `pnpm build` (que ejecuta `tsc -b`). El proyecto no define un script `typecheck` independiente.
- `pnpm audit --prod` no reportó vulnerabilidades conocidas. `pnpm audit` completo sigue abierto por cuatro avisos de dependencias de desarrollo; consultar [docs/security-audit-2026-11-20.md](docs/security-audit-2026-11-20.md).
- Se comprobó el iframe de Preview desde una página WordPress pública en navegador, en escritorio y ancho móvil, incluyendo `postMessage` y detalle compartible. Fue una prueba temporal de navegador, no un cambio guardado en WordPress. Falta comprobar las cabeceras en el proveedor de hosting definitivo.
- Permanecen pendientes la nueva versión del Excel corregida por el usuario (`#N/A` y `#VALUE!`) y autorización expresa antes de cualquier commit, push o publicación.
