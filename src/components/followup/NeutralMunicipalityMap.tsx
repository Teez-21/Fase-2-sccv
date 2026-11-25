import { useEffect, useMemo, useRef, useState } from 'react'
import { geoMercator, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import geometry from '../../geo/municipios-sabana-centro.json'
import type { MunicipalityData } from '../../lib/types'

const geo = geometry as FeatureCollection<Geometry>

type Props = {
  municipalities: MunicipalityData[]
  selectedId: string | null
  onSelect: (id: string) => void
}

function featureId(feature: Feature<Geometry>): string {
  return String((feature.properties as Record<string, unknown> | null)?.codigo ?? '')
}

export function NeutralMunicipalityMap({ municipalities, selectedId, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(720)
  useEffect(() => {
    if (!container.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(320, entry.contentRect.width)))
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  const height = Math.max(320, width * 0.72)
  const studyIds = useMemo(() => new Set(municipalities.map((municipality) => municipality.id)), [municipalities])
  const studyFeatures = useMemo(() => geo.features.filter((feature) => studyIds.has(featureId(feature as Feature<Geometry>))), [studyIds])
  const projection = useMemo(
    () =>
      geoMercator().fitExtent(
        [
          [width * 0.07, height * 0.06],
          [width * 0.93, height * 0.92],
        ],
        { type: 'FeatureCollection', features: studyFeatures },
      ),
    [height, studyFeatures, width],
  )
  const path = useMemo(() => geoPath(projection), [projection])
  const municipalityById = useMemo(() => new Map(municipalities.map((municipality) => [municipality.id, municipality])), [municipalities])

  return (
    <div ref={container} className="followup-map-wrap">
      <svg
        className="followup-map"
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label="Mapa neutral de los municipios de Sabana Centro"
      >
        <defs>
          <filter id="followup-map-shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#003d43" floodOpacity="0.12" />
          </filter>
        </defs>
        <rect width={width} height={height} rx="22" fill="#f0f4f2" />
        <g filter="url(#followup-map-shadow)">
          {geo.features.map((rawFeature, index) => {
            const feature = rawFeature as Feature<Geometry>
            const id = featureId(feature)
            const municipality = municipalityById.get(id)
            const d = path(feature) ?? ''
            if (!municipality) return <path key={id || index} d={d} className="followup-map__context" aria-hidden="true" />
            const selected = selectedId === id
            const centroid = path.centroid(feature)
            return (
              <g key={id}>
                <path
                  d={d}
                  className={`followup-map__municipality ${selected ? 'is-selected' : ''}`}
                  fill={selected ? '#008997' : '#c9dcda'}
                  tabIndex={0}
                  role="button"
                  aria-label={`${municipality.nombre}, categoría ${municipality.categoria}, grupo ${municipality.grupo}`}
                  aria-pressed={selected}
                  onClick={() => onSelect(id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onSelect(id)
                    }
                  }}
                />
                {centroid && (
                  <text
                    x={centroid[0]}
                    y={centroid[1] + (id === '25899' ? 13 : 0)}
                    className={`followup-map__label ${selected ? 'is-selected' : ''}`}
                    pointerEvents="none"
                  >
                    {municipality.nombre}
                  </text>
                )}
              </g>
            )
          })}
        </g>
        <text x={width * 0.06} y={height * 0.95} className="followup-map__caption" aria-hidden="true">
          Selecciona un municipio para explorar sus metas
        </text>
      </svg>
      <p className="followup-map__key">
        <span aria-hidden="true" /> El tono teal solo indica selección; el mapa no representa niveles de avance.
      </p>
    </div>
  )
}
