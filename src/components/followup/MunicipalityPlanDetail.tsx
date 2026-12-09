import { useEffect, useMemo, useState } from 'react'
import {
  calculateBudgetMetaPercent,
  calculateCumulativePercent,
  calculateMunicipalitySummary,
  completionState,
  displayCell,
} from '../../lib/followup-metrics'
import { formatNumber } from '../../lib/format'
import { STUDY_FRONTS, type DataCell, type FollowupRecord, type FollowupYear, type StudyFront } from '../../lib/followup-types'
import type { MunicipalityData } from '../../lib/types'

const currencyFormat = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const rateFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
const completionLabels = {
  'sin-dato': 'Sin dato',
  'sin-avance': 'Sin avance',
  'en-progreso': 'En progreso',
  completada: 'Completada',
} as const

type Props = {
  municipality: MunicipalityData
  records: FollowupRecord[]
  allFrontCounts: Record<string, number>
  cutoffDate: string | null
  onBack: () => void
}

function valueLabel(cell: DataCell, formatter: (value: number) => string): string {
  return displayCell(cell, formatter)
}

function rateLabel(value: number | null): string {
  return value === null ? 'No disponible' : `${rateFormat.format(value)}%`
}

function trafficState(value: number | null): 'red' | 'yellow' | 'green' | 'missing' {
  if (value === null) return 'missing'
  if (value < 25) return 'red'
  if (value < 40) return 'yellow'
  return 'green'
}

function hasNumber(cell: DataCell): cell is DataCell & { value: number } {
  return cell.value !== null && Number.isFinite(cell.value) && cell.state === 'value'
}

function MetaComparison({ records }: { records: FollowupRecord[] }) {
  const percentFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
  const total = records.length
  return (
    <section className="followup-meta-chart" aria-labelledby="followup-meta-chart-title">
      <div className="followup-meta-chart__heading">
        <div>
          <span className="followup-eyebrow">Comparación municipal</span>
          <h3 id="followup-meta-chart-title">Avance de las metas</h3>
        </div>
        <p>Porcentaje de metas programadas y metas con avance real sobre el total de metas evaluadas.</p>
      </div>
      <div className="followup-meta-chart__years">
        {(['2024', '2025'] as FollowupYear[]).map((year) => {
          const programmed = records.filter(
            (record) => hasNumber(record.years[year].materialProgrammed) && record.years[year].materialProgrammed.value > 0,
          ).length
          const withProgress = records.filter(
            (record) => hasNumber(record.years[year].materialActual) && record.years[year].materialActual.value > 0,
          ).length
          const programmedRate = total ? (programmed / total) * 100 : 0
          const realRate = total ? (withProgress / total) * 100 : 0
          const ratio = programmed ? (withProgress / programmed) * 100 : null
          return (
            <section className="followup-meta-chart__year" key={year} aria-label={`Comparación anual ${year}`}>
              <h4>{year}</h4>
              {[
                { label: 'Programado', count: programmed, rate: programmedRate, kind: 'planned' },
                { label: 'Real', count: withProgress, rate: realRate, kind: 'actual' },
              ].map((bar) => {
                return (
                  <div className="followup-bar-row" key={bar.label}>
                    <span className="followup-bar-row__label">{bar.label}</span>
                    <div className="followup-bar-row__track" aria-hidden="true">
                      <span className={`followup-bar-row__fill followup-bar-row__fill--${bar.kind}`} style={{ width: `${bar.rate}%` }} />
                    </div>
                    <strong className="followup-bar-row__value">
                      {percentFormat.format(bar.rate)}%{' '}
                      <small>
                        ({bar.count} de {total})
                      </small>
                    </strong>
                  </div>
                )
              })}
              <p className="followup-meta-chart__rate">
                Real / programado: <strong>{rateLabel(ratio)}</strong>
              </p>
            </section>
          )
        })}
      </div>
    </section>
  )
}

const ALL_FRONT_COLORS = ['#008997', '#fbc809', '#78bcb8', '#e47b50', '#7566a8']

