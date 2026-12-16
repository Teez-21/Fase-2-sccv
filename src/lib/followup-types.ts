export const STUDY_FRONTS = ['Seguridad y Convivencia Ciudadana', 'Políticas Sociales', 'Desarrollo Económico y Empleo'] as const

export type StudyFront = (typeof STUDY_FRONTS)[number]
export type FollowupYear = '2024' | '2025'
export type CellError = '#N/A' | '#DIV/0!' | '#VALUE!'
export type CellState = 'value' | 'blank' | 'not-programmed' | 'error' | 'text'

export const FOLLOWUP_MUNICIPALITY_IDS = new Set(['25486', '25817', '25295', '25126', '25799', '25758', '25214'])

export interface DataCell {
  value: number | null
  state: CellState
  raw?: string
  error?: CellError
  assumedZero?: boolean
}

export interface AnnualFollowup {
  materialProgrammed: DataCell
  materialActual: DataCell
  materialRateSource: DataCell
  budgetProgrammed: DataCell
  budgetExecuted: DataCell
  budgetRateSource: DataCell
}

export interface FollowupRecord {
  id: string
  excelRow: number
  municipalityId: string
  municipalityName: string
  metaNumber: string | null
  front: StudyFront
  socialSubclassification?: string | null
  strategicLine: string | null
  responsibleSector: string | null
  product: string
  indicator: string | null
  unit: string | null
  baseline: DataCell
  fourYearTarget: DataCell
  cumulativeProgress: DataCell
  materialAverageRateSource: DataCell
  years: Record<FollowupYear, AnnualFollowup>
}

export interface FollowupQuality {
  sourceSheet: string
  sourceRows: number
  includedRows: number
  excludedUnknownMunicipality: number
  excludedOtherMunicipality: number
  excludedRow3160: number
  sourceClassificationDifferences: {
    category: number
    group: number
  }
  formulaErrors: {
    na: number
    div0: number
    value: number
  }
  allFrontCounts: Record<string, Record<string, number>>
}

export interface FollowupBundle {
  version: 1
  cutoffDate: string | null
  quality: FollowupQuality
  records: FollowupRecord[]
}

export const YEAR_KEYS: FollowupYear[] = ['2024', '2025']
