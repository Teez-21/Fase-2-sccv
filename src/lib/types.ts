export type Estado = 0 | 1 | 2
export type TipoDocumentoKey = 'plan_ejecutado' | 'plan_programado' | 'informe_gestion' | 'ejecucion_presupuestal'
export type ModoMapa = 'normal' | 'contrastacion'
export type AnioFiltro = 'ambos' | '2024' | '2025'

export interface AvailabilityRecord {
  tipoDocumento: string
  tipoDocumentoKey: TipoDocumentoKey
  anio: number
  estado: Estado
  descripcionAlternativa?: string
}

export interface MunicipalityData {
  id: string
  nombre: string
  grupo: number
  categoria: number
  entregoPlanEjecutado: boolean
  records: AvailabilityRecord[]
}

export interface DataBundle {
  version: number
  fechaCorte: string
  municipios: MunicipalityData[]
}

export interface DocumentDefinition {
  key: TipoDocumentoKey
  label: string
  shortLabel: string
  kind: 'principal' | 'contrastacion'
}

export const DOCUMENT_DEFINITIONS: DocumentDefinition[] = [
  { key: 'plan_ejecutado', label: 'Plan de acción ejecutado', shortLabel: 'Plan ejecutado', kind: 'principal' },
  { key: 'plan_programado', label: 'Plan de acción programado', shortLabel: 'Plan programado', kind: 'principal' },
  { key: 'informe_gestion', label: 'Informe de gestión', shortLabel: 'Gestión', kind: 'contrastacion' },
  { key: 'ejecucion_presupuestal', label: 'Ejecución presupuestal', shortLabel: 'Presupuesto', kind: 'contrastacion' },
]

export const NORMAL_DOCUMENTS = DOCUMENT_DEFINITIONS.filter((item) => item.kind === 'principal')
export const CONTRAST_DOCUMENTS = DOCUMENT_DEFINITIONS.filter((item) => item.kind === 'contrastacion')