function SemiPie({ counts }: { counts: Record<string, number> }) {
  const items = Object.entries(counts)
  const total = items.reduce((sum, [, count]) => sum + count, 0)
  let offset = 0
  const paths = total
    ? items.map(([front, count], index) => {
        const start = Math.PI - (offset / total) * Math.PI
        offset += count
        const end = Math.PI - (offset / total) * Math.PI
        const startPoint = [100 + 82 * Math.cos(start), 100 - 82 * Math.sin(start)]
        const endPoint = [100 + 82 * Math.cos(end), 100 - 82 * Math.sin(end)]
        return {
          front,
          count,
          color: ALL_FRONT_COLORS[index % ALL_FRONT_COLORS.length],
          path: `M 100 100 L ${startPoint[0]} ${startPoint[1]} A 82 82 0 0 1 ${endPoint[0]} ${endPoint[1]} Z`,
        }
      })
    : []

  return (
    <div className="followup-semi-pie" aria-label="Distribución de metas entre los cinco frentes temáticos">
      <svg viewBox="0 0 200 108" role="img" aria-hidden="true">
        {paths.map((item) => (
          <path key={item.front} d={item.path} fill={item.color} stroke="#fffdf8" strokeWidth="1.5" />
        ))}
      </svg>
      <div className="followup-semi-pie__legend">
        {paths.map((item) => (
          <span key={item.front}>
            <i style={{ backgroundColor: item.color }} aria-hidden="true" />
            <span>{item.front}</span>
            <strong>{item.count}</strong>
          </span>
        ))}
      </div>
    </div>
  )
}

function GeneralData({ records, allFrontCounts }: { records: FollowupRecord[]; allFrontCounts: Record<string, number> }) {
  const summary = calculateMunicipalitySummary(records)
  const percentFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
  const threeFrontTotal = records.length
  const total = Object.values(allFrontCounts).reduce((sum, count) => sum + count, 0)

  const yearStats = (year: FollowupYear) => {
    const programmed = records.filter(
      (record) => hasNumber(record.years[year].materialProgrammed) && record.years[year].materialProgrammed.value > 0,
    ).length
    const withProgress = records.filter(
      (record) => hasNumber(record.years[year].materialActual) && record.years[year].materialActual.value > 0,
    ).length
    return { programmed, withProgress }
  }

  return (
    <section className="followup-meta-chart followup-general-data" aria-labelledby="followup-general-data-title">
      <div className="followup-meta-chart__heading">
        <div>
          <span className="followup-eyebrow">Resumen municipal</span>
          <h3 id="followup-general-data-title">Datos generales</h3>
        </div>
        <p>
          Los porcentajes se calculan sobre las {threeFrontTotal.toLocaleString('es-CO')} metas de los tres frentes priorizados; el total
          incluye los cinco frentes.
        </p>
      </div>
      <div className="followup-general-data__years">
        {(['2024', '2025'] as FollowupYear[]).map((year) => {
          const stats = yearStats(year)
          return (
            <section className="followup-general-data__year" key={year} aria-label={`Datos generales ${year}`}>
              <h4>{year}</h4>
              <p>
                <span>Metas programadas</span>
                <strong>{percentFormat.format(threeFrontTotal ? (stats.programmed / threeFrontTotal) * 100 : 0)}%</strong>
                <small>
                  {stats.programmed} de {threeFrontTotal}
                </small>
              </p>
              <p>
                <span>Metas con avance</span>
                <strong>{percentFormat.format(threeFrontTotal ? (stats.withProgress / threeFrontTotal) * 100 : 0)}%</strong>
                <small>
                  {stats.withProgress} de {threeFrontTotal}
                </small>
              </p>
            </section>
          )
        })}
      </div>
      <div className="followup-general-data__average">
        <span>Porcentaje de avance promedio del municipio</span>
        <strong>{summary.averageProgress === null ? 'Sin dato' : `${percentFormat.format(summary.averageProgress)}%`}</strong>
      </div>
      <div className="followup-municipality-dashboard" aria-label="Indicadores generales del municipio">
        <div>
          <span>Total de metas</span>
          <strong>{total}</strong>
        </div>
        <div>
          <span>Metas en los tres frentes</span>
          <strong>{threeFrontTotal}</strong>
        </div>
        <div>
          <span>No programadas 2024</span>
          <strong>{summary.notProgrammed['2024']}</strong>
        </div>
        <div>
          <span>No programadas 2025</span>
          <strong>{summary.notProgrammed['2025']}</strong>
        </div>
        <div>
          <span>Sin avance 2024</span>
          <strong>{summary.withoutProgress['2024']}</strong>
        </div>
        <div>
          <span>Sin avance 2025</span>
          <strong>{summary.withoutProgress['2025']}</strong>
        </div>
        <div>
          <span>Sin ejecución presupuestal</span>
          <strong>{summary.withoutBudgetExecution}</strong>
        </div>
        <div>
          <span>Sin asignación presupuestal</span>
          <strong>{summary.withoutBudgetAllocation}</strong>
        </div>
      </div>
      <div className="followup-general-distribution">
        <div>
          <strong>Distribución por frente temático</strong>
          <small>Las cinco categorías del plan</small>
        </div>
        <SemiPie counts={allFrontCounts} />
      </div>
    </section>
  )
}

