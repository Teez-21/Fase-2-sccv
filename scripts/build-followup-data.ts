import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import type { DataCell, CellError, CellState, FollowupBundle, FollowupRecord, StudyFront } from '../src/lib/followup-types'

const require = createRequire(import.meta.url)
const XLSX = require('xlsx') as typeof import('xlsx')
const root = process.cwd()
const outputPath = path.join(root, 'src', 'data', 'seguimiento.json')
const municipalityPath = path.join(root, 'src', 'data', 'disponibilidad.json')
const inputPath =
  process.argv.slice(2).find((argument) => !argument.startsWith('--')) ??
  process.env.SEGUIMIENTO_XLSX ??
  path.join(root, 'data', 'PlanesdeDesarrolloSabanaCentro-Fase2.xlsx')
const approvedSheet = 'Consolidado'
const excludedExcelRow = 3160

const frontsByNormalizedName: Record<string, StudyFront> = {
  'seguridad y convivencia ciudadana': 'Seguridad y Convivencia Ciudadana',
  'politicas sociales': 'Políticas Sociales',
  'desarrollo economico y empleo': 'Desarrollo Económico y Empleo',
}

const allFrontsByNormalizedName: Record<string, string> = {
  ...frontsByNormalizedName,
  'movilidad y seguridad vial': 'Movilidad y Seguridad Vial',
  'servicios publicos y vivienda': 'Servicios Públicos y Vivienda',
}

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

const allowedMunicipalityNames = new Set(['nemocon', 'tocancipa', 'gachancipa', 'cajica', 'tenjo', 'sopo', 'cota'])

function normalize(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function fail(message: string): never {
  throw new Error(`Ingesta de seguimiento: ${message}`)
}

type SourceCell = { value: unknown; formatted: string; error?: CellError; state: CellState }

function errorFromCell(cell: import('xlsx').CellObject | undefined): CellError | undefined {
  if (cell?.t !== 'e') return undefined
  const formatted = String(cell.w ?? '').toUpperCase()
  if (formatted === '#N/A' || cell.v === 42) return '#N/A'
  if (formatted === '#DIV/0!' || cell.v === 7) return '#DIV/0!'
  if (formatted === '#VALUE!' || cell.v === 15) return '#VALUE!'
  return '#VALUE!'
}

function sourceCell(sheet: import('xlsx').WorkSheet, row: number, column: number): SourceCell {
  const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })] as import('xlsx').CellObject | undefined
  if (!cell) return { value: null, formatted: '', state: 'blank' }
  const error = errorFromCell(cell)
  if (error) return { value: error === '#DIV/0!' ? 0 : null, formatted: String(cell.w ?? error), error, state: 'error' }
  if (cell.v === null || cell.v === undefined) return { value: null, formatted: '', state: 'blank' }
  if (typeof cell.v === 'number' && Number.isFinite(cell.v)) return { value: cell.v, formatted: String(cell.w ?? cell.v), state: 'value' }
  const raw = String(cell.w ?? cell.v).trim()
  if (!raw) return { value: null, formatted: '', state: 'blank' }
  if (/^np$/i.test(raw)) return { value: null, formatted: raw, state: 'not-programmed' }
  const numeric = raw.replace(/\s/g, '').replace(',', '.')
  if (/^-?\d+(\.\d+)?$/.test(numeric) && Number.isFinite(Number(numeric))) {
    return { value: Number(numeric), formatted: raw, state: 'value' }
  }
  return { value: null, formatted: raw, state: 'text' }
}

function asDataCell(source: SourceCell, keepText = false): DataCell {
  return {
    value: typeof source.value === 'number' ? source.value : null,
    state: source.state,
    ...(keepText && source.formatted ? { raw: source.formatted } : {}),
    ...(source.error ? { error: source.error } : {}),
  }
}

function asExecutionCell(source: SourceCell, programmed: SourceCell): DataCell {
  if (source.state === 'blank' && typeof programmed.value === 'number' && programmed.value > 0) {
    return { value: 0, state: 'value', assumedZero: true }
  }
  return asDataCell(source)
}

