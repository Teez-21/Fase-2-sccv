import { useEffect, useMemo, useState } from 'react'
import {
  calculateAnnualMetaPercent,
  calculateBudgetMetaPercent,
  calculateCumulativePercent,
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
  cutoffDate: string | null
  onBack: () => void
}

function valueLabel(cell: DataCell, formatter: (value: number) => string): string {
  return displayCell(cell, formatter)
}

function rateLabel(value: number | null): string {
  return value === null ? 'No disponible' : `${rateFormat.format(value)}%`
}

function hasNumber(cell: DataCell): cell is DataCell & { value: number } {
  return cell.value !== null && Number.isFinite(cell.value) && cell.state === 'value'
}

function hasAnnualPair(record: FollowupRecord): boolean {
  return (['2024', '2025'] as FollowupYear[]).some(
    (year) => calculateAnnualMetaPercent(record.years[year].materialProgrammed, record.years[year].materialActual) !== null,
  )
}

function MetaComparison({ record }: { record: FollowupRecord }) {
  const values = (['2024', '2025'] as FollowupYear[]).flatMap((year) => {
    const data = record.years[year]
    return [data.materialProgrammed, data.materialActual].filter(hasNumber).map((cell) => cell.value)
  })
  const maximum = Math.max(1, ...values)

  return (
    <section className="followup-meta-chart" aria-labelledby="followup-meta-chart-title">
      <div className="followup-meta-chart__heading">
        <div>
          <span className="followup-eyebrow">Comparación individual</span>
          <h3 id="followup-meta-chart-title">Programado frente a real, sin sumar unidades distintas</h3>
        </div>
        <p>Cada barra pertenece a una meta y conserva su propia unidad. El porcentaje compara solo el par de esa meta.</p>
      </div>
      <div className="followup-meta-chart__selected">
        <span>Meta {record.metaNumber ?? `fila ${record.excelRow}`}</span>
        <strong>{record.product || 'Meta de producto sin descripción'}</strong>
        <small>
          {record.indicator ? `Indicador: ${record.indicator}` : 'Indicador sin dato'}
          {record.unit ? ` · Unidad: ${record.unit}` : ''}
        </small>
      </div>
      <div className="followup-meta-chart__years">
        {(['2024', '2025'] as FollowupYear[]).map((year) => {
          const annual = record.years[year]
          const ratio = calculateAnnualMetaPercent(annual.materialProgrammed, annual.materialActual)
          const bars = [
            { label: 'Programado', cell: annual.materialProgrammed, kind: 'planned' },
            { label: 'Real', cell: annual.materialActual, kind: 'actual' },
          ]
          return (
            <section className="followup-meta-chart__year" key={year} aria-label={`Comparación anual ${year}`}>
              <h4>{year}</h4>
              {bars.map((bar) => {
                const width = hasNumber(bar.cell) ? Math.max(0, Math.min((bar.cell.value / maximum) * 100, 100)) : 0
                return (
                  <div className="followup-bar-row" key={bar.label}>
                    <span className="followup-bar-row__label">{bar.label}</span>
                    <div className="followup-bar-row__track" aria-hidden="true">
                      <span className={`followup-bar-row__fill followup-bar-row__fill--${bar.kind}`} style={{ width: `${width}%` }} />
                    </div>
                    <strong className="followup-bar-row__value">
                      {valueLabel(bar.cell, formatNumber)}
                      {record.unit ? ` ${record.unit}` : ''}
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

function AnnualMaterialCell({ record, year }: { record: FollowupRecord; year: FollowupYear }) {
  const annual = record.years[year]
  const ratio = calculateAnnualMetaPercent(annual.materialProgrammed, annual.materialActual)
  return (
    <div className="followup-table-cell">
      <span>
        Programado: {valueLabel(annual.materialProgrammed, formatNumber)}
        {record.unit ? ` ${record.unit}` : ''}
      </span>
      <span>
        Real: {valueLabel(annual.materialActual, formatNumber)}
        {record.unit ? ` ${record.unit}` : ''}
      </span>
      <strong>Real / programado: {rateLabel(ratio)}</strong>
    </div>
  )
}

function AnnualBudgetCell({ record, year }: { record: FollowupRecord; year: FollowupYear }) {
  const annual = record.years[year]
  const ratio = calculateBudgetMetaPercent(annual.budgetProgrammed, annual.budgetExecuted)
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
  return (
    <div className="followup-table-cell followup-table-cell--cumulative">
      <span>
        Avance: {valueLabel(progress, formatNumber)}
        {record.unit ? ` ${record.unit}` : ''}
      </span>
      <span>
        Meta: {valueLabel(target, formatNumber)}
        {record.unit ? ` ${record.unit}` : ''}
      </span>
      <strong>Acumulado: {rateLabel(percentage)}</strong>
      <em className={`followup-status followup-status--${status}`}>{completionLabels[status]}</em>
    </div>
  )
}

export function MunicipalityPlanDetail({ municipality, records, cutoffDate, onBack }: Props) {
  const [front, setFront] = useState<StudyFront | 'all'>('all')
  const [query, setQuery] = useState('')
  const [chartRecordId, setChartRecordId] = useState<string | null>(null)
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
  const chartRecord =
    frontRecords.find((record) => record.id === chartRecordId) ?? frontRecords.find(hasAnnualPair) ?? frontRecords[0] ?? null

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

      {chartRecord ? (
        <>
          <MetaComparison record={chartRecord} />
          <div className="followup-chart-picker" aria-label="Elegir una meta para comparar">
            <span>Explora otra meta:</span>
            {frontRecords.slice(0, Math.max(visibleCount, 40)).map((record) => (
              <button
                type="button"
                className={chartRecord.id === record.id ? 'is-selected' : ''}
                key={record.id}
                onClick={() => setChartRecordId(record.id)}
                aria-pressed={chartRecord.id === record.id}
              >
                {record.metaNumber ?? `Fila ${record.excelRow}`}
              </button>
            ))}
            {frontRecords.length > Math.max(visibleCount, 40) && (
              <button type="button" className="followup-chart-picker__more" onClick={() => setVisibleCount((count) => count + 40)}>
                Ver más metas
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="followup-empty">Este municipio no tiene metas disponibles en la fuente seleccionada.</div>
      )}

      <section className="followup-meta-table" aria-labelledby="followup-meta-table-title">
        <div className="followup-meta-table__heading">
          <div>
            <span className="followup-eyebrow">Exploración detallada</span>
            <h3 id="followup-meta-table-title">Metas por frente temático</h3>
          </div>
          <p>Los datos faltantes se muestran como “Sin dato”. Un valor 0 se distingue de una celda vacía o de un error de fórmula.</p>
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
                  <th scope="col">Avance material 2024</th>
                  <th scope="col">Avance material 2025</th>
                  <th scope="col">Presupuesto 2024</th>
                  <th scope="col">Presupuesto 2025</th>
                  <th scope="col">Avance acumulado</th>
                  <th scope="col">Gráfica</th>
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
                    <td>
                      <CumulativeCell record={record} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="followup-table-chart-button"
                        aria-pressed={chartRecord?.id === record.id}
                        onClick={() => setChartRecordId(record.id)}
                      >
                        {chartRecord?.id === record.id ? 'Seleccionada' : 'Ver gráfica'}
                      </button>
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
        Avance anual individual = real ÷ programado × 100. El avance acumulado usa exclusivamente “Avance de la meta a la fecha”; no se
        reconstruye con los años. La ejecución presupuestal individual se calcula con los montos disponibles.
      </p>
    </section>
  )
}
