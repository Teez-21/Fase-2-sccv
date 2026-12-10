import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import type { FeatureCollection, Geometry, Position } from 'geojson'

const require = createRequire(import.meta.url)
const XLSX = require('xlsx') as typeof import('xlsx')

const root = process.cwd()
const excelPath = path.join(root, 'data', 'disponibilidad.xlsx')
const geoPath = path.join(root, 'data', 'Municipios_Cundinamarca.geojson')
const outputDataPath = path.join(root, 'src', 'data', 'disponibilidad.json')
const outputAlternativesPath = path.join(root, 'src', 'data', 'alternativos.json')
const outputGeoPath = path.join(root, 'src', 'geo', 'municipios-sabana-centro.json')
const checkOnly = process.argv.includes('--check')

const municipalityIds: Record<string, string> = {
  cajica: '25126',
  chia: '25175',
  cogua: '25200',
  cota: '25214',
  gachancipa: '25295',
  nemocon: '25486',
  sopo: '25758',
  tabio: '25785',
  tenjo: '25799',
  tocancipa: '25817',
  zipaquira: '25899',
}

const municipalityDisplayNames: Record<string, string> = {
  '25126': 'Cajicá',
  '25175': 'Chía',
  '25200': 'Cogua',
  '25214': 'Cota',
  '25295': 'Gachancipá',
  '25486': 'Nemocón',
  '25758': 'Sopó',
  '25785': 'Tabio',
  '25799': 'Tenjo',
  '25817': 'Tocancipá',
  '25899': 'Zipaquirá',
}

// Dato entregado por el usuario: 1 confirma que la alcaldía entregó o confirmó
// información sobre los planes de acción, aunque todavía no esté publicada.
const planExecutedDeliveryByMunicipality: Record<string, 0 | 1> = {
  '25175': 0,
  '25126': 1,
  '25899': 0,
  '25200': 0,
  '25817': 1,
  '25295': 1,
  '25486': 1,
  '25758': 1,
  '25214': 1,
  '25785': 0,
  '25799': 1,
}

const documentSpecs = [
  { key: 'plan_ejecutado', tipoDocumento: 'Plan de acción ejecutado', anio: 2024, header: 'plan 2024' },
  { key: 'plan_ejecutado', tipoDocumento: 'Plan de acción ejecutado', anio: 2025, header: 'plan 2025' },
  { key: 'plan_programado', tipoDocumento: 'Plan de acción programado', anio: 2024, header: 'plan de accion programado2024' },
  { key: 'plan_programado', tipoDocumento: 'Plan de acción programado', anio: 2025, header: 'plan de accion programado 2025' },
  { key: 'informe_gestion', tipoDocumento: 'Informe de gestión', anio: 2024, header: 'informe de gestion 2024' },
  { key: 'informe_gestion', tipoDocumento: 'Informe de gestión', anio: 2025, header: 'informe de gestion 2025' },
  { key: 'ejecucion_presupuestal', tipoDocumento: 'Ejecución presupuestal', anio: 2024, header: 'ejecucion presupuestal 2024' },
  { key: 'ejecucion_presupuestal', tipoDocumento: 'Ejecución presupuestal', anio: 2025, header: 'ejecucion presupuestal 2025' },
] as const

const alternativeDescriptions: Record<string, string> = {
  '25126|ejecucion_presupuestal|2024': 'Estados financieros anuales',
  '25126|ejecucion_presupuestal|2025': 'Estados financieros anuales',
  '25295|informe_gestion|2025': 'Otro informe sobre las decisiones y el manejo de los recursos',
}

function normalize(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function normalizeHeader(value: unknown): string {
  return normalize(value)
}

function fail(message: string): never {
  throw new Error(`Validación de datos: ${message}`)
}

function readWorkbook() {
  if (!fs.existsSync(excelPath)) fail(`no existe ${excelPath}`)
  const workbook = XLSX.readFile(excelPath, { cellDates: false })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  if (!sheet) fail('no se encontró la hoja principal del Excel')
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null })
}

function readGeometry() {
  if (!fs.existsSync(geoPath)) fail(`no existe ${geoPath}`)
  const source = JSON.parse(fs.readFileSync(geoPath, 'utf8')) as FeatureCollection
  if (source.type !== 'FeatureCollection') fail('el GeoJSON no es una FeatureCollection')
  return source
}

function squaredSegmentDistance(point: Position, start: Position, end: Position): number {
  let x = Number(start[0])
  let y = Number(start[1])
  let dx = Number(end[0]) - x
  let dy = Number(end[1]) - y
  if (dx !== 0 || dy !== 0) {
    const t = ((Number(point[0]) - x) * dx + (Number(point[1]) - y) * dy) / (dx * dx + dy * dy)
    if (t > 1) {
      x = Number(end[0])
      y = Number(end[1])
    } else if (t > 0) {
      x += dx * t
      y += dy * t
    }
  }
  dx = Number(point[0]) - x
  dy = Number(point[1]) - y
  return dx * dx + dy * dy
}

