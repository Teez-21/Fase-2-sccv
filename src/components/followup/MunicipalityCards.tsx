import type { MunicipalityData } from '../../lib/types'

type Props = {
  municipalities: MunicipalityData[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function MunicipalityCards({ municipalities, selectedId, onSelect }: Props) {
  return (
    <div className="followup-municipality-cards" role="group" aria-label="Seleccionar un municipio">
      {municipalities.map((municipality) => (
        <button
          type="button"
          key={municipality.id}
          className={`followup-municipality-tile ${selectedId === municipality.id ? 'is-selected' : ''}`}
          aria-pressed={selectedId === municipality.id}
          onClick={() => onSelect(municipality.id)}
        >
          <span className="followup-municipality-tile__marker" aria-hidden="true">
            {municipality.nombre.slice(0, 1)}
          </span>
          <span>{municipality.nombre}</span>
          <span className="followup-municipality-tile__arrow" aria-hidden="true">
            ↗
          </span>
        </button>
      ))}
    </div>
  )
}