function asPercentageCell(source: SourceCell): DataCell {
  if (source.error === '#DIV/0!') return { value: 0, state: 'value', raw: source.formatted, error: source.error, assumedZero: true }
  if (typeof source.value === 'number' && Number.isFinite(source.value)) {
    return { value: source.value * 100, state: source.state, ...(source.formatted ? { raw: source.formatted } : {}) }
  }
  return asDataCell(source, true)
}

function normalizedSheetName(sheetNames: string[]): string {
  const name = sheetNames.find((sheetName) => sheetName.trim() === approvedSheet)
  if (!name) fail('no existe la hoja Consolidado')
  return name
}

function cellErrorCounts(sheet: import('xlsx').WorkSheet, row: number, columnCount: number) {
  const counts = { na: 0, div0: 0, value: 0 }
  for (let column = 0; column < columnCount; column += 1) {
    const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })] as import('xlsx').CellObject | undefined
    const error = errorFromCell(cell)
    if (error === '#N/A') counts.na += 1
    else if (error === '#DIV/0!') counts.div0 += 1
    else if (error === '#VALUE!') counts.value += 1
  }
  return counts
}

function isoDate(sheet: import('xlsx').WorkSheet, row: number, column: number | undefined): string | null {
  if (column === undefined) return null
  const source = sourceCell(sheet, row, column)
  if (typeof source.value !== 'number') return null
  const date = XLSX.SSF.parse_date_code(source.value)
  if (!date) return null
  return `${String(date.y).padStart(4, '0')}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`
}

function displaySource(source: SourceCell): DataCell {
  return asDataCell(source, true)
}

