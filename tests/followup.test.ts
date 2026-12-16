import { describe, expect, it } from 'vitest'
import followupData from '../src/data/seguimiento.json'
import {
  calculateBudgetMetaPercent,
  calculateCumulativePercent,
  calculateMunicipalitySummary,
  calculateRegionalBudget,
  calculateRegionalMaterial,
  completionState,
  displayCell,
} from '../src/lib/followup-metrics'
import type { DataCell, FollowupBundle, FollowupRecord, StudyFront } from '../src/lib/followup-types'

const cell = (
  value: number | null,
  state: DataCell['state'] = value === null ? 'blank' : 'value',
  error?: DataCell['error'],
): DataCell => ({
  value,
  state,
  ...(error ? { error } : {}),
})

function record(
  id: string,
  plannedMaterial: number | null,
  actualMaterial: number | null,
  plannedBudget: number | null,
  executedBudget: number | null,
  front: StudyFront = 'Políticas Sociales',
): FollowupRecord {
  const emptyAnnual = {
    materialProgrammed: cell(null),
    materialActual: cell(null),
    materialRateSource: cell(null),
    budgetProgrammed: cell(null),
    budgetExecuted: cell(null),
    budgetRateSource: cell(null),
  }
  return {
    id,
    excelRow: 2,
    municipalityId: '25126',
    municipalityName: 'Cajicá',
    metaNumber: id,
    front,
    strategicLine: 'Línea estratégica de prueba',
    responsibleSector: 'Sector de prueba',
    product: `Meta ${id}`,
    indicator: null,
    unit: 'Número',
    baseline: cell(null),
    fourYearTarget: cell(10),
    cumulativeProgress: cell(null),
    materialAverageRateSource: cell(null),
    years: {
      '2024': {
        ...emptyAnnual,
        materialProgrammed: cell(plannedMaterial),
        materialActual: cell(actualMaterial),
        budgetProgrammed: cell(plannedBudget),
        budgetExecuted: cell(executedBudget),
      },
      '2025': emptyAnnual,
    },
  }
}

describe('cálculo de avance material regional', () => {
  it('promedia porcentajes por meta y no combina unidades heterogéneas', () => {
    const rows = [record('a', 10, 5, null, null), record('b', 100, 200, null, null)]
    const result = calculateRegionalMaterial(rows, '2024')
    expect(result.value).toBe(125)
    expect(result.includedCount).toBe(2)
    expect(result.coverage).toBe(1)
  })

  it('incluye un avance real igual a cero, pero separa no programadas y faltantes', () => {
    const rows = [
      record('zero-progress', 10, 0, null, null),
      record('no-plan', 0, 4, null, null),
      record('missing-real', 10, null, null, null),
      record('missing-plan', null, 4, null, null),
    ]
    const result = calculateRegionalMaterial(rows, '2024')
    expect(result.value).toBe(0)
    expect(result.includedCount).toBe(1)
    expect(result.notProgrammedCount).toBe(1)
    expect(result.missingActualCount).toBe(1)
    expect(result.missingProgramCount).toBe(1)
    expect(result.coverage).toBe(0.25)
  })

  it('permite filtrar por frente temático sin incluir los frentes excluidos', () => {
    const rows = [record('social', 10, 5, null, null), record('security', 10, 8, null, null, 'Seguridad y Convivencia Ciudadana')]
    expect(calculateRegionalMaterial(rows, '2024', 'Seguridad y Convivencia Ciudadana').value).toBe(80)
    expect(calculateRegionalMaterial(rows, '2024', 'Seguridad y Convivencia Ciudadana').scopeCount).toBe(1)
  })
})

describe('cálculo de ejecución presupuestal', () => {
  it('divide los montos agregados, no promedia los porcentajes de cada meta', () => {
    const rows = [record('a', null, null, 100, 50), record('b', null, null, 300, 300)]
    const result = calculateRegionalBudget(rows, '2024')
    expect(result.value).toBe(87.5)
    expect(result.programmedTotal).toBe(400)
    expect(result.executedTotal).toBe(350)
    expect(result.includedCount).toBe(2)
  })

  it('excluye programación cero del denominador regional', () => {
    const rows = [record('valid', null, null, 100, 50), record('div-zero', null, null, 0, 0)]
    const result = calculateRegionalBudget(rows, '2024')
    expect(result.value).toBe(50)
    expect(result.includedCount).toBe(1)
    expect(result.notProgrammedCount).toBe(1)
  })
})

