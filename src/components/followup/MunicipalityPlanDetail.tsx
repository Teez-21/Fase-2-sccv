import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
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
  showDashboard?: boolean
  onExplore?: () => void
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
const socialSubclassificationColors = ['#69A4D3', '#78bcb8', '#FB8C09', '#d7c58c', '#7566a8', '#e47b50', '#4e9f9a', '#b06f9c']

function socialSubclassificationLabel(value: string | null | undefined): string {
  return value?.trim() || 'Sin dato'
}

const budgetMillionsFormat = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function budgetMillionsLabel(value: number): string {
  return budgetMillionsFormat.format(value / 1_000_000)
}

function BudgetFrontPieChart({ records, unavailable, year }: { records: FollowupRecord[]; unavailable: boolean; year: FollowupYear }) {
  const reveal = useScrollReveal<HTMLElement>()
  const layoutRef = useRef<HTMLDivElement>(null)
  const chartSvgRef = useRef<SVGSVGElement>(null)
  const detailSvgRef = useRef<SVGSVGElement>(null)
  const [connectorPoints, setConnectorPoints] = useState<Array<{
    source: { x: number; y: number }
    target: { x: number; y: number }
  }> | null>(null)
  const [hoveredSlice, setHoveredSlice] = useState<{ label: string; value: number; chart: 'main' | 'detail' } | null>(null)
  const kind = 'executed'
  const title = `Presupuesto ejecutado por frente temático · ${year}`
  const verb = 'ejecutado'
  const field = 'budgetExecuted'

  useLayoutEffect(() => {
    const updateConnectors = () => {
      const layout = layoutRef.current?.getBoundingClientRect()
      const chart = chartSvgRef.current?.getBoundingClientRect()
      const detail = detailSvgRef.current?.getBoundingClientRect()
      if (!layout || !chart || !detail || !layout.width || !layout.height) {
        setConnectorPoints(null)
        return
      }
      const circlePoint = (box: DOMRect, radiusRatio: number, degree: number) => {
        const radians = ((degree - 180) * Math.PI) / 180
        const radius = Math.min(box.width, box.height) * radiusRatio
        return {
          x: box.left + box.width / 2 + Math.cos(radians) * radius,
          y: box.top + box.height / 2 + Math.sin(radians) * radius,
        }
      }
      const toLocal = (point: { x: number; y: number }) => ({
        x: ((point.x - layout.left) / layout.width) * 100,
        y: ((point.y - layout.top) / layout.height) * 100,
      })
      setConnectorPoints(
        [90, 270].map((degree) => ({
          source: toLocal(circlePoint(chart, 88 / 220, degree)),
          target: toLocal(circlePoint(detail, 58 / 150, degree)),
        })),
      )
    }
    updateConnectors()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateConnectors) : null
    if (observer) {
      if (layoutRef.current) observer.observe(layoutRef.current)
      if (chartSvgRef.current) observer.observe(chartSvgRef.current)
      if (detailSvgRef.current) observer.observe(detailSvgRef.current)
    }
    window.addEventListener('resize', updateConnectors)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', updateConnectors)
    }
  }, [kind, unavailable])

  if (unavailable) {
    return (
      <section className={`followup-budget-chart followup-budget-chart--${kind}`} aria-live="polite">
        <div className="followup-dashboard-heading">
          <span className="followup-eyebrow">Presupuesto por frente</span>
          <h4>{title}</h4>
        </div>
        <p className="followup-budget-chart__unavailable-message">{budgetUnavailableChartMessage}</p>
      </section>
    )
  }

  const budgetValue = (record: FollowupRecord, year: FollowupYear): number => {
    const cell = record.years[year][field]
    return hasNumber(cell) ? cell.value : 0
  }
  const totalForRecords = (frontRecords: FollowupRecord[]): number =>
    frontRecords.reduce((sum, record) => sum + budgetValue(record, year), 0)
  const rows = STUDY_FRONTS.map((front) => ({
    front,
    total: totalForRecords(records.filter((record) => record.front === front)),
  }))
  const total = rows.reduce((sum, row) => sum + row.total, 0)
  let angle = 0
  const rawSlices = rows.map((row, index) => {
    const sweep = total > 0 ? (row.total / total) * 360 : 0
    const slice = { ...row, startAngle: angle, endAngle: angle + sweep, color: executedFrontColors[index] }
    angle += sweep
    return slice
  })
  const rawPolicySlice = rawSlices.find((slice) => slice.front === 'Políticas Sociales')
  const policyRotation = rawPolicySlice ? 90 - (rawPolicySlice.startAngle + rawPolicySlice.endAngle) / 2 : 0
  const slices = rawSlices.map((slice) => ({
    ...slice,
    startAngle: slice.startAngle + policyRotation,
    endAngle: slice.endAngle + policyRotation,
  }))
  const policySlice = slices.find((slice) => slice.front === 'Políticas Sociales')
  const socialLabels = Array.from(
    new Set(
      records
        .filter((record) => record.front === 'Políticas Sociales')
        .map((record) => socialSubclassificationLabel(record.socialSubclassification)),
    ),
  ).sort((a, b) => a.localeCompare(b, 'es'))
  const socialRows = socialLabels.map((label) => ({
    label,
    total: totalForRecords(
      records.filter(
        (record) => record.front === 'Políticas Sociales' && socialSubclassificationLabel(record.socialSubclassification) === label,
      ),
    ),
  }))
  const socialTotal = socialRows.reduce((sum, row) => sum + row.total, 0)
  let socialAngle = 0
  const socialSlices = socialRows.map((row, index) => {
    const sweep = socialTotal > 0 ? (row.total / socialTotal) * 360 : 0
    const slice = {
      ...row,
      startAngle: socialAngle,
      endAngle: socialAngle + sweep,
      color: socialSubclassificationColors[index % socialSubclassificationColors.length],
    }
    socialAngle += sweep
    return slice
  })
  const policyMidpoint = policySlice ? ((policySlice.startAngle + policySlice.endAngle) / 2 - 90) * (Math.PI / 180) : 0
  const policyOffset = policySlice ? { x: Math.cos(policyMidpoint) * 7, y: Math.sin(policyMidpoint) * 7 } : { x: 0, y: 0 }
  return (
    <section
      className={`followup-budget-chart followup-budget-chart--${kind} followup-budget-chart--${year} followup-budget-pie${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby={`followup-budget-chart-${year}-title`}
    >
      <div className="followup-dashboard-heading">
        <span className="followup-eyebrow">Presupuesto por frente</span>
        <h4 id={`followup-budget-chart-${year}-title`}>{title}</h4>
      </div>
      <div className="followup-budget-pie__layout" ref={layoutRef}>
        <div className="followup-budget-pie__chart">
          <svg
            ref={chartSvgRef}
            viewBox="0 0 220 220"
            role="img"
            aria-label={`Distribución del presupuesto ${verb} por frente temático en ${year}`}
          >
            <title>{`Distribución del presupuesto ${verb} por frente temático en ${year}`}</title>
            {slices.map((slice) => (
              <path
                key={slice.front}
                className={`followup-budget-pie__slice${slice.front === 'Políticas Sociales' ? ' followup-budget-pie__slice--policy' : ''}`}
                d={pieSlicePath(110, 110, 88, slice.startAngle, slice.endAngle)}
                fill={slice.color}
                transform={slice.front === 'Políticas Sociales' ? `translate(${policyOffset.x} ${policyOffset.y})` : undefined}
                tabIndex={0}
                role="img"
                aria-label={`${slice.front}: ${budgetMillionsLabel(slice.total)}`}
                onMouseEnter={() => setHoveredSlice({ label: slice.front, value: slice.total, chart: 'main' })}
                onMouseLeave={() => setHoveredSlice(null)}
                onFocus={() => setHoveredSlice({ label: slice.front, value: slice.total, chart: 'main' })}
                onBlur={() => setHoveredSlice(null)}
              >
                <title>{`${slice.front}: ${budgetMillionsLabel(slice.total)}`}</title>
              </path>
            ))}
          </svg>
          <div className="followup-budget-pie__total">
            <span>Total {verb}</span>
            <strong>{budgetMillionsLabel(total)}</strong>
          </div>
          {hoveredSlice?.chart === 'main' ? (
            <div className="followup-budget-pie__tooltip" role="status">
              <strong>{hoveredSlice.label}</strong>
              <span>{budgetMillionsLabel(hoveredSlice.value)} millones de pesos</span>
            </div>
          ) : null}
        </div>
        {connectorPoints?.length === 2 ? (
          <svg className="followup-budget-pie__connectors" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {connectorPoints.map(({ source, target }, index) => (
              <line className="followup-budget-pie__connector" key={index} x1={source.x} y1={source.y} x2={target.x} y2={target.y} />
            ))}
          </svg>
        ) : null}
        <div className="followup-budget-pie__detail" aria-live="polite">
          <div className="followup-dashboard-heading">
            <span className="followup-eyebrow">Desglose</span>
            <h5>Políticas Sociales</h5>
          </div>
          <div className="followup-budget-pie__placeholder">
            <svg ref={detailSvgRef} viewBox="0 0 150 150" role="img" aria-label={`Desglose del presupuesto ${verb} de Políticas Sociales`}>
              <title>{`Desglose del presupuesto ${verb} de Políticas Sociales`}</title>
              {socialSlices.map((slice) => (
                <path
                  key={slice.label}
                  className="followup-budget-pie__slice"
                  d={pieSlicePath(75, 75, 58, slice.startAngle, slice.endAngle)}
                  fill={slice.color}
                  tabIndex={0}
                  role="img"
                  aria-label={`${slice.label}: ${budgetMillionsLabel(slice.total)}`}
                  onMouseEnter={() => setHoveredSlice({ label: slice.label, value: slice.total, chart: 'detail' })}
                  onMouseLeave={() => setHoveredSlice(null)}
                  onFocus={() => setHoveredSlice({ label: slice.label, value: slice.total, chart: 'detail' })}
                  onBlur={() => setHoveredSlice(null)}
                >
                  <title>{`${slice.label}: ${budgetMillionsLabel(slice.total)}`}</title>
                </path>
              ))}
              <circle cx="75" cy="75" r="25" fill="#fffefa" />
            </svg>
            {hoveredSlice?.chart === 'detail' ? (
              <div className="followup-budget-pie__tooltip followup-budget-pie__tooltip--detail" role="status">
                <strong>{hoveredSlice.label}</strong>
                <span>{budgetMillionsLabel(hoveredSlice.value)} millones de pesos</span>
              </div>
            ) : null}
          </div>
          <div className="followup-budget-pie__sublegend" aria-label={`Desglose de Políticas Sociales del presupuesto ${verb}`}>
            {socialSlices.map((slice) => (
              <span key={slice.label}>
                <i style={{ background: slice.color }} aria-hidden="true" />
                {slice.label}: {budgetMillionsLabel(slice.total)}
              </span>
            ))}
          </div>
          <p className="followup-budget-pie__detail-total">Total Políticas Sociales: {budgetMillionsLabel(policySlice?.total ?? 0)}</p>
        </div>
      </div>
      <div className="followup-budget-chart__legend" aria-label={`Leyenda del presupuesto ${verb}`}>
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
      <p className="followup-budget-chart__unit-note">Valores expresados en millones de pesos colombianos.</p>
    </section>
  )
}

function shortFrontLabel(front: StudyFront): string {
  if (front === 'Seguridad y Convivencia Ciudadana') return 'Seguridad'
  if (front === 'Desarrollo Económico y Empleo') return 'Desarrollo económico'
  return front
}

function BudgetYearComparisonChart({ records, year }: { records: FollowupRecord[]; year: FollowupYear }) {
  const reveal = useScrollReveal<HTMLElement>()
  const [hoveredBar, setHoveredBar] = useState<{ front: StudyFront; label: string; value: number } | null>(null)
  const rows = STUDY_FRONTS.map((front) => {
    const total = (field: 'budgetProgrammed' | 'budgetExecuted') =>
      records.reduce((sum, record) => {
        const cell = record.years[year][field]
        return sum + (hasNumber(cell) ? cell.value : 0)
      }, 0)
    return { front, programmed: total('budgetProgrammed'), executed: total('budgetExecuted') }
  })
  const maximum = Math.max(...rows.flatMap((row) => [row.programmed, row.executed]), 1)
  const chart = { left: 58, top: 18, width: 460, height: 202 }
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const barWidth = 24
  const groupWidth = chart.width / rows.length
  const valueY = (value: number) => chart.top + chart.height - (value / maximum) * chart.height
  const valueHeight = (value: number) => (value / maximum) * chart.height

  return (
    <section
      className={`followup-budget-bars followup-budget-bars--${year}${reveal.isVisible ? ' is-visible' : ''}`}
      ref={reveal.ref}
      aria-labelledby={`followup-budget-bars-${year}-title`}
    >
      <div className="followup-dashboard-heading">
        <span className="followup-eyebrow">Comparación presupuestal</span>
        <h4 id={`followup-budget-bars-${year}-title`}>Programado vs ejecutado · {year}</h4>
      </div>
      <div className="followup-budget-bars__legend" aria-label={`Leyenda presupuestal ${year}`}>
        <span>
          <i className="followup-budget-bars__swatch followup-budget-bars__swatch--programmed" />
          Programado
        </span>
        <span>
          <i className="followup-budget-bars__swatch followup-budget-bars__swatch--executed" />
          Ejecutado
        </span>
      </div>
      {hoveredBar ? (
        <div className="followup-budget-bars__tooltip" role="status">
          <strong>{shortFrontLabel(hoveredBar.front)}</strong>
          <span>
            {hoveredBar.label}: {budgetMillionsLabel(hoveredBar.value)} millones de pesos
          </span>
        </div>
      ) : null}
      <svg
        className="followup-budget-bars__svg"
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Presupuesto programado y ejecutado por frente temático en ${year}`}
      >
        <title>{`Presupuesto programado y ejecutado por frente temático en ${year}`}</title>
        {ticks.map((tick) => {
          const y = chart.top + chart.height - tick * chart.height
          return (
            <g key={tick} className="followup-budget-bars__gridline">
              <line x1={chart.left} x2={chart.left + chart.width} y1={y} y2={y} />
              <text x={chart.left - 7} y={y + 3} textAnchor="end">
                {budgetMillionsLabel(maximum * tick)}
              </text>
            </g>
          )
        })}
        <line className="followup-budget-bars__axis" x1={chart.left} x2={chart.left} y1={chart.top} y2={chart.top + chart.height} />
        <line
          className="followup-budget-bars__axis"
          x1={chart.left}
          x2={chart.left + chart.width}
          y1={chart.top + chart.height}
          y2={chart.top + chart.height}
        />
        {rows.map((row, index) => {
          const center = chart.left + groupWidth * (index + 0.5)
          const values = [
            { label: 'Programado', value: row.programmed, x: center - barWidth - 3, className: 'programmed' },
            { label: 'Ejecutado', value: row.executed, x: center + 3, className: 'executed' },
          ]
          return (
            <g key={row.front} className="followup-budget-bars__group">
              {values.map((item) => (
                <rect
                  className={`followup-budget-bars__bar followup-budget-bars__bar--${item.className}`}
                  key={item.label}
                  x={item.x}
                  y={valueY(item.value)}
                  width={barWidth}
                  height={valueHeight(item.value)}
                  rx={4}
                  ry={4}
                  tabIndex={0}
                  role="img"
                  onMouseEnter={() => setHoveredBar({ front: row.front, label: item.label, value: item.value })}
                  onMouseLeave={() => setHoveredBar(null)}
                  onFocus={() => setHoveredBar({ front: row.front, label: item.label, value: item.value })}
                  onBlur={() => setHoveredBar(null)}
                >
                  <title>{`${shortFrontLabel(row.front)} · ${item.label}: ${budgetMillionsLabel(item.value)} millones de pesos`}</title>
                </rect>
              ))}
              <text className="followup-budget-bars__label" x={center} y={chart.top + chart.height + 20} textAnchor="middle">
                {shortFrontLabel(row.front)}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="followup-budget-chart__unit-note">Eje vertical en millones de pesos colombianos.</p>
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
        <BudgetFrontPieChart records={records} unavailable={budgetUnavailable} year="2024" />
        <BudgetFrontPieChart records={records} unavailable={budgetUnavailable} year="2025" />
        <BudgetYearComparisonChart records={records} year="2024" />
        <BudgetYearComparisonChart records={records} year="2025" />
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

export function MunicipalityPlanDetail({
  municipality,
  records,
  allFrontCounts,
  cutoffDate,
  onBack,
  showDashboard = true,
  onExplore,
}: Props) {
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
      {showDashboard ? (
        <>
          <button type="button" className="followup-back-button" onClick={onBack}>
            <span aria-hidden="true">←</span> Volver a Municipios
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
          <div className="followup-detail__explore-action">
            <button type="button" className="followup-primary-button" onClick={onExplore} disabled={!onExplore}>
              Ir a exploración detallada
            </button>
          </div>
        </>
      ) : null}

      {!showDashboard ? (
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
      ) : null}
      {!showDashboard ? (
        <p className="followup-detail__method">
          Los porcentajes de metas programadas y con avance se calculan por año sobre el total municipal. El porcentaje de avance promedio
          usa la columna correspondiente del Excel. El avance acumulado usa exclusivamente “Avance de la meta a la fecha” y la ejecución
          presupuestal individual se calcula con los montos disponibles.
        </p>
      ) : null}
    </section>
  )
}
