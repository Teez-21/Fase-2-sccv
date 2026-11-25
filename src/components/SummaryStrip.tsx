import type { FilterState } from '../lib/metrics'
import { countDocuments, countFilteredMunicipalities, municipalityMatches } from '../lib/metrics'
import type { MunicipalityData } from '../lib/types'
import { formatNumber, formatPercent } from '../lib/format'

type Props = { municipalities: MunicipalityData[]; filters: FilterState }
export function SummaryStrip({ municipalities, filters }: Props) {
  const metric = countDocuments(municipalities, filters)
  const active = municipalities.filter((item) => municipalityMatches(item, filters))
  const publishing = countFilteredMunicipalities(municipalities, filters)
  return (
    <section className="summary-strip" aria-live="polite">
      <div>
        <span className="summary-strip__label">Municipios con disponibilidad</span>
        <strong>
          {publishing} <small>de {active.length}</small>
        </strong>
      </div>
      <div>
        <span className="summary-strip__label">Documentos disponibles</span>
        <strong>
          {formatNumber(metric.available)} <small>de {formatNumber(metric.possible)}</small>
        </strong>
      </div>
      <div>
        <span className="summary-strip__label">Cobertura promedio</span>
        <strong>{formatPercent(metric.percentage)}</strong>
      </div>
      {metric.alternatives > 0 && (
        <div className="summary-strip__alt">
          <span className="summary-strip__label">Alternativos, aparte</span>
          <strong>{metric.alternatives}</strong>
        </div>
      )}
    </section>
  )
}
