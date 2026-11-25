import type { FilterState } from '../lib/metrics'
import { DOCUMENT_DEFINITIONS } from '../lib/types'

type Props = { filters: FilterState; onChange: (next: Partial<FilterState>) => void; onReset: () => void }

export function FilterPanel({ filters, onChange, onReset }: Props) {
  return (
    <section className="filter-panel card" aria-labelledby="filters-title">
      <div className="filter-panel__heading">
        <div>
          <span className="eyebrow">Explora los datos</span>
          <h2 id="filters-title">Filtra la disponibilidad</h2>
        </div>
        <button className="button button--quiet" type="button" onClick={onReset}>
          Limpiar filtros
        </button>
      </div>
      <div className="filter-grid">
        <label>
          Modo de información
          <select value={filters.modo} onChange={(event) => onChange({ modo: event.target.value as FilterState['modo'] })}>
            <option value="normal">Información principal</option>
            <option value="contrastacion">Con contrastación de gestión y presupuesto</option>
          </select>
        </label>
        <label>
          Año
          <select value={filters.anio} onChange={(event) => onChange({ anio: event.target.value as FilterState['anio'] })}>
            <option value="ambos">Ambos años</option>
            <option value="2024">2024</option>
            <option value="2025">2025</option>
          </select>
        </label>
        <label>
          Tipo de documento
          <select value={filters.tipo} onChange={(event) => onChange({ tipo: event.target.value as FilterState['tipo'] })}>
            <option value="todos">Todos los tipos</option>
            {DOCUMENT_DEFINITIONS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Grupo
          <select value={filters.grupo} onChange={(event) => onChange({ grupo: event.target.value as FilterState['grupo'] })}>
            <option value="todos">Todos los grupos</option>
            <option value="1">Grupo 1</option>
            <option value="2">Grupo 2</option>
          </select>
        </label>
        <label>
          Categoría del municipio
          <select value={filters.categoria} onChange={(event) => onChange({ categoria: event.target.value as FilterState['categoria'] })}>
            <option value="todos">Todas las categorías</option>
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <option key={item} value={item}>
                Categoría {item}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="contrastation-callout">
        <div>
          <strong>
            {filters.modo === 'normal' ? '¿Quieres contrastar gestión y presupuesto?' : 'Información de contrastación activa'}
          </strong>
          <p>
            {filters.modo === 'normal'
              ? 'Agrega informes de gestión y ejecución presupuestal al cálculo del mapa.'
              : 'El mapa está calculando con los ocho indicadores documentales.'}
          </p>
        </div>
        <button
          className="button button--contrast"
          type="button"
          onClick={() => onChange({ modo: filters.modo === 'normal' ? 'contrastacion' : 'normal' })}
        >
          {filters.modo === 'normal'
            ? 'Agregar información para la contrastación de información de gestión y presupuestal'
            : 'Volver a información principal'}
        </button>
      </div>
      <div className="filter-explainers">
        <details>
          <summary>¿Qué significa Grupo?</summary>
          <p>Es la agrupación de municipios con capacidades financieras similares.</p>
        </details>
        <details>
          <summary>¿Qué significa Categoría?</summary>
          <p>
            Es la clasificación de la Contaduría General de la Nación según los recursos financieros asignados a cada municipio: Especial
            tiene más recursos y sexta tiene menos. Ayuda a comparar la capacidad de recursos disponible entre municipios.
          </p>
        </details>
      </div>
    </section>
  )
}
