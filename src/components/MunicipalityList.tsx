import type { FilterState } from '../lib/metrics'
import { metricsFor, municipalityMatches } from '../lib/metrics'
import type { MunicipalityData } from '../lib/types'

type Props = { municipalities: MunicipalityData[]; filters: FilterState; selectedId: string | null; onSelect: (id: string) => void }
export function MunicipalityList({ municipalities, filters, selectedId, onSelect }: Props) {
  return (
    <div className="municipality-list" aria-label="Lista de municipios">
      {municipalities
        .filter((item) => municipalityMatches(item, filters))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
        .map((municipality) => {
          const metric = metricsFor(municipality, filters)
          return (
            <button
              key={municipality.id}
              type="button"
              className={`municipality-chip ${selectedId === municipality.id ? 'is-selected' : ''}`}
              onClick={() => onSelect(municipality.id)}
            >
              <span>{municipality.nombre}</span>
              <strong>
                {metric.available}/{metric.possible}
              </strong>
            </button>
          )
        })}
    </div>
  )
}