function simplifyLine(points: Position[], tolerance = 0.0015): Position[] {
  if (points.length <= 3) return points
  const markers = new Uint8Array(points.length)
  const stack: Array<[number, number]> = [[0, points.length - 1]]
  const sqTolerance = tolerance * tolerance
  markers[0] = 1
  markers[points.length - 1] = 1
  while (stack.length) {
    const [first, last] = stack.pop()!
    let maxSqDistance = sqTolerance
    let index = 0
    for (let i = first + 1; i < last; i += 1) {
      const distance = squaredSegmentDistance(points[i], points[first], points[last])
      if (distance > maxSqDistance) {
        index = i
        maxSqDistance = distance
      }
    }
    if (maxSqDistance > sqTolerance) {
      markers[index] = 1
      stack.push([first, index], [index, last])
    }
  }
  return points.filter((_, index) => markers[index] === 1)
}

function simplifyGeometry(geometry: Geometry): Geometry {
  if (geometry.type === 'Polygon') {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((ring) => {
        const simplified = simplifyLine(ring.slice(0, -1))
        return [...simplified, simplified[0]]
      }),
    }
  }
  if (geometry.type === 'MultiPolygon') {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((polygon) =>
        polygon.map((ring) => {
          const simplified = simplifyLine(ring.slice(0, -1))
          return [...simplified, simplified[0]]
        }),
      ),
    }
  }
  return geometry
}

