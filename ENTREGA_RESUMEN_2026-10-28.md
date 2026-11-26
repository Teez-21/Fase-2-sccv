# Entrega del proyecto — Mapa de disponibilidad de la información

> **Nota de vigencia (26 de noviembre de 2026):** por solicitud del usuario se retiraron del código final el fondo fotográfico de esta sección, su desvanecimiento al desplazarse y los archivos de imagen asociados. La introducción actual conserva un fondo crema liso. Las secciones siguientes describen la entrega histórica del 28 de octubre de 2026.

**Proyecto:** Mapa de disponibilidad de la información — Sabana Centro<br>
**Fecha de entrega:** 28 de octubre de 2026<br>
**Tipo:** Aplicación web estática en React, TypeScript y Vite para publicación independiente o inserción mediante iframe en WordPress.

## Cambio solicitado en esta entrega

Se incorporó la fotografía suministrada por el usuario como fondo visual de la sección introductoria superior. La imagen original de paisaje se conservó en `assets/original/omeloc-field-703287_1920.jpg` y se generó un recorte panorámico optimizado en `public/sabana-paisaje.jpg` con dimensiones de 1920 × 900 px.

El fondo fotográfico cubre exclusivamente la introducción, desde el título hasta el texto que comienza con “La información disponible a la ciudadanía…”. No cubre los indicadores ni las secciones posteriores.

El tratamiento visual tiene dos niveles:

1. Desde la carga inicial se aplica un velo crema transparente para conservar la legibilidad del título y del texto. El velo es prácticamente nulo en la parte superior y más fuerte hacia la parte inferior.
2. Al hacer scroll, un `Intersection` visual basado en la posición de la introducción calcula el progreso de desplazamiento y aumenta una capa crema hasta ocultar completamente la fotografía. La sección queda integrada con el fondo uniforme de la página.

También se respeta `prefers-reduced-motion`: cuando el usuario solicita reducir movimiento, la imagen permanece en su tratamiento estático inicial y no se ejecuta el desvanecido progresivo.

## Archivos principales modificados

- `src/App.tsx`: separa la introducción del resto del hero, controla el progreso del desvanecido al hacer scroll y conserva los datos y animaciones existentes de los gauges.
- `src/styles/global.css`: define el fondo fotográfico, el velo crema inicial, la capa crema progresiva y los ajustes responsive.
- `public/sabana-paisaje.jpg`: recorte panorámico optimizado usado por la página.
- `vite.config.ts`: permite el dominio de preview de Manus de forma restringida para la revisión visual.
- `pnpm-workspace.yaml`: declara explícitamente la ejecución del script de `esbuild` requerido para la instalación y el build.
- `ENTREGA_RESUMEN_2026-10-28.md`: este resumen.

## Funcionalidad que ya contiene el proyecto

- Mapa coroplético interactivo de los 11 municipios de Sabana Centro.
- Estados documentales 0, 1 y 2, con documentos alternativos separados del conteo de disponibilidad.
- Modo normal y modo de contrastación con informes de gestión y ejecución presupuestal.
- Filtros de año, tipo de documento, grupo y categoría municipal.
- Vista de mapa y vista de tabla.
- Tarjetas de detalle ancladas al municipio seleccionado.
- Tres gauges de planes de acción: combinados, programados y ejecutados.
- Animación de los gauges al entrar en pantalla mediante scroll.
- Formato colombiano para cifras y fechas.
- Carga accesible, responsive y compatible con iframe de WordPress mediante `postMessage` seguro.
- Leyenda con “Documentos Alternativos”.

## Validación realizada

Pasaron correctamente:

- Prettier y verificación de formato.
- ESLint.
- TypeScript (`tsc -b`).
- Vitest: 7 pruebas de datos y métricas.
- Build de producción con Vite.
- Verificación HTTP del asset: `public/sabana-paisaje.jpg` devuelve `HTTP 200`.
- Revisión visual de la introducción y del comportamiento del desvanecido después de hacer scroll.

El build produjo correctamente `dist/index.html` y los assets compilados.

## Cómo ejecutar el proyecto

```bash
pnpm install
pnpm dev
```

Para validar antes de entregar:

```bash
pnpm format:check
pnpm lint
pnpm exec tsc -b --pretty false
pnpm test
pnpm build
```

## Contenido del ZIP

El ZIP incluye el código fuente, configuración, datos, scripts, pruebas, documentación, archivos públicos del iframe, la imagen original suministrada y el recorte utilizado por el sitio. Se excluyen `node_modules`, `.git` y `dist` porque son carpetas generadas o dependencias reproducibles.
