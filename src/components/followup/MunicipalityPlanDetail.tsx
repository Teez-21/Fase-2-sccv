import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  calculateBudgetMetaPercent,
  calculateCumulativePercent,
  calculateMunicipalitySummary,
  calculateRegionalBudget,
  completionState,
  displayCell,
} from '../../lib/followup-metrics'
import { formatNumber } from '../../lib/format'
import { STUDY_FRONTS, type DataCell, type FollowupRecord, type FollowupYear, type StudyFront } from '../../lib/followup-types'
import type { MunicipalityData } from '../../lib/types'

const currencyFormat = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const rateFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
const budgetPerHundredFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
const budgetUnavailableChartMessage = 'Los datos de presupuesto no están disponibles en este momento'
type ChartStyle = CSSProperties & { '--chart-size'?: string }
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

function useScrollReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setIsVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setIsVisible(true)
        observer.disconnect()
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.15 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, isVisible }
}

function MetaComparison({ records }: { records: FollowupRecord[] }) {
  const percentFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
  const total = records.length
  const reveal = useScrollReveal<HTMLElement>()
  return (
    <section
      className={`followup-meta-chart${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby="followup-meta-chart-title"
    >
      <div className="followup-meta-chart__heading">
        <div>
          <span className="followup-eyebrow">Comparación municipal</span>
          <h3 id="followup-meta-chart-title">Metas programadas y con avance</h3>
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
                      <span
                        className={`followup-bar-row__fill followup-bar-row__fill--${bar.kind}`}
                        style={{ '--chart-size': `${bar.rate}%` } as ChartStyle}
                      />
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

const ALL_FRONT_COLORS = ['#69A4D3', '#FB8C09', '#78bcb8', '#e47b50', '#7566a8']

function SemiPie({ counts, ariaLabel }: { counts: Record<string, number>; ariaLabel: string }) {
  const reveal = useScrollReveal<HTMLDivElement>()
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
          percentage: (count / total) * 100,
          labelAngle: (start + end) / 2,
          path: `M 100 100 L ${startPoint[0]} ${startPoint[1]} A 82 82 0 0 1 ${endPoint[0]} ${endPoint[1]} Z`,
        }
      })
    : []

  return (
    <div className={`followup-semi-pie${reveal.isVisible ? ' is-visible' : ''}`} ref={reveal.ref} aria-label={ariaLabel}>
      <svg viewBox="0 0 200 108" role="img" aria-hidden="true">
        {paths.map((item) => (
          <g className="followup-semi-pie__segment" key={item.front} tabIndex={0}>
            <path d={item.path} fill={item.color} stroke="#fffdf8" strokeWidth="1.5">
              <title>{`${item.front}: ${rateFormat.format(item.percentage)}%`}</title>
            </path>
            <text
              className="followup-semi-pie__percentage"
              x={100 + 49 * Math.cos(item.labelAngle)}
              y={100 - 49 * Math.sin(item.labelAngle)}
              textAnchor="middle"
              dominantBaseline="middle"
              style={{ fill: item.color }}
            >
              {rateFormat.format(item.percentage)}%
            </text>
          </g>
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

function countRecordField(records: FollowupRecord[], field: 'strategicLine' | 'responsibleSector') {
  return records.reduce<Record<string, number>>((counts, record) => {
    const value = record[field]?.trim() || 'Sin dato'
    counts[value] = (counts[value] ?? 0) + 1
    return counts
  }, {})
}

function ResponsibleBars({ records }: { records: FollowupRecord[] }) {
  const reveal = useScrollReveal<HTMLElement>()
  const items = Object.entries(countRecordField(records, 'responsibleSector')).sort((a, b) => b[1] - a[1])
  const maximum = Math.max(...items.map(([, count]) => count), 1)
  const colors = ['#69A4D3', '#FB8C09', '#78bcb8', '#e47b50', '#7566a8']
  return (
    <section
      className={`followup-responsible-bars${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby="followup-responsible-bars-title"
    >
      <div className="followup-dashboard-heading">
        <span className="followup-eyebrow">Responsabilidad</span>
        <h4 id="followup-responsible-bars-title">Sector encargado de las metas</h4>
      </div>
      <div className="followup-responsible-bars__list">
        {items.map(([label, count], index) => (
          <div className="followup-responsible-bars__row" key={label}>
            <span title={label}>{label}</span>
            <div className="followup-responsible-bars__track" role="img" aria-label={`${label}: ${count} metas`}>
              <span style={{ '--chart-size': `${(count / maximum) * 100}%`, '--bar-color': colors[index % colors.length] } as ChartStyle} />
            </div>
            <strong>{count}</strong>
          </div>
        ))}
      </div>
    </section>
  )
}

function halfDonutPath(radius: number, progress = 1): string {
  const angle = Math.PI - Math.min(Math.max(progress, 0), 1) * Math.PI
  const x = 100 + radius * Math.cos(angle)
  const y = 100 - radius * Math.sin(angle)
  return `M ${100 - radius} 100 A ${radius} ${radius} 0 0 1 ${x} ${y}`
}

function GoalGauge({ total, threeFrontTotal }: { total: number; threeFrontTotal: number }) {
  const proportion = total ? threeFrontTotal / total : 0
  const reveal = useScrollReveal<HTMLElement>()
  return (
    <section
      className={`followup-goal-gauge${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby="followup-goal-gauge-title"
    >
      <div className="followup-dashboard-heading">
        <span className="followup-eyebrow">Cobertura de metas</span>
        <h4 id="followup-goal-gauge-title">Total y tres frentes</h4>
      </div>
      <svg viewBox="0 0 200 116" role="img" aria-label={`${total} metas totales y ${threeFrontTotal} metas en los tres frentes`}>
        <path
          className="followup-goal-gauge__arc followup-goal-gauge__arc--total"
          d={halfDonutPath(78)}
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset="1"
        >
          <title>Total de metas: 100%</title>
        </path>
        <path
          className="followup-goal-gauge__arc followup-goal-gauge__arc--three-fronts"
          d={halfDonutPath(59, proportion)}
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset="1"
        >
          <title>Metas en los tres frentes: {rateFormat.format(proportion * 100)}%</title>
        </path>
      </svg>
      <div className="followup-goal-gauge__labels">
        <span>
          <i className="followup-goal-gauge__dot followup-goal-gauge__dot--total" aria-hidden="true" />
          <strong>{total}</strong> total de metas
        </span>
        <span>
          <i className="followup-goal-gauge__dot followup-goal-gauge__dot--three-fronts" aria-hidden="true" />
          <strong>{threeFrontTotal}</strong> en los tres frentes
        </span>
      </div>
    </section>
  )
}

function NotProgrammedBars({ total, counts }: { total: number; counts: Record<FollowupYear, number> }) {
  const reveal = useScrollReveal<HTMLElement>()
  return (
    <section
      className={`followup-stacked-bars${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby="followup-not-programmed-title"
    >
      <div className="followup-dashboard-heading">
        <span className="followup-eyebrow">Programación</span>
        <h4 id="followup-not-programmed-title">Metas no programadas</h4>
      </div>
      <p className="followup-dashboard-caption">Cada barra representa el total de metas en los tres frentes.</p>
      <div className="followup-stacked-bars__columns">
        {(['2024', '2025'] as FollowupYear[]).map((year) => {
          const missing = counts[year]
          const remaining = Math.max(total - missing, 0)
          return (
            <div className="followup-stacked-bars__column" key={year}>
              <span className="followup-stacked-bars__year">{year}</span>
              <div
                className="followup-stacked-bars__track"
                role="img"
                aria-label={`${year}: ${missing} metas no programadas de ${total}`}
                title={`${year}: ${total ? rateFormat.format((missing / total) * 100) : 0}% no programadas`}
              >
                <span
                  className="followup-stacked-bars__segment followup-stacked-bars__segment--missing"
                  style={{ '--chart-size': `${total ? (missing / total) * 100 : 0}%` } as ChartStyle}
                />
                <span
                  className="followup-stacked-bars__segment followup-stacked-bars__segment--remaining"
                  style={{ '--chart-size': `${total ? (remaining / total) * 100 : 0}%` } as ChartStyle}
                />
                <span className="followup-stacked-bars__percentage">{total ? rateFormat.format((missing / total) * 100) : 0}%</span>
              </div>
              <strong>{missing}</strong>
            </div>
          )
        })}
      </div>
      <div className="followup-chart-legend">
        <span>
          <i className="followup-chart-legend__swatch followup-chart-legend__swatch--missing" />
          No programadas
        </span>
        <span>
          <i className="followup-chart-legend__swatch followup-chart-legend__swatch--remaining" />
          Programadas o con dato
        </span>
      </div>
    </section>
  )
}

const budgetUnavailableMessage = 'Los datos de presupuesto por meta no están disponibles para este municipio'

function MissingOutcomeBars({
  total,
  summary,
  budgetUnavailable,
}: {
  total: number
  summary: ReturnType<typeof calculateMunicipalitySummary>
  budgetUnavailable: boolean
}) {
  const reveal = useScrollReveal<HTMLElement>()
  const metrics = [
    { key: 'withoutProgress' as const, label: 'Sin avance', className: 'followup-outcome-bars__fill--progress' },
    { key: 'withoutBudgetExecution' as const, label: 'Sin ejecución presupuestal', className: 'followup-outcome-bars__fill--budget' },
  ]
  const displayedMetrics = budgetUnavailable ? metrics.slice(0, 1) : metrics
  return (
    <section
      className={`followup-outcome-bars${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby="followup-outcome-bars-title"
    >
      <div className="followup-dashboard-heading">
        <span className="followup-eyebrow">Resultados</span>
        <h4 id="followup-outcome-bars-title">Metas sin avance y sin ejecución</h4>
      </div>
      {budgetUnavailable && <p className="followup-budget-unavailable-message">{budgetUnavailableMessage}</p>}
      <div className="followup-outcome-bars__legend">
        {displayedMetrics.map((metric) => (
          <span key={metric.key}>
            <i className={`followup-chart-legend__swatch ${metric.className}`} />
            {metric.label}
          </span>
        ))}
      </div>
      <div className="followup-outcome-bars__rows">
        {(['2024', '2025'] as FollowupYear[]).map((year) => (
          <div className="followup-outcome-bars__row" key={year}>
            <strong>{year}</strong>
            {displayedMetrics.map((metric) => {
              const value = metric.key === 'withoutProgress' ? summary.withoutProgress[year] : summary.withoutBudgetExecution
              return (
                <div className="followup-outcome-bars__item" key={metric.key}>
                  <span>{metric.label}</span>
                  <div
                    className="followup-outcome-bars__track"
                    role="img"
                    aria-label={`${year}, ${metric.label}: ${value} de ${total}`}
                    title={`${year}, ${metric.label}: ${total ? rateFormat.format((value / total) * 100) : 0}%`}
                  >
                    <span
                      className={`followup-outcome-bars__fill ${metric.className}`}
                      style={{ '--chart-size': `${total ? (value / total) * 100 : 0}%` } as ChartStyle}
                    />
                    <span className="followup-outcome-bars__percentage">{total ? rateFormat.format((value / total) * 100) : 0}%</span>
                  </div>
                  <b>{value}</b>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </section>
  )
}

function pieSlicePath(cx: number, cy: number, radius: number, startAngle: number, endAngle: number): string {
  const start = ((startAngle - 90) * Math.PI) / 180
  const end = ((endAngle - 90) * Math.PI) / 180
  const startPoint = [cx + radius * Math.cos(start), cy + radius * Math.sin(start)]
  const endPoint = [cx + radius * Math.cos(end), cy + radius * Math.sin(end)]
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return [
    `M ${cx} ${cy}`,
    `L ${startPoint[0]} ${startPoint[1]}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${endPoint[0]} ${endPoint[1]}`,
    'Z',
  ].join(' ')
}

const executedFrontColors = ['#69A4D3', '#FB8C09', '#78bcb8']
const socialSubclassificationColors = ['#69A4D3', '#78bcb8', '#FB8C09', '#d7c58c']

function socialSubclassificationLabel(value: string | null | undefined): string {
  const normalized = (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
  if (normalized === 'salud') return 'Salud'
  if (normalized === 'medio ambiente') return 'Medio ambiente'
  if (normalized === 'cultura') return 'Cultura'
  return 'Otros'
}

function BudgetExecutedPieChart({ records, unavailable }: { records: FollowupRecord[]; unavailable: boolean }) {
  const reveal = useScrollReveal<HTMLElement>()
  if (unavailable) {
    return (
      <section className="followup-budget-chart followup-budget-chart--executed followup-budget-chart--unavailable" aria-live="polite">
        <div className="followup-dashboard-heading">
          <span className="followup-eyebrow">Presupuesto por frente</span>
          <h4>Presupuesto ejecutado por frente temático</h4>
        </div>
        <p className="followup-budget-chart__unavailable-message">{budgetUnavailableChartMessage}</p>
      </section>
    )
  }
  const rows = STUDY_FRONTS.map((front) => ({
    front,
    total: (['2024', '2025'] as FollowupYear[]).reduce(
      (sum, year) =>
        sum +
        records
          .filter((record) => record.front === front)
          .map((record) => record.years[year].budgetExecuted)
          .filter(hasNumber)
          .reduce((yearSum, cell) => yearSum + cell.value, 0),
      0,
    ),
  }))
  const total = rows.reduce((sum, row) => sum + row.total, 0)
  let angle = 0
  const slices = rows.map((row, index) => {
    const sweep = total > 0 ? (row.total / total) * 360 : 0
    const slice = { ...row, startAngle: angle, endAngle: angle + sweep, color: executedFrontColors[index] }
    angle += sweep
    return slice
  })
  const policySlice = slices.find((slice) => slice.front === 'Políticas Sociales')
  const socialRows = ['Salud', 'Medio ambiente', 'Cultura', 'Otros'].map((label) => ({
    label,
    total: (['2024', '2025'] as FollowupYear[]).reduce(
      (sum, year) =>
        sum +
        records
          .filter(
            (record) => record.front === 'Políticas Sociales' && socialSubclassificationLabel(record.socialSubclassification) === label,
          )
          .map((record) => record.years[year].budgetExecuted)
          .filter(hasNumber)
          .reduce((yearSum, cell) => yearSum + cell.value, 0),
      0,
    ),
  }))
  const socialTotal = socialRows.reduce((sum, row) => sum + row.total, 0)
  let socialAngle = 0
  const socialSlices = socialRows.map((row, index) => {
    const sweep = socialTotal > 0 ? (row.total / socialTotal) * 360 : 0
    const slice = { ...row, startAngle: socialAngle, endAngle: socialAngle + sweep, color: socialSubclassificationColors[index] }
    socialAngle += sweep
    return slice
  })
  return (
    <section
      className={`followup-budget-chart followup-budget-chart--executed followup-budget-pie${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby="followup-budget-chart-executed-title"
    >
      <div className="followup-dashboard-heading">
        <span className="followup-eyebrow">Presupuesto por frente</span>
        <h4 id="followup-budget-chart-executed-title">Presupuesto ejecutado por frente temático</h4>
      </div>
      <div className="followup-budget-pie__layout">
        <div className="followup-budget-pie__chart">
          <svg viewBox="0 0 220 220" role="img" aria-label="Distribución del presupuesto ejecutado por frente temático en 2024 y 2025">
            <title>Distribución del presupuesto ejecutado por frente temático en 2024 y 2025</title>
            {slices.map((slice) => (
              <path
                key={slice.front}
                className="followup-budget-pie__slice"
                d={pieSlicePath(110, 110, 88, slice.startAngle, slice.endAngle)}
                fill={slice.color}
                tabIndex={0}
                role="img"
                aria-label={`${slice.front}: ${currencyFormat.format(slice.total)}`}
              >
                <title>{`${slice.front}: ${currencyFormat.format(slice.total)}`}</title>
              </path>
            ))}
            <circle cx="110" cy="110" r="42" fill="#fbfcfa" />
            <text x="110" y="106" textAnchor="middle" className="followup-budget-pie__total-label">
              Total ejecutado
            </text>
            <text x="110" y="123" textAnchor="middle" className="followup-budget-pie__total-value">
              {currencyFormat.format(total)}
            </text>
          </svg>
          <p className="followup-dashboard-caption">Acumulado de presupuesto ejecutado en 2024 y 2025.</p>
        </div>
        <div className="followup-budget-pie__detail" aria-live="polite">
          <div className="followup-dashboard-heading">
            <span className="followup-eyebrow">Desglose conectado</span>
            <h5>Políticas Sociales</h5>
          </div>
          <div className="followup-budget-pie__placeholder">
            <span className="followup-budget-pie__connector" aria-hidden="true" />
            <svg viewBox="0 0 150 150" role="img" aria-label="Desglose del presupuesto ejecutado de Políticas Sociales">
              <title>Desglose del presupuesto ejecutado de Políticas Sociales</title>
              {socialSlices.map((slice) => (
                <path
                  key={slice.label}
                  className="followup-budget-pie__slice"
                  d={pieSlicePath(75, 75, 58, slice.startAngle, slice.endAngle)}
                  fill={slice.color}
                  tabIndex={0}
                  role="img"
                  aria-label={`${slice.label}: ${currencyFormat.format(slice.total)}`}
                >
                  <title>{`${slice.label}: ${currencyFormat.format(slice.total)}`}</title>
                </path>
              ))}
              <circle cx="75" cy="75" r="25" fill="#fffefa" />
            </svg>
          </div>
          <div className="followup-budget-pie__sublegend" aria-label="Desglose de Políticas Sociales">
            {socialSlices.map((slice) => (
              <span key={slice.label}>
                <i style={{ background: slice.color }} aria-hidden="true" />
                {slice.label}: {currencyFormat.format(slice.total)}
              </span>
            ))}
          </div>
          {policySlice ? <strong>{currencyFormat.format(policySlice.total)} ejecutado</strong> : null}
        </div>
      </div>
      <div className="followup-budget-chart__legend" aria-label="Categorías del presupuesto ejecutado">
        {slices.map((slice) => (
          <span key={slice.front}>
            <i
              className="followup-budget-chart__legend-swatch followup-budget-chart__legend-swatch--pie"
              style={{ background: slice.color }}
              aria-hidden="true"
            />
            {slice.front}
          </span>
        ))}
      </div>
    </section>
  )
}

function BudgetByFrontChart({ records, unavailable }: { records: FollowupRecord[]; unavailable: boolean }) {
  const reveal = useScrollReveal<HTMLElement>()
  if (unavailable) {
    return (
      <section className="followup-budget-chart followup-budget-chart--programmed followup-budget-chart--unavailable" aria-live="polite">
        <div className="followup-dashboard-heading">
          <span className="followup-eyebrow">Presupuesto por frente</span>
          <h4>Presupuesto programado por frente temático</h4>
        </div>
        <p className="followup-budget-chart__unavailable-message">{budgetUnavailableChartMessage}</p>
      </section>
    )
  }
  const values = (['2024', '2025'] as FollowupYear[]).map((year) => {
    const rows = STUDY_FRONTS.map((front) => {
      const frontRecords = records.filter((record) => record.front === front)
      const cells = frontRecords.map((record) => record.years[year].budgetProgrammed).filter(hasNumber)
      const total = cells.reduce((sum, cell) => sum + cell.value, 0)
      return { front, total, count: frontRecords.length, average: frontRecords.length ? total / frontRecords.length : null }
    })
    const maximum = Math.max(...rows.map((row) => row.total), 1)
    return { year, rows, maximum }
  })
  const averageMaximum = Math.max(...values.flatMap((year) => year.rows.map((row) => row.average ?? 0)), 1)
  return (
    <section
      className={`followup-budget-chart followup-budget-chart--programmed${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby="followup-budget-chart-programmed-title"
    >
      <div className="followup-dashboard-heading">
        <span className="followup-eyebrow">Presupuesto por frente</span>
        <h4 id="followup-budget-chart-programmed-title">Presupuesto programado por frente temático</h4>
      </div>
      <div className="followup-budget-chart__years">
        {values.map(({ year, rows, maximum }) => (
          <div className="followup-budget-chart__year" key={year}>
            <strong>{year}</strong>
            <div className="followup-budget-chart__plot">
              {rows.map((row, index) => (
                <div className="followup-budget-chart__bar-column" key={row.front}>
                  <div className="followup-budget-chart__bar-track" title={`${row.front}: ${currencyFormat.format(row.total)}`}>
                    <span
                      className="followup-budget-chart__bar"
                      style={{ '--chart-size': `${(row.total / maximum) * 100}%`, '--bar-delay': `${index * 90}ms` } as ChartStyle}
                    />
                  </div>
                  <span className="followup-budget-chart__bar-value">{currencyFormat.format(row.total)}</span>
                  <span className="followup-budget-chart__bar-label">{row.front}</span>
                </div>
              ))}
              <svg className="followup-budget-chart__average-line" viewBox="0 0 300 140" preserveAspectRatio="none" role="img">
                <title>{`Promedio de presupuesto programado por meta en ${year}`}</title>
                <polyline
                  points={rows.map((row, index) => `${50 + index * 100},${135 - ((row.average ?? 0) / averageMaximum) * 120}`).join(' ')}
                />
                {rows.map((row, index) => {
                  const x = 50 + index * 100
                  const y = 135 - ((row.average ?? 0) / averageMaximum) * 120
                  const tooltipX = Math.min(Math.max(x, 72), 228)
                  return (
                    <g className="followup-budget-chart__average-point-group" key={row.front}>
                      <circle
                        className="followup-budget-chart__average-point"
                        cx={x}
                        cy={y}
                        r="4"
                        tabIndex={0}
                        role="img"
                        aria-label={`${row.front}: promedio ${currencyFormat.format(row.average ?? 0)} por meta`}
                      >
                        <title>{`${row.front}: promedio ${currencyFormat.format(row.average ?? 0)} por meta`}</title>
                      </circle>
                      <g className="followup-budget-chart__average-tooltip" aria-hidden="true">
                        <rect x={tooltipX - 70} y={Math.max(3, y - 44)} width="140" height="36" rx="7" />
                        <text x={tooltipX} y={Math.max(17, y - 26)} textAnchor="middle">
                          Promedio por meta
                        </text>
                        <text
                          className="followup-budget-chart__average-tooltip-value"
                          x={tooltipX}
                          y={Math.max(31, y - 10)}
                          textAnchor="middle"
                        >
                          {currencyFormat.format(row.average ?? 0)}
                        </text>
                      </g>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>
        ))}
      </div>
      <div className="followup-budget-chart__legend" aria-label="Leyenda de las gráficas de presupuesto">
        <span>
          <i className="followup-budget-chart__legend-swatch followup-budget-chart__legend-swatch--average" aria-hidden="true" />
          Promedio de inversión por meta
        </span>
        <span>
          <i className="followup-budget-chart__legend-swatch followup-budget-chart__legend-swatch--total" aria-hidden="true" />
          Inversión total por frente
        </span>
      </div>
      <div className="followup-budget-chart__axis-labels" aria-label="Escalas de la gráfica">
        <span>Eje de barras: total de inversión por frente</span>
        <span>Eje de línea: promedio de inversión por meta</span>
      </div>
      <p className="followup-dashboard-caption">
        La línea amarilla muestra el promedio de presupuesto programado por meta en cada frente; sus puntos permiten comparar dónde se
        programa más y menos en promedio.
      </p>
    </section>
  )
}
function GeneralData({ records, allFrontCounts }: { records: FollowupRecord[]; allFrontCounts: Record<string, number> }) {
  return (
    <section className="followup-meta-chart followup-general-data" aria-labelledby="followup-general-data-title">
      <div className="followup-meta-chart__heading">
        <div>
          <span className="followup-eyebrow">Resumen municipal</span>
          <h3 id="followup-general-data-title">Datos generales</h3>
        </div>
        <p>Distribución de las metas por frente temático, línea estratégica y sector encargado.</p>
      </div>
      <div className="followup-general-data__visuals followup-general-data__visuals--overview">
        <div className="followup-general-distribution">
          <div className="followup-dashboard-heading">
            <span className="followup-eyebrow">Distribución</span>
            <h4>Por frente temático</h4>
          </div>
          <SemiPie counts={allFrontCounts} ariaLabel="Distribución de metas entre los cinco frentes temáticos" />
        </div>
        <div className="followup-general-distribution">
          <div className="followup-dashboard-heading">
            <span className="followup-eyebrow">Planeación estratégica</span>
            <h4>Líneas estratégicas</h4>
          </div>
          <SemiPie counts={countRecordField(records, 'strategicLine')} ariaLabel="Distribución de metas por línea estratégica" />
        </div>
        <ResponsibleBars records={records} />
      </div>
    </section>
  )
}

function ProgressData({ records, allFrontCounts }: { records: FollowupRecord[]; allFrontCounts: Record<string, number> }) {
  const summary = calculateMunicipalitySummary(records)
  const percentFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
  const threeFrontTotal = records.length
  const total = Object.values(allFrontCounts).reduce((sum, count) => sum + count, 0)
  const budgetUnavailable = records.length > 0 && summary.withoutBudgetAllocation === records.length

  return (
    <section className="followup-meta-chart followup-progress-data" aria-labelledby="followup-progress-data-title">
      <div className="followup-meta-chart__heading">
        <div>
          <span className="followup-eyebrow">Seguimiento municipal</span>
          <h3 id="followup-progress-data-title">Avance de las Metas</h3>
        </div>
        <p>Programación, resultados y presupuesto de las metas de los tres frentes priorizados.</p>
      </div>
      <MetaComparison records={records} />
      <div className="followup-general-data__visuals">
        <NotProgrammedBars total={threeFrontTotal} counts={summary.notProgrammed} />
        <MissingOutcomeBars total={threeFrontTotal} summary={summary} budgetUnavailable={budgetUnavailable} />
        <GoalGauge total={total} threeFrontTotal={threeFrontTotal} />
        <BudgetExecutedPieChart records={records} unavailable={budgetUnavailable} />
        <BudgetByFrontChart records={records} unavailable={budgetUnavailable} />
      </div>
      <div className="followup-general-data__supporting-metrics">
        <div className="followup-general-data__average">
          <span>Porcentaje de avance promedio del municipio</span>
          <strong>{summary.averageProgress === null ? 'Sin dato' : `${percentFormat.format(summary.averageProgress)}%`}</strong>
        </div>
        <div className="followup-general-data__allocation">
          <span>Sin asignación presupuestal</span>
          {budgetUnavailable ? (
            <strong className="followup-budget-unavailable-message">{budgetUnavailableMessage}</strong>
          ) : (
            <strong>{summary.withoutBudgetAllocation}</strong>
          )}
        </div>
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

function AnnualBudgetCell({
  record,
  year,
  municipalityBudgetUnavailable,
}: {
  record: FollowupRecord
  year: FollowupYear
  municipalityBudgetUnavailable: boolean
}) {
  const annual = record.years[year]
  const ratio = calculateBudgetMetaPercent(annual.budgetProgrammed, annual.budgetExecuted)
  const budgetUnavailable = annual.budgetProgrammed.value === null

  if (municipalityBudgetUnavailable) {
    return <div className="followup-table-cell followup-budget-unavailable-message">Dato no disponible</div>
  }

  if (budgetUnavailable) {
    return <div className="followup-table-cell followup-budget-unavailable-message">{budgetUnavailableMessage}</div>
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
  const municipalityBudgetUnavailable =
    records.length > 0 && calculateMunicipalitySummary(records).withoutBudgetAllocation === records.length
  const budgetExecution = useMemo(() => {
    const totals = (['2024', '2025'] as FollowupYear[]).map((year) => calculateRegionalBudget(records, year))
    const programmedTotal = totals.reduce((sum, metric) => sum + metric.programmedTotal, 0)
    const executedTotal = totals.reduce((sum, metric) => sum + metric.executedTotal, 0)
    return programmedTotal > 0 ? (executedTotal / programmedTotal) * 100 : null
  }, [records])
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
          <p className="followup-detail__fronts-note">
            Las metas se clasificaron en cinco frentes temáticos: Seguridad y Convivencia Ciudadana, Políticas Sociales, Desarrollo
            Económico y Empleo, Movilidad y Seguridad Vial, y Servicios Públicos y Vivienda. Esta revisión presenta únicamente los tres
            primeros, priorizados por la ciudadanía según la Encuesta de Percepción Ciudadana de Sabana Centro Cómo Vamos.
          </p>
        </div>
        <div className="followup-detail__header-side">
          <div className="followup-detail__cutoff">
            <span>Fecha de corte de la fuente</span>
            <strong>{cutoffDate ?? 'Sin dato'}</strong>
          </div>
          <div className="followup-detail__budget-headline" aria-label="Ejecución presupuestal municipal agregada de 2024 y 2025">
            <span className="followup-eyebrow">Ejecución presupuestal · 2024–2025</span>
            <p>Por cada 100 pesos programados, mi alcalde invirtió:</p>
            <strong className="followup-detail__budget-headline-value">
              {budgetExecution === null ? 'No disponible' : `$${budgetPerHundredFormat.format(budgetExecution)}`}
            </strong>
            <small>Ejecutado total ÷ programado total × 100</small>
          </div>
        </div>
      </header>

      <GeneralData records={records} allFrontCounts={allFrontCounts} />
      {records.length ? (
        <ProgressData records={records} allFrontCounts={allFrontCounts} />
      ) : (
        <div className="followup-empty">Este municipio no tiene metas disponibles en la fuente seleccionada.</div>
      )}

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
                      <AnnualBudgetCell record={record} year="2024" municipalityBudgetUnavailable={municipalityBudgetUnavailable} />
                    </td>
                    <td>
                      <AnnualBudgetCell record={record} year="2025" municipalityBudgetUnavailable={municipalityBudgetUnavailable} />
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
