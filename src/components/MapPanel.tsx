import { useEffect, useMemo, useRef, useState } from 'react'
import { geoMercator, geoPath } from 'd3-geo'
import { scaleLinear } from 'd3-scale'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import geometry from '../geo/municipios-sabana-centro.json'
import type { FilterState } from '../lib/metrics'
import { metricsFor, municipalityMatches } from '../lib/metrics'
import type { MunicipalityData } from '../lib/types'
import { formatNumber } from '../lib/format'
import { MunicipalityDetail } from './MunicipalityDetail'

type Props = {
  municipalities: MunicipalityData[]
  filters: FilterState
  selectedId: string | null
  onSelect: (id: string) => void
  onClose: () => void
}
const geo = geometry as FeatureCollection<Geometry>
const colorScale = scaleLinear<string>()
  .domain([0, 2, 3, 4, 5, 7, 8])
  .range(['#B3171F', '#E8590C', '#F2A20C', '#FBC80D', '#BCB82E', '#409975', '#008997'])
  .clamp(true)

export function availabilityColor(available: number, maximum: number): string {
  return colorScale(maximum ? (available / maximum) * 8 : 0)
}

export function MapPanel({ municipalities, filters, selectedId, onSelect, onClose }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(720)
  useEffect(() => {
    if (!container.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(320, entry.contentRect.width)))
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  const height = Math.max(380, width * 0.72)
  const features = geo.features as Feature<Geometry>[]
  const studyFeatures = useMemo(() => {
    const studyIds = new Set(municipalities.map((municipality) => municipality.id))
    return features.filter((feature) => studyIds.has(String((feature.properties as Record<string, unknown> | null)?.codigo ?? '')))
  }, [municipalities, features])
  const projection = useMemo(
    () =>
      geoMercator().fitExtent(
        [
          [width * 0.08, height * 0.08],
          [width * 0.92, height * 0.9],
        ],
        { type: 'FeatureCollection', features: studyFeatures },
      ),
    [height, studyFeatures, width],
  )
  const path = useMemo(() => geoPath(projection), [projection])
  const byId = new Map(municipalities.map((item) => [item.id, item]))
  const maximumDocuments = filters.modo === 'contrastacion' ? 8 : 4
  const selectedFeature = features.find(
    (feature) => String((feature.properties as Record<string, unknown> | null)?.codigo ?? '') === selectedId,
  )
  const selectedMunicipality = selectedId ? (byId.get(selectedId) ?? null) : null
  const selectedMetric = selectedMunicipality ? metricsFor(selectedMunicipality, filters) : null
  const selectedCentroid = selectedFeature ? path.centroid(selectedFeature) : null
  const cardWidth = Math.min(370, width - 24)
  const cardPosition = selectedCentroid
    ? {
        left: Math.min(Math.max(selectedCentroid[0], cardWidth / 2 + 12), width - cardWidth / 2 - 12),
        top: Math.min(Math.max(selectedCentroid[1], 235), height - 235),
      }
    : null
  return (
    <div ref={container} className="map-wrap">
      <svg className="municipality-map" viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Mapa coroplético de Sabana Centro">
        <defs>
          <pattern id="noDataPattern" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width="8" height="8" fill="#B3171F" />
            <path d="M0 0V8" stroke="#fff" strokeWidth="2" opacity="0.45" />
          </pattern>
          <pattern id="altPattern" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#FBC80D" />
            <circle cx="2" cy="2" r="1.5" fill="#8D4C00" opacity="0.85" />
            <circle cx="6" cy="6" r="1.5" fill="#8D4C00" opacity="0.85" />
          </pattern>
          <filter id="mapShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#002f35" floodOpacity="0.1" />
          </filter>
        </defs>
        <rect width={width} height={height} rx="24" fill="#eef2f2" />
        <g className="map-grid" aria-hidden="true">
          <path d={`M${width * 0.08} ${height * 0.82} H${width * 0.92}`} />
          <path d={`M${width * 0.22} ${height * 0.16} V${height * 0.9}`} />
          <path d={`M${width * 0.52} ${height * 0.1} V${height * 0.92}`} />
          <path d={`M${width * 0.8} ${height * 0.12} V${height * 0.86}`} />
        </g>
        <g filter="url(#mapShadow)">
          {features.map((feature, index) => {
            const id = String((feature.properties as Record<string, unknown> | null)?.codigo ?? '')
            const municipality = byId.get(id)
            if (!municipality) return <path key={id || index} d={path(feature) ?? ''} className="context-shape" aria-hidden="true" />
            const metric = metricsFor(municipality, filters)
            const matches = municipalityMatches(municipality, filters)
            const d = path(feature) ?? ''
            const centroid = path.centroid(feature)
            const singleDocumentFilter = filters.tipo !== 'todos' && filters.anio !== 'ambos'
            const fill = !matches
              ? '#d8e2e3'
              : metric.available === 0
                ? metric.alternatives > 0
                  ? 'url(#altPattern)'
                  : 'url(#noDataPattern)'
                : singleDocumentFilter
                  ? '#008997'
                  : availabilityColor(metric.available, metric.possible)
            const label = `${municipality.nombre}, ${metric.available} de ${metric.possible} documentos disponibles${metric.alternatives ? ` y ${metric.alternatives} alternativos` : ''}`
            return (
              <g key={id || index}>
                <path
                  d={d}
                  className={`municipality-shape ${selectedId === id ? 'is-selected' : ''} ${!matches ? 'is-muted' : ''}`}
                  fill={fill}
                  tabIndex={0}
                  role="button"
                  aria-label={label}
                  aria-pressed={selectedId === id}
                  onClick={() => onSelect(id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onSelect(id)
                    }
                  }}
                />
                {centroid && (
                  <>
                    <text x={centroid[0]} y={centroid[1] + (id === '25899' ? 18 : 0)} className="municipality-label" pointerEvents="none">
                      {municipality.nombre}
                    </text>
                    <text x={centroid[0]} y={centroid[1] + (id === '25899' ? 30 : 12)} className="municipality-value" pointerEvents="none">
                      {metric.available}/{metric.possible}
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </g>
        <g className="map-annotation" aria-hidden="true">
          <circle cx={width * 0.82} cy={height * 0.17} r="5" />
          <text x={width * 0.82 + 12} y={height * 0.17 + 5}>
            Sabana Centro
          </text>
        </g>
      </svg>
      {selectedMunicipality && selectedCentroid && cardPosition && selectedMetric && (
        <MunicipalityDetail
          municipality={selectedMunicipality}
          filters={filters}
          onClose={onClose}
          embedded
          accentColor={availabilityColor(selectedMetric.available, maximumDocuments)}
          position={cardPosition}
        />
      )}
      <div className="map-footnote">
        <span>
          <i className="map-key map-key--solid" /> Más disponibilidad
        </span>
        <span>
          <i className="map-key map-key--hatch" /> Sin disponibilidad
        </span>
        <span>
          <i className="map-key map-key--dots" /> Documentos Alternativos
        </span>
        <span className="map-footnote__count">{formatNumber(municipalities.length)} municipios en el estudio</span>
      </div>
    </div>
  )
}