describe('detalle individual y valores ausentes', () => {
  it('no reconstruye un avance acumulado ausente y no lo clasifica como cero', () => {
    const progress = cell(null)
    const target = cell(100)
    expect(calculateCumulativePercent(progress, target)).toBeNull()
    expect(completionState(progress, target)).toBe('sin-dato')
  })

  it('muestra un porcentaje de presupuesto #DIV/0! como cero sin validar el denominador regional', () => {
    const zero = cell(0)
    const div0 = cell(0, 'error', '#DIV/0!')
    expect(calculateBudgetMetaPercent(zero, zero)).toBe(0)
    expect(calculateBudgetMetaPercent(div0, zero)).toBe(0)
    expect(displayCell(div0, (value) => `${value}%`)).toBe('0%')
    expect(calculateRegionalBudget([record('zero', null, null, 0, 0)], '2024').includedCount).toBe(0)
    expect(completionState(div0, cell(10))).toBe('sin-dato')
  })

  it('no convierte #N/A ni #VALUE! en cero', () => {
    expect(displayCell(cell(null, 'error', '#N/A'), String)).toBe('Sin dato')
    expect(displayCell(cell(null, 'error', '#VALUE!'), String)).toBe('Sin dato')
  })

  it('el bundle generado incluye la fila 3160 y conserva los tres frentes autorizados', () => {
    const bundle = followupData as FollowupBundle
    expect(bundle.quality.includedRows).toBe(bundle.records.length)
    expect(bundle.records.some((item) => item.excelRow === 3160)).toBe(true)
    expect(new Set(bundle.records.map((item) => item.municipalityName))).toEqual(
      new Set(['Nemocón', 'Tocancipá', 'Gachancipá', 'Cajicá', 'Tenjo', 'Sopó', 'Cota']),
    )
    expect(bundle.quality.excludedOtherMunicipality).toBeGreaterThan(0)
    expect(new Set(bundle.records.map((item) => item.front))).toEqual(
      new Set(['Seguridad y Convivencia Ciudadana', 'Políticas Sociales', 'Desarrollo Económico y Empleo']),
    )
  })

  it('conserva los avances acumulados diligenciados en la fuente', () => {
    const bundle = followupData as FollowupBundle
    const cumulativeValues = bundle.records
      .map((item) => item.cumulativeProgress.value)
      .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    expect(cumulativeValues.length).toBe(1799)
    expect(cumulativeValues).toContain(206907)
    expect(bundle.records.filter((item) => item.cumulativeProgress.value === null).length).toBe(27)
  })

  it('promedia las columnas fuente de porcentaje y convierte DIV/0 en cero', () => {
    const bundle = followupData as FollowupBundle
    const annualValues = bundle.records
      .map((item) => item.years['2024'].materialRateSource.value)
      .filter((value): value is number => value !== null)
    const averageValues = bundle.records
      .map((item) => item.materialAverageRateSource.value)
      .filter((value): value is number => value !== null)
    expect(annualValues.length).toBe(1818)
    expect(annualValues.some((value) => value === 0)).toBe(true)
    expect(annualValues.reduce((sum, value) => sum + value, 0) / annualValues.length).toBeCloseTo(105.08641, 4)
    expect(averageValues.reduce((sum, value) => sum + value, 0) / averageValues.length).toBeCloseTo(91.43264, 4)
  })

  it('resume un municipio con metas, frentes y estados anuales', () => {
    const summary = calculateMunicipalitySummary([record('a', 10, 0, 100, 0), record('b', 0, 0, null, null), record('c', 10, 0, 0, 0)])
    expect(summary.totalMetas).toBe(3)
    expect(summary.notProgrammed['2024']).toBe(1)
    expect(summary.withoutProgress['2024']).toBe(3)
    expect(summary.withoutBudgetExecution).toBe(1)
    expect(summary.withoutBudgetAllocation).toBe(2)
    expect(summary.frontDistribution[0]).toMatchObject({ front: 'Políticas Sociales', count: 3, share: 1 })
  })
})
