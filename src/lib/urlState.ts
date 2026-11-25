import type { AnioFiltro, ModoMapa, TipoDocumentoKey } from './types'
import type { FilterState } from './metrics'

const defaults: FilterState = { anio: 'ambos', grupo: 'todos', categoria: 'todos', tipo: 'todos', modo: 'normal' }
const validYears = new Set<AnioFiltro>(['ambos', '2024', '2025'])
const validTypes = new Set<TipoDocumentoKey>(['plan_ejecutado', 'plan_programado', 'informe_gestion', 'ejecucion_presupuestal'])

export function readFilters(): FilterState {
  const search = new URLSearchParams(window.location.search)
  const anio = search.get('anio') as AnioFiltro | null
  const tipo = search.get('tipo') as FilterState['tipo'] | null
  const grupo = search.get('grupo') as FilterState['grupo'] | null
  const categoria = search.get('categoria') as FilterState['categoria'] | null
  const modo = search.get('modo') as ModoMapa | null
  return {
    anio: anio && validYears.has(anio) ? anio : defaults.anio,
    tipo: tipo && (tipo === 'todos' || validTypes.has(tipo)) ? tipo : defaults.tipo,
    grupo: grupo && ['todos', '1', '2'].includes(grupo) ? grupo : defaults.grupo,
    categoria: categoria && ['todos', '1', '2', '3', '4', '5', '6'].includes(categoria) ? categoria : defaults.categoria,
    modo: modo === 'contrastacion' ? 'contrastacion' : 'normal',
  }
}

export function writeFilters(filters: FilterState, municipalityId: string | null): void {
  const params = new URLSearchParams()
  for (const [key, value] of new URLSearchParams(window.location.search)) {
    if (key === 'planMunicipio' || key === 'planVista') params.set(key, value)
  }
  if (filters.tipo !== 'todos') params.set('tipo', filters.tipo)
  if (filters.anio !== 'ambos') params.set('anio', filters.anio)
  if (filters.grupo !== 'todos') params.set('grupo', filters.grupo)
  if (filters.categoria !== 'todos') params.set('categoria', filters.categoria)
  if (filters.modo !== 'normal') params.set('modo', filters.modo)
  if (municipalityId) params.set('municipio', municipalityId)
  const query = params.toString()
  window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
}

export function selectedMunicipalityFromUrl(): string | null {
  return new URLSearchParams(window.location.search).get('municipio')
}