function AnnualMaterialCell({ record, year }: { record: FollowupRecord; year: FollowupYear }) {
  const annual = record.years[year]
  const ratio = annual.materialRateSource.value
  return (
    <div className="followup-table-cell">
      <span>Programado: {valueLabel(annual.materialProgrammed, formatNumber)}</span>
      <span>Real: {valueLabel(annual.materialActual, formatNumber)}</span>
      <strong>Porcentaje de avance: {rateLabel(ratio)}</strong>
    </div>
  )
}

function AnnualBudgetCell({ record, year }: { record: FollowupRecord; year: FollowupYear }) {
  const annual = record.years[year]
  const ratio = calculateBudgetMetaPercent(annual.budgetProgrammed, annual.budgetExecuted)
  const budgetUnavailable = annual.budgetProgrammed.value === null && annual.budgetExecuted.value === null

  if (budgetUnavailable) {
    return <div className="followup-table-cell">Los datos de Presupuesto no están disponibles en este momento.</div>
  }

  return (
    <div className="followup-table-cell">
      <span>Programado: {valueLabel(annual.budgetProgrammed, (value) => currencyFormat.format(value))}</span>
      <span>Ejecutado: {valueLabel(annual.budgetExecuted, (value) => currencyFormat.format(value))}</span>
      <strong>Ejecución: {rateLabel(ratio)}</strong>
    </div>
  )
}

function CumulativeCell({ record }: { record: FollowupRecord }) {
  const progress = record.cumulativeProgress
  const target = record.fourYearTarget
  const percentage = calculateCumulativePercent(progress, target)
  const status = completionState(progress, target)
  const traffic = trafficState(percentage)
  return (
    <div className="followup-table-cell followup-table-cell--cumulative">
      <span>Avance: {valueLabel(progress, formatNumber)}</span>
      <span>Meta: {valueLabel(target, formatNumber)}</span>
      <strong>Acumulado: {rateLabel(percentage)}</strong>
      <span
        className={`followup-traffic-light followup-traffic-light--${traffic}`}
        role="img"
        aria-label={`Semáforo de avance: ${traffic}`}
      >
        <span aria-hidden="true" />
        {traffic === 'missing' ? 'Sin dato' : traffic === 'red' ? 'Bajo' : traffic === 'yellow' ? 'Medio' : 'Alto'}
      </span>
      <em className={`followup-status followup-status--${status}`}>{completionLabels[status]}</em>
    </div>
  )
}

