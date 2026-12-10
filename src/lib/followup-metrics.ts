import type { DataCell, FollowupRecord, FollowupYear, StudyFront } from './followup-types'

export interface RegionalMetric {
  value: number | null
  includedCount: number
  scopeCount: number
  coverage: number
  notProgrammedCount: number
  missingProgramCount: number
  missingActualCount: number
  invalidProgramCount: number
}

export interface BudgetMetric extends RegionalMetric {
  executedTotal: number
  programmedTotal: number
}

export interface MunicipalitySummary {
  totalMetas: number
  averageProgress: number | null
  notProgrammed: Record<FollowupYear, number>
  withoutProgress: Record<FollowupYear, number>
  withoutBudgetExecution: number
  withoutBudgetAllocation: number
  frontDistribution: Array<{ front: StudyFront; count: number; share: number }>
}

export interface RecordFilters {
  municipalityId?: string | null
  front?: StudyFront | 'all'
}

function isNumber(cell: DataCell): cell is DataCell & { value: number } {
  return cell.value !== null && Number.isFinite(cell.value) && cell.state === 'value'
}

function isRatioError(cell: DataCell): boolean {
  return cell.error === '#DIV/0!'
}

function hasBudgetAllocation(cell: DataCell): boolean {
  return isNumber(cell) && cell.value !== 0
}

export function filterFollowupRecords(records: FollowupRecord[], filters: RecordFilters = {}): FollowupRecord[] {
  return records.filter((record) => {
    if (filters.municipalityId && record.municipalityId !== filters.municipalityId) return false
    if (filters.front && filters.front !== 'all' && record.front !== filters.front) return false
    return true
  })
}

export function calculateMunicipalitySummary(records: FollowupRecord[]): MunicipalitySummary {
  const notProgrammed: Record<FollowupYear, number> = { '2024': 0, '2025': 0 }
  const withoutProgress: Record<FollowupYear, number> = { '2024': 0, '2025': 0 }
  const frontCounts = new Map<StudyFront, number>()
  let withoutBudgetExecution = 0
  let withoutBudgetAllocation = 0
  let progressTotal = 0
  let progressCount = 0

  for (const record of records) {
    frontCounts.set(record.front, (frontCounts.get(record.front) ?? 0) + 1)
    if (isNumber(record.materialAverageRateSource)) {
      progressTotal += record.materialAverageRateSource.value
      progressCount += 1
    }
    for (const year of ['2024', '2025'] as FollowupYear[]) {
      const annual = record.years[year]
      if (!isNumber(annual.materialProgrammed) || annual.materialProgrammed.value === 0) notProgrammed[year] += 1
      if (isNumber(annual.materialActual) && annual.materialActual.value === 0) withoutProgress[year] += 1
    }
    let recordWithoutBudgetExecution = false
    let recordWithoutBudgetAllocation = true
    for (const year of ['2024', '2025'] as FollowupYear[]) {
      const annual = record.years[year]
      if (
        isNumber(annual.budgetProgrammed) &&
        annual.budgetProgrammed.value > 0 &&
        isNumber(annual.budgetExecuted) &&
        annual.budgetExecuted.value === 0
      ) {
        recordWithoutBudgetExecution = true
      }
      if (hasBudgetAllocation(annual.budgetProgrammed)) recordWithoutBudgetAllocation = false
    }
    if (recordWithoutBudgetExecution) withoutBudgetExecution += 1
    if (recordWithoutBudgetAllocation) withoutBudgetAllocation += 1
  }

  const totalMetas = records.length
  return {
    totalMetas,
    averageProgress: progressCount ? progressTotal / progressCount : null,
    notProgrammed,
    withoutProgress,
    withoutBudgetExecution,
    withoutBudgetAllocation,
    frontDistribution: Array.from(frontCounts, ([front, count]) => ({ front, count, share: totalMetas ? count / totalMetas : 0 })),
  }
}

