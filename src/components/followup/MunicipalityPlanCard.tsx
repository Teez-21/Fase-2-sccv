import type { MunicipalityData } from '../../lib/types'

type Props = {
  municipality: MunicipalityData | null
  hasData: boolean
  onViewDetails: () => void
}

export function MunicipalityPlanCard({ municipality, hasData, onViewDetails }: Props) {
  return (
    <aside className="followup-plan-card" aria-live="polite" aria-label="Tarjeta del municipio seleccionado">
      <span className="followup-eyebrow">{municipality ? 'Municipio seleccionado' : 'Explora el territorio'}</span>
      <div className="followup-plan-card__identity">
        <div className="followup-crest-placeholder" aria-label="Espacio reservado para el escudo municipal">
          <svg viewBox="0 0 48 56" role="img" aria-hidden="true">
            <path d="M24 3 43 10v15c0 12-8 21-19 28C13 46 5 37 5 25V10L24 3Z" />
            <path d="M15 23h18M15 30h18" />
          </svg>
          <span>Escudo</span>
        </div>
        <div>
          <h3>{municipality?.nombre ?? 'Selecciona un municipio'}</h3>
          <p>{municipality ? 'Plan de Desarrollo Municipal 2024–2027' : 'Elige una zona del mapa o una tarjeta.'}</p>
        </div>
      </div>
      <div className="followup-plan-card__meta">
        <div>
          <span>Categoría</span>
          <strong>{municipality ? municipality.categoria : '—'}</strong>
        </div>
        <div>
          <span>Grupo</span>
          <strong>{municipality ? municipality.grupo : '—'}</strong>
        </div>
      </div>
      {municipality && !hasData && <p className="followup-empty">Los datos aún no están disponibles.</p>}
      <button type="button" className="followup-primary-button" onClick={onViewDetails} disabled={!municipality || !hasData}>
        Ver avance del plan de desarrollo
      </button>
      <p className="followup-plan-card__source">Categoría y grupo tomados del mismo registro municipal del mapa de disponibilidad.</p>
    </aside>
  )
}