export function MunicipalityPlanDetail({ municipality, records, allFrontCounts, cutoffDate, onBack }: Props) {
  const [front, setFront] = useState<StudyFront | 'all'>('all')
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(40)

  const frontRecords = useMemo(() => records.filter((record) => front === 'all' || record.front === front), [front, records])
  const normalizedQuery = query.trim().toLocaleLowerCase('es-CO')
  const visibleRecords = useMemo(
    () =>
      frontRecords.filter(
        (record) =>
          !normalizedQuery ||
          [record.metaNumber, record.product, record.indicator, record.front].some((value) =>
            value?.toLocaleLowerCase('es-CO').includes(normalizedQuery),
          ),
      ),
    [frontRecords, normalizedQuery],
  )
  useEffect(() => setVisibleCount(40), [front, query])

  return (
    <section id="followup-detail" className="followup-detail" aria-labelledby="followup-detail-title">
      <button type="button" className="followup-back-button" onClick={onBack}>
        <span aria-hidden="true">←</span> Volver al mapa
      </button>
      <header className="followup-detail__header">
        <div>
          <span className="followup-eyebrow">Detalle municipal · Plan 2024–2027</span>
          <h2 id="followup-detail-title">{municipality.nombre}</h2>
          <p>
            Categoría {municipality.categoria} · Grupo {municipality.grupo} · {records.length.toLocaleString('es-CO')} metas en los tres
            frentes priorizados
          </p>
        </div>
        <div className="followup-detail__cutoff">
          <span>Fecha de corte de la fuente</span>
          <strong>{cutoffDate ?? 'Sin dato'}</strong>
        </div>
      </header>

      {records.length ? (
        <MetaComparison records={records} />
      ) : (
        <div className="followup-empty">Este municipio no tiene metas disponibles en la fuente seleccionada.</div>
      )}
      <GeneralData records={records} allFrontCounts={allFrontCounts} />

      <section className="followup-meta-table" aria-labelledby="followup-meta-table-title">
        <div className="followup-meta-table__heading">
          <div>
            <span className="followup-eyebrow">Exploración detallada</span>
            <h3 id="followup-meta-table-title">Metas por frente temático</h3>
          </div>
          <p>
            Una ejecución sin reporte se muestra como 0. Cuando no existe información presupuestal, se muestra el aviso correspondiente.
          </p>
        </div>
        <div className="followup-detail-filters">
          <label>
            Frente temático
            <select value={front} onChange={(event) => setFront(event.target.value as StudyFront | 'all')}>
              <option value="all">Los tres frentes priorizados</option>
              {STUDY_FRONTS.map((studyFront) => (
                <option value={studyFront} key={studyFront}>
                  {studyFront}
                </option>
              ))}
            </select>
          </label>
          <label>
            Buscar meta o indicador
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Escribe una palabra o número"
            />
          </label>
          <span aria-live="polite">{visibleRecords.length.toLocaleString('es-CO')} metas encontradas</span>
        </div>
        {visibleRecords.length ? (
          <div className="followup-table-scroll" role="region" aria-label="Tabla desplazable de metas municipales" tabIndex={0}>
            <table className="followup-data-table">
              <caption>Metas de {municipality.nombre} — valores originales por meta</caption>
              <thead>
                <tr>
                  <th scope="col">Meta e indicador</th>
                  <th scope="col">Frente temático</th>
                  <th scope="col">Avance total y porcentaje</th>
                  <th scope="col">Avance material 2024</th>
                  <th scope="col">Avance material 2025</th>
                  <th scope="col">Presupuesto 2024</th>
                  <th scope="col">Presupuesto 2025</th>
                </tr>
              </thead>
              <tbody>
                {visibleRecords.slice(0, visibleCount).map((record) => (
                  <tr key={record.id}>
                    <th scope="row">
                      <strong>Meta {record.metaNumber ?? `fila ${record.excelRow}`}</strong>
                      <span>{record.product || 'Meta de producto sin descripción'}</span>
                      {record.indicator && <small>Indicador: {record.indicator}</small>}
                    </th>
                    <td>{record.front}</td>
                    <td>
                      <CumulativeCell record={record} />
                    </td>
                    <td>
                      <AnnualMaterialCell record={record} year="2024" />
                    </td>
                    <td>
                      <AnnualMaterialCell record={record} year="2025" />
                    </td>
                    <td>
                      <AnnualBudgetCell record={record} year="2024" />
                    </td>
                    <td>
                      <AnnualBudgetCell record={record} year="2025" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="followup-empty">No hay metas que coincidan con estos filtros.</p>
        )}
        {visibleRecords.length > visibleCount && (
          <button
            type="button"
            className="followup-secondary-button followup-load-more"
            onClick={() => setVisibleCount((count) => count + 40)}
          >
            Cargar las siguientes {Math.min(40, visibleRecords.length - visibleCount)} metas
          </button>
        )}
      </section>
      <p className="followup-detail__method">
        Los porcentajes de metas programadas y con avance se calculan por año sobre el total municipal. El porcentaje de avance promedio usa
        la columna correspondiente del Excel. El avance acumulado usa exclusivamente “Avance de la meta a la fecha” y la ejecución
        presupuestal individual se calcula con los montos disponibles.
      </p>
    </section>
  )
}
