import type { AnioFiltro, AvailabilityRecord, ModoMapa, MunicipalityData, TipoDocumentoKey } from './types'
import { CONTRAST_DOCUMENTS, NORMAL_DOCUMENTS } from './types'

export interface MetricResult {
  available: number
  alternatives: number
  possible: number
  percentage: number
}

export interface FilterState {
  anio: AnioFiltro
  grupo: 'todos' | '1' | '2'
  categoria: 'todos' | '1' | '2' | '3' | '4' | '5' | '6'
  tipo: 'todos' | TipoDocumentoKey
  modo: ModoMapa
}

export function activeDocumentKinds(modo: ModoMapa): TipoDocumentoKey[] {
  return [...NORMAL_DOCUMENTS, ...(modo === 'contrastacion' ? CONTRAST_DOCUMENTS : [])].map((item) => item.key)
}

export function filteredRecords(municipality: MunicipalityData, filters: FilterState): AvailabilityRecord[] {
  const kinds = activeDocumentKinds(filters.modo)
  return municipality.records.filter((record) => {
    if (!kinds.includes(record.tipoDocumentoKey)) return false
    if (filters.anio !== 'ambos' && String(record.anio) !== filters.anio) return false
    if (filters.tipo !== 'todos' && record.tipoDocumentoKey !== filters.tipo) return false
    return true
  })
}

export function municipalityMatches(municipality: MunicipalityData, filters: FilterState): boolean {
  if (filters.grupo !== 'todos' && String(municipality.grupo) !== filters.grupo) return false
  if (filters.categoria !== 'todos' && String(municipality.categoria) !== filters.categoria) return false
  return true
}

export function metricsFor(municipality: MunicipalityData, filters: FilterState): MetricResult {
  const records = filteredRecords(municipality, filters)
  const available = records.filter((record) => record.estado === 1).length
  const alternatives = records.filter((record) => record.estado === 2).length
  const possible = records.length
  return { available, alternatives, possible, percentage: possible ? available / possible : 0 }
}

export function displayState(record: AvailabilityRecord): 'disponible' | 'alternativo' | 'no-disponible' {
  if (record.estado === 1) return 'disponible'
  if (record.estado === 2) return 'alternativo'
  return 'no-disponible'
}

export function countFilteredMunicipalities(municipalities: MunicipalityData[], filters: FilterState): number {
  return municipalities.filter(
    (municipality) => municipalityMatches(municipality, filters) && metricsFor(municipality, filters).available > 0,
  ).length
}

export function countDocuments(municipalities: MunicipalityData[], filters: FilterState): MetricResult {
  const selected = municipalities.filter((municipality) => municipalityMatches(municipality, filters))
  const values = selected.map((municipality) => metricsFor(municipality, filters))
  return {
    available: values.reduce((sum, value) => sum + value.available, 0),
    alternatives: values.reduce((sum, value) => sum + value.alternatives, 0),
    possible: values.reduce((sum, value) => sum + value.possible, 0),
    percentage: values.length ? values.reduce((sum, value) => sum + value.percentage, 0) / values.length : 0,
  }
}
