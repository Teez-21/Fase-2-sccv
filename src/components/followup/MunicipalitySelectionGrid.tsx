import type { MunicipalityData } from '../../lib/types'

type Props = {
  municipalities: MunicipalityData[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function MunicipalitySelectionGrid({ municipalities, selectedId, onSelect }: Props) {
  return (
    <div className="followup-municipality-grid" aria-label="Seleccionar municipio para consultar su avance">
      {municipalities.map((municipality) => {
        const selected = municipality.id === selectedId
        return (
          <button
            type="button"
            className={`followup-municipality-card${selected ? ' is-selected' : ''}`}
            aria-pressed={selected}
            onClick={() => onSelect(municipality.id)}
            key={municipality.id}
          >
            <span className="followup-municipality-card__eyebrow">Municipio</span>
            <strong>{municipality.nombre}</strong>
            <span className="followup-municipality-card__meta">
              Categoría {municipality.categoria} · Grupo {municipality.grupo}
            </span>
            <span className="followup-municipality-card__arrow" aria-hidden="true">
              ↗
            </span>
          </button>
        )
      })}
    </div>
  )
}
