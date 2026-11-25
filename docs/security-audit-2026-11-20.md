# Auditoría de dependencias — 20 de noviembre de 2026

## Resultado

- `pnpm audit --prod`: sin vulnerabilidades conocidas en las dependencias de producción.
- `pnpm audit`: salida no limpia por cuatro avisos que afectan dependencias de desarrollo. No se actualizaron paquetes en esta fase.

## Hallazgos reportados

1. **Vitest** — crítico en versiones `<3.2.6`; el aviso describe lectura/ejecución de archivos cuando el servidor de Vitest UI está escuchando. La versión directa del proyecto es `vitest@3.0.8` y los scripts ejecutan `vitest run` (no `vitest --ui`). [GHSA-5xrq-8626-4rwp](https://github.com/advisories/GHSA-5xrq-8626-4rwp).
2. **Tinypool** — dos avisos críticos de prototype pollution/RCE en versiones `<=2.1.0` y `<2.1.2`, respectivamente, transitivas de Vitest. El informe indica versiones corregidas `>=2.1.1` y `>=2.1.2`. [GHSA-5gmw-xhrv-c9v3](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3) y [GHSA-85c8-ppgw-ccpr](https://github.com/advisories/GHSA-85c8-ppgw-ccpr).
3. **xlsx (SheetJS)** — alto en versiones `<0.19.3`; el registro de auditoría no ofrece una versión corregida para este paquete. Es dependencia de desarrollo usada por los scripts locales para leer el Excel fuente, no está en el conjunto de dependencias de producción. [GHSA-4r6h-8v6p-xvw6](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6).

## Decisión y seguimiento

El build, TypeScript, pruebas, lint, formato y análisis de los datos pasan; la auditoría de producción también. La auditoría completa de desarrollo queda abierta hasta decidir si se actualiza Vitest/Tinypool y si se reemplaza o aísla el lector `xlsx`. No se cambiaron versiones, no se creó commit y no se publicó nada. Repetir `pnpm audit` después de la decisión de dependencias.