export function calculateRegionalMaterial(
  records: FollowupRecord[],
  year: FollowupYear,
  front: StudyFront | 'all' = 'all',
): RegionalMetric {
  const scoped = filterFollowupRecords(records, { front })
  const result: RegionalMetric = {
    value: null,
    includedCount: 0,
    scopeCount: scoped.length,
    coverage: 0,
    notProgrammedCount: 0,
    missingProgramCount: 0,
    missingActualCount: 0,
    invalidProgramCount: 0,
  }
  let totalPercentage = 0

  for (const record of scoped) {
    const { materialProgrammed: planned, materialActual: actual, materialRateSource } = record.years[year]
    if (materialRateSource && materialRateSource.state !== 'blank') {
      if (!isNumber(planned)) result.missingProgramCount += 1
      else if (planned.value === 0) result.notProgrammedCount += 1
      else if (planned.value < 0) result.invalidProgramCount += 1
      if (isNumber(materialRateSource) && materialRateSource.value >= 0) {
        totalPercentage += materialRateSource.value
        result.includedCount += 1
      }
      continue
    }
    if (!isNumber(planned)) {
      result.missingProgramCount += 1
      continue
    }
    if (planned.value === 0) {
      result.notProgrammedCount += 1
      continue
    }
    if (planned.value < 0) {
      result.invalidProgramCount += 1
      continue
    }
    if (!isNumber(actual)) {
      result.missingActualCount += 1
      continue
    }
    totalPercentage += (actual.value / planned.value) * 100
    result.includedCount += 1
  }

  result.value = result.includedCount > 0 ? totalPercentage / result.includedCount : null
  result.coverage = result.scopeCount > 0 ? result.includedCount / result.scopeCount : 0
  return result
}

export function calculateRegionalBudget(records: FollowupRecord[], year: FollowupYear, front: StudyFront | 'all' = 'all'): BudgetMetric {
  const scoped = filterFollowupRecords(records, { front })
  const result: BudgetMetric = {
    value: null,
    includedCount: 0,
    scopeCount: scoped.length,
    coverage: 0,
    notProgrammedCount: 0,
    missingProgramCount: 0,
    missingActualCount: 0,
    invalidProgramCount: 0,
    executedTotal: 0,
    programmedTotal: 0,
  }

  for (const record of scoped) {
    const { budgetProgrammed: planned, budgetExecuted: executed } = record.years[year]
    if (!isNumber(planned)) {
      result.missingProgramCount += 1
      continue
    }
    if (planned.value === 0) {
      result.notProgrammedCount += 1
      continue
    }
    if (planned.value < 0) {
      result.invalidProgramCount += 1
      continue
    }
    if (!isNumber(executed)) {
      result.missingActualCount += 1
      continue
    }
    result.programmedTotal += planned.value
    result.executedTotal += executed.value
    result.includedCount += 1
  }

  result.value = result.includedCount > 0 && result.programmedTotal > 0 ? (result.executedTotal / result.programmedTotal) * 100 : null
  result.coverage = result.scopeCount > 0 ? result.includedCount / result.scopeCount : 0
  return result
}

export function calculateAnnualMetaPercent(planned: DataCell, actual: DataCell): number | null {
  if (!isNumber(planned) || planned.value <= 0 || !isNumber(actual)) return null
  return (actual.value / planned.value) * 100
}

export function calculateBudgetMetaPercent(planned: DataCell, executed: DataCell): number | null {
  if (isRatioError(planned) || isRatioError(executed) || planned.value === 0) return 0
  if (!isNumber(planned) || planned.value <= 0 || !isNumber(executed)) return null
  return (executed.value / planned.value) * 100
}

export function calculateCumulativePercent(progress: DataCell, target: DataCell): number | null {
  if (!isNumber(progress) || !isNumber(target) || target.value <= 0) return null
  return (progress.value / target.value) * 100
}

export type CompletionState = 'sin-dato' | 'sin-avance' | 'en-progreso' | 'completada'

export function completionState(progress: DataCell, target: DataCell): CompletionState {
  if (!isNumber(progress) || !isNumber(target) || target.value <= 0) return 'sin-dato'
  if (progress.value === 0) return 'sin-avance'
  if (progress.value >= target.value) return 'completada'
  return 'en-progreso'
}

export function displayCell(cell: DataCell, formatter: (value: number) => string): string {
  if (cell.state === 'not-programmed') return 'No programado'
  if (cell.state === 'text') return cell.raw ?? 'Sin dato'
  if (cell.value !== null && Number.isFinite(cell.value)) return formatter(cell.value)
  return 'Sin dato'
}