function geometryBounds(geometry: Geometry): [number, number, number, number] {
  const points: Position[] = []
  const collect = (value: unknown) => {
    if (!Array.isArray(value)) return
    if (value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
      points.push(value as Position)
      return
    }
    value.forEach(collect)
  }
  if ('coordinates' in geometry) collect(geometry.coordinates)
  if ('geometries' in geometry) geometry.geometries.forEach((child) => collect(child))
  const xs = points.map((point) => Number(point[0]))
  const ys = points.map((point) => Number(point[1]))
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

function resolveColumns(rows: Record<string, unknown>[]) {
  const first = rows[0]
  if (!first) fail('el Excel no tiene filas de datos')
  const headers = Object.keys(first)
  const normalized = new Map(headers.map((header) => [normalizeHeader(header), header]))
  const municipio = normalized.get('municipio')
  const grupo = normalized.get('grupo')
  const categoria = normalized.get('categoria del municipio')
  if (!municipio || !grupo || !categoria) fail('faltan las columnas Municipio, Grupo o Categoría del Municipio')
  const columns = documentSpecs.map((spec) => {
    const original = normalized.get(spec.header)
    if (!original) fail(`no se encontró la columna “${spec.header}”`)
    return { ...spec, original }
  })
  return { municipio, grupo, categoria, columns }
}

function validateRecords(records: Array<{ municipalityId: string; estado: number }>, municipalityCount: number) {
  if (municipalityCount !== 11) fail(`se esperaban exactamente 11 municipios y se encontraron ${municipalityCount}`)
  if (records.length !== 88) fail(`se esperaban exactamente 88 celdas documentales y se encontraron ${records.length}`)
  for (const record of records) {
    if (![0, 1, 2].includes(record.estado)) fail(`estado inválido ${record.estado}`)
  }
}

function validatePlanExecutedDelivery(municipalityIdsInData: Set<string>) {
  const configuredIds = Object.keys(planExecutedDeliveryByMunicipality)
  if (configuredIds.length !== 11) fail(`se esperaban 11 valores de entrega de planes ejecutados y se encontraron ${configuredIds.length}`)
  for (const id of Object.values(municipalityIds)) {
    if (!municipalityIdsInData.has(id)) continue
    if (!(id in planExecutedDeliveryByMunicipality)) fail(`falta el valor de entrega de planes ejecutados para ${id}`)
  }
}

function build() {
  const rows = readWorkbook()
  const columns = resolveColumns(rows)
  const seen = new Set<string>()
  const municipalityRows: Array<{
    id: string
    nombre: string
    grupo: number
    categoria: number
    entregoPlanEjecutado: boolean
    records: Array<{
      tipoDocumento: string
      tipoDocumentoKey: string
      anio: number
      estado: 0 | 1 | 2
      descripcionAlternativa?: string
    }>
  }> = []

  for (const [rowIndex, row] of rows.entries()) {
    const excelRow = rowIndex + 2
    const rawName = String(row[columns.municipio] ?? '')
    const id = municipalityIds[normalize(rawName)]
    if (!id) fail(`fila ${excelRow}, columna Municipio: municipio no reconocido “${rawName}”`)
    if (seen.has(id)) fail(`fila ${excelRow}, columna Municipio: municipio duplicado “${rawName}”`)
    seen.add(id)

    const grupo = Number(row[columns.grupo])
    const categoria = Number(row[columns.categoria])
    if (!Number.isInteger(grupo) || ![1, 2].includes(grupo)) fail(`fila ${excelRow}, columna Grupo: valor inválido “${row[columns.grupo]}”`)
    if (!Number.isInteger(categoria) || categoria < 1 || categoria > 6)
      fail(`fila ${excelRow}, columna Categoría del Municipio: valor inválido “${row[columns.categoria]}”`)

    const records = columns.columns.map((column) => {
      const estado = Number(row[column.original])
      if (!Number.isInteger(estado) || ![0, 1, 2].includes(estado)) {
        fail(`fila ${excelRow}, columna ${column.original}: se esperaba 0, 1 o 2 y se encontró “${row[column.original]}”`)
      }
      const description = alternativeDescriptions[`${id}|${column.key}|${column.anio}`]
      if (estado === 2 && !description)
        fail(`fila ${excelRow}, columna ${column.original}: el documento alternativo no tiene descripción configurada`)
      return {
        tipoDocumento: column.tipoDocumento,
        tipoDocumentoKey: column.key,
        anio: column.anio,
        estado: estado as 0 | 1 | 2,
        ...(description ? { descripcionAlternativa: description } : {}),
      }
    })

    municipalityRows.push({
      id,
      nombre: municipalityDisplayNames[id],
      grupo,
      categoria,
      entregoPlanEjecutado: planExecutedDeliveryByMunicipality[id] === 1,
      records,
    })
  }

  if (seen.size !== 11) fail(`se esperaban 11 municipios y se encontraron ${seen.size}`)
  validatePlanExecutedDelivery(seen)
  const records = municipalityRows.flatMap((municipality) =>
    municipality.records.map((record) => ({ municipalityId: municipality.id, estado: record.estado })),
  )
  validateRecords(records, municipalityRows.length)
  for (const id of Object.values(municipalityIds)) {
    if (!seen.has(id)) fail(`falta el municipio con código DANE ${id}`)
  }

  const geoSource = readGeometry()
  const selected = geoSource.features.filter((feature) => {
    const properties = (feature.properties ?? {}) as Record<string, unknown>
    return Object.prototype.hasOwnProperty.call(municipalityDisplayNames, String(properties.codigo ?? ''))
  })
  if (selected.length !== 11) fail(`el GeoJSON debía contener los 11 municipios del estudio y solo contiene ${selected.length}`)
  const selectedIds = new Set(selected.map((feature) => String((feature.properties as Record<string, unknown>).codigo)))
  if (selectedIds.size !== 11) fail('el GeoJSON contiene códigos DANE duplicados entre los municipios seleccionados')

  const contextFeatures = geoSource.features.filter((feature) => {
    const [minX, minY, maxX, maxY] = geometryBounds(feature.geometry)
    return maxX >= -74.35 && minX <= -73.65 && maxY >= 4.62 && minY <= 5.22
  })

  const outputGeo: FeatureCollection = {
    type: 'FeatureCollection',
    features: contextFeatures.map((feature) => {
      const properties = (feature.properties ?? {}) as Record<string, unknown>
      const codigo = String(properties.codigo ?? '')
      return {
        ...feature,
        geometry: simplifyGeometry(feature.geometry),
        properties: {
          codigo,
          nombre: municipalityDisplayNames[codigo] ?? String(properties.nombre ?? 'Municipio'),
        },
      }
    }),
  }

  if (!checkOnly) {
    fs.mkdirSync(path.dirname(outputDataPath), { recursive: true })
    fs.mkdirSync(path.dirname(outputGeoPath), { recursive: true })
    fs.writeFileSync(
      outputDataPath,
      `${JSON.stringify({ version: 1, fechaCorte: '21 de octubre de 2026', municipios: municipalityRows }, null, 2)}\n`,
    )
    fs.writeFileSync(
      outputAlternativesPath,
      `${JSON.stringify(
        Object.entries(alternativeDescriptions).map(([key, descripcion]) => {
          const [municipalityId, tipoDocumentoKey, anio] = key.split('|')
          return { municipalityId, tipoDocumentoKey, anio: Number(anio), descripcion }
        }),
        null,
        2,
      )}\n`,
    )
    fs.writeFileSync(outputGeoPath, `${JSON.stringify(outputGeo)}\n`)
  }
  console.log(
    `Datos generados: ${municipalityRows.length} municipios, ${records.length} celdas, ${selected.length} municipios de estudio y ${contextFeatures.length} geometrías de contexto`,
  )
}

build()