function build() {
  if (!inputPath) fail('indica la ruta del Excel como argumento o define SEGUiMIENTO_XLSX')
  if (!fs.existsSync(inputPath)) fail(`no se encontró el archivo ${inputPath}`)
  const workbook = XLSX.readFile(inputPath, { cellDates: false, cellFormula: true })
  const sheetName = normalizedSheetName(workbook.SheetNames)
  const sheet = workbook.Sheets[sheetName]
  const range = XLSX.utils.decode_range(sheet['!ref'] ?? 'A1')
  if (range.e.c < 31) fail('la hoja Consolidado no contiene todas las columnas esperadas')

  const headers = new Map<string, number>()
  for (let column = range.s.c; column <= range.e.c; column += 1) {
    const header =
      sourceCell(sheet, range.s.r, column).formatted || String(sheet[XLSX.utils.encode_cell({ r: range.s.r, c: column })]?.v ?? '')
    const key = normalize(header)
    if (key) headers.set(key, column)
  }
  const requiredHeaders = [
    'municipio',
    'no. meta',
    'frente tematico',
    'subclasificacion politicas sociales',
    'meta de producto',
    'indicador',
    'unidad de medida revisada',
    'linea base',
    'meta de cuatrenio',
    'avance de la meta a la fecha',
    'avance esperado 2024',
    'avance 2024',
    'avance esperado 2025',
    'avance 2025',
    'porcentaje de avance',
    'porcentaje de avance 2025',
    'porcentaje de avance promedio',
    'linea estrategica',
    'responsable agrupado',
    'presupuesto programado 2024',
    'presupuesto ejecutado 2024',
    'porcentaje de avance presupuestal 2024',
    'presupuesto programado 2025',
    'presupuesto ejecutado 2025',
    'porcentaje de avance presupuestal 2025',
    'categoria del municipio',
    'grupo',
    'fecha actual',
  ]
  for (const header of requiredHeaders) if (!headers.has(header)) fail(`falta la columna “${header}”`)
  const column = (name: string) => headers.get(normalize(name))!

  const municipalityData = JSON.parse(fs.readFileSync(municipalityPath, 'utf8')) as {
    municipios: Array<{ id: string; nombre: string; grupo: number; categoria: number }>
  }
  const municipalityById = new Map(municipalityData.municipios.map((municipality) => [municipality.id, municipality]))
  const records: FollowupRecord[] = []
  const errors = { na: 0, div0: 0, value: 0 }
  const sourceClassificationDifferences = { category: 0, group: 0 }
  let sourceRows = 0
  let excludedRow3160 = 0
  let excludedOtherMunicipality = 0
  let excludedUnknownMunicipality = 0
  let cutoffDate: string | null = null
  const allFrontCounts: Record<string, Record<string, number>> = {}

  for (let row = range.s.r + 1; row <= range.e.r; row += 1) {
    const excelRow = row + 1
    const municipalityNameForCount = sourceCell(sheet, row, column('Municipio')).formatted
    const municipalityIdForCount = municipalityIds[normalize(municipalityNameForCount)]
    const allFront = allFrontsByNormalizedName[normalize(sourceCell(sheet, row, column('Frente Temático')).formatted)]
    if (
      municipalityIdForCount &&
      allowedMunicipalityNames.has(normalize(municipalityNameForCount)) &&
      allFront &&
      excelRow !== excludedExcelRow
    ) {
      allFrontCounts[municipalityIdForCount] ??= {}
      allFrontCounts[municipalityIdForCount][allFront] = (allFrontCounts[municipalityIdForCount][allFront] ?? 0) + 1
    }
    const frontText = sourceCell(sheet, row, column('Frente Temático')).formatted
    const front = frontsByNormalizedName[normalize(frontText)]
    if (!front) continue
    sourceRows += 1
    if (excelRow === excludedExcelRow) {
      excludedRow3160 += 1
      continue
    }

    const rowErrors = cellErrorCounts(sheet, row, range.e.c + 1)
    errors.na += rowErrors.na
    errors.div0 += rowErrors.div0
    errors.value += rowErrors.value

    const municipalityName = sourceCell(sheet, row, column('Municipio')).formatted
    if (!allowedMunicipalityNames.has(normalize(municipalityName))) {
      excludedOtherMunicipality += 1
      continue
    }
    const municipalityId = municipalityIds[normalize(municipalityName)]
    if (!municipalityId) {
      excludedUnknownMunicipality += 1
      fail(`fila ${excelRow}: municipio no identificado “${municipalityName}”; solo se permite la exclusión confirmada de la fila 3160`)
    }
    const municipality = municipalityById.get(municipalityId)
    if (!municipality) fail(`fila ${excelRow}: código DANE ${municipalityId} no existe en los datos del mapa actual`)

    const category = sourceCell(sheet, row, column('Categoría del municipio'))
    const group = sourceCell(sheet, row, column('Grupo'))
    // El mapa existente es la fuente canónica de la categoría y el grupo que se muestran en las tarjetas.
    // Se cuentan las diferencias del Excel para auditoría, pero nunca se reemplaza con ellas el dato del mapa.
    if (Number(category.value) !== municipality.categoria) sourceClassificationDifferences.category += 1
    if (Number(group.value) !== municipality.grupo) sourceClassificationDifferences.group += 1

    const baseline = sourceCell(sheet, row, column('Linea Base'))
    const target = sourceCell(sheet, row, column('Meta de cuatrenio'))
    const cumulative = sourceCell(sheet, row, column('Avance de la meta a la fecha'))
    const materialProgrammed2024 = sourceCell(sheet, row, column('Avance esperado 2024'))
    const materialActual2024 = sourceCell(sheet, row, column('Avance 2024'))
    const materialProgrammed2025 = sourceCell(sheet, row, column('Avance esperado 2025'))
    const materialActual2025 = sourceCell(sheet, row, column('Avance 2025'))
    const materialRate2024 = sourceCell(sheet, row, column('Porcentaje de avance'))
    const materialRate2025 = sourceCell(sheet, row, column('Porcentaje de avance 2025'))
    const materialAverageRate = sourceCell(sheet, row, column('Porcentaje de avance promedio'))
    const strategicLine = sourceCell(sheet, row, column('Linea Estratégica')).formatted.trim()
    const responsibleSector = sourceCell(sheet, row, column('Responsable Agrupado')).formatted.trim()
    const budgetProgrammed2024 = sourceCell(sheet, row, column('Presupuesto programado 2024'))
    const budgetExecuted2024 = sourceCell(sheet, row, column('Presupuesto ejecutado 2024'))
    const budgetRate2024 = sourceCell(sheet, row, column('Porcentaje de avance presupuestal 2024'))
    const budgetProgrammed2025 = sourceCell(sheet, row, column('Presupuesto programado 2025'))
    const budgetExecuted2025 = sourceCell(sheet, row, column('Presupuesto ejecutado 2025'))
    const budgetRate2025 = sourceCell(sheet, row, column('Porcentaje de avance presupuestal 2025'))

    const product = sourceCell(sheet, row, column('Meta de Producto')).formatted.trim()
    const indicator = sourceCell(sheet, row, column('Indicador')).formatted.trim()
    const unit = sourceCell(sheet, row, column('Unidad de Medida Revisada')).formatted.trim()
    const baseYear = sourceCell(sheet, row, column('No. Meta')).formatted.trim()
    const socialSubclassification = sourceCell(sheet, row, column('Subclasificación Políticas sociales')).formatted.trim()
    const id = `${municipalityId}-${excelRow}`

    const record: FollowupRecord = {
      id,
      excelRow,
      municipalityId,
      municipalityName: municipality.nombre,
      metaNumber: baseYear && !/^n\/?a$/i.test(baseYear) ? baseYear : null,
      front,
      socialSubclassification: socialSubclassification || null,
      strategicLine: strategicLine || null,
      responsibleSector: responsibleSector || null,
      product,
      indicator: indicator || null,
      unit: unit || null,
      baseline: displaySource(baseline),
      fourYearTarget: displaySource(target),
      cumulativeProgress: displaySource(cumulative),
      materialAverageRateSource: asPercentageCell(materialAverageRate),
      years: {
        '2024': {
          materialProgrammed: asDataCell(materialProgrammed2024),
          materialActual: asExecutionCell(materialActual2024, materialProgrammed2024),
          materialRateSource: asPercentageCell(materialRate2024),
          budgetProgrammed: asDataCell(budgetProgrammed2024),
          budgetExecuted: asExecutionCell(budgetExecuted2024, budgetProgrammed2024),
          budgetRateSource: asDataCell(budgetRate2024),
        },
        '2025': {
          materialProgrammed: asDataCell(materialProgrammed2025),
          materialActual: asExecutionCell(materialActual2025, materialProgrammed2025),
          materialRateSource: asPercentageCell(materialRate2025),
          budgetProgrammed: asDataCell(budgetProgrammed2025),
          budgetExecuted: asExecutionCell(budgetExecuted2025, budgetProgrammed2025),
          budgetRateSource: asDataCell(budgetRate2025),
        },
      },
    }
    records.push(record)
    cutoffDate ??= isoDate(sheet, row, headers.get('fecha actual'))
  }

  if (sourceRows === 0) fail('no se encontraron metas en los tres frentes aprobados')
  if (excludedRow3160 !== 1) fail(`se esperaba excluir exactamente la fila 3160 y se excluyeron ${excludedRow3160}`)
  const bundle: FollowupBundle = {
    version: 1,
    cutoffDate,
    quality: {
      sourceSheet: sheetName,
      sourceRows,
      includedRows: records.length,
      excludedUnknownMunicipality,
      excludedOtherMunicipality,
      excludedRow3160,
      sourceClassificationDifferences,
      formulaErrors: errors,
      allFrontCounts,
    },
    records,
  }

  fs.writeFileSync(outputPath, `${JSON.stringify(bundle, null, 2)}\n`)
  console.log(
    `Seguimiento generado: ${records.length} metas; fuente=${sheetName.trim()}; municipios permitidos=${allowedMunicipalityNames.size}; fila 3160 excluida; clasificaciones distintas al mapa: categoría ${sourceClassificationDifferences.category}, grupo ${sourceClassificationDifferences.group}; errores: #N/A ${errors.na}, #DIV/0! ${errors.div0}, #VALUE! ${errors.value}`,
  )
}

build()
