import { calculateMunicipalitySummary, calculateRegionalBudget, calculateRegionalMaterial } from '../../lib/followup-metrics'
import type { FollowupRecord } from '../../lib/followup-types'

const percentFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
const coverageFormat = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 0 })
const numberFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })
const currencyFormat = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const budgetUnavailableMessage = 'La información de ejecución presupuestal para este municipio no esta disponible'

function percent(value: number | null): string {
  return value === null ? 'Sin dato' : `${percentFormat.format(value)}%`
}

function IndicatorCard({
  title,
  value,
  included,
  total,
  coverage,
  note,
  tone,
  unavailable = false,
}: {
  title: string
  value: string
  included: number
  total: number
  coverage: number
  note: string
  tone: 'material' | 'budget'
  unavailable?: boolean
}) {
  return (
    <article className={`followup-indicator followup-indicator--${tone}`} aria-label={`${title}: ${value}`}>
      <div className="followup-indicator__topline">
        <span className="followup-indicator__kind">{tone === 'material' ? 'Avance físico por meta' : 'Ejecución presupuestal'}</span>
        <span className="followup-indicator__year">{title.slice(-4)}</span>
      </div>
      <h3>{title}</h3>
      <p className={`followup-indicator__value${unavailable ? ' followup-indicator__value--unavailable' : ''}`} aria-live="polite">
        {unavailable ? budgetUnavailableMessage : value}
      </p>
      <p className="followup-indicator__coverage">
        {numberFormat.format(included)} de {numberFormat.format(total)} metas incluidas · Cobertura {coverageFormat.format(coverage)}
      </p>
      <p className="followup-indicator__note">{note}</p>
    </article>
  )
}

export function RegionalIndicators({ records, scopeLabel }: { records: FollowupRecord[]; scopeLabel: string }) {
  const material2024 = calculateRegionalMaterial(records, '2024')
  const material2025 = calculateRegionalMaterial(records, '2025')
  const budget2024 = calculateRegionalBudget(records, '2024')
  const budget2025 = calculateRegionalBudget(records, '2025')
  const budgetUnavailable = records.length > 0 && calculateMunicipalitySummary(records).withoutBudgetAllocation === records.length
  const materialNote = (metric: typeof material2024) =>
    `No programadas: ${numberFormat.format(metric.notProgrammedCount)} · Sin programación: ${numberFormat.format(metric.missingProgramCount)} · Sin avance real válido: ${numberFormat.format(metric.missingActualCount)}`
  const budgetNote = (metric: typeof budget2024) =>
    `Ejecutado ${currencyFormat.format(metric.executedTotal)} / programado ${currencyFormat.format(metric.programmedTotal)} · No programadas: ${numberFormat.format(metric.notProgrammedCount)} · Faltantes: ${numberFormat.format(metric.missingProgramCount + metric.missingActualCount)}`

  return (
    <section className="followup-indicators" aria-labelledby="followup-indicators-title">
      <div className="followup-indicators__heading">
        <div>
          <span className="followup-eyebrow">{scopeLabel}</span>
          <h3 id="followup-indicators-title">Cuatro indicadores para comparar los dos años</h3>
        </div>
        <p>La cobertura expresa cuántas metas tienen datos suficientes; no es un porcentaje de avance.</p>
      </div>
      <div className="followup-indicators__grid">
        <IndicatorCard
          title="Avance material 2024"
          value={percent(material2024.value)}
          included={material2024.includedCount}
          total={material2024.scopeCount}
          coverage={material2024.coverage}
          note={materialNote(material2024)}
          tone="material"
        />
        <IndicatorCard
          title="Avance material 2025"
          value={percent(material2025.value)}
          included={material2025.includedCount}
          total={material2025.scopeCount}
          coverage={material2025.coverage}
          note={materialNote(material2025)}
          tone="material"
        />
        <IndicatorCard
          title="Ejecución presupuestal 2024"
          value={percent(budget2024.value)}
          included={budget2024.includedCount}
          total={budget2024.scopeCount}
          coverage={budget2024.coverage}
          note={budgetNote(budget2024)}
          tone="budget"
          unavailable={budgetUnavailable}
        />
        <IndicatorCard
          title="Ejecución presupuestal 2025"
          value={percent(budget2025.value)}
          included={budget2025.includedCount}
          total={budget2025.scopeCount}
          coverage={budget2025.coverage}
          note={budgetNote(budget2025)}
          tone="budget"
          unavailable={budgetUnavailable}
        />
      </div>
    </section>
  )
}
