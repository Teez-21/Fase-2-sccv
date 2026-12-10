import { geoMercator, geoPath } from 'd3-geo'
import { useId } from 'react'
import type { FeatureCollection, Geometry } from 'geojson'
import geometry from '../geo/municipios-sabana-centro.json'
import data from '../data/disponibilidad.json'
import type { DataBundle } from '../lib/types'

const width = 240
const height = 150
const geo = geometry as FeatureCollection<Geometry>
const bundle = data as DataBundle
const studyIds = new Set(bundle.municipios.map((municipality) => municipality.id))
const studyFeatures = geo.features.filter((feature) =>
  studyIds.has(String((feature.properties as Record<string, unknown> | null)?.codigo ?? '')),
)
const projection = geoMercator().fitExtent(
  [
    [22, 10],
    [width - 22, height - 10],
  ],
  { type: 'FeatureCollection', features: studyFeatures },
)
const path = geoPath(projection)

export function LoadingMap({ visible }: { visible: boolean }) {
  const clipPathId = `loading-map-rise-${useId().replace(/:/g, '')}`

  return (
    <div className={`loading-screen${visible ? '' : ' loading-screen--hidden'}`} aria-hidden={!visible}>
      <div
        className="loading-map"
        role={visible ? 'status' : undefined}
        aria-label={visible ? 'Cargando mapa de Sabana Centro' : undefined}
      >
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          <defs>
            <clipPath id={clipPathId}>
              <rect className="loading-map__wipe" width={width} height={height} />
            </clipPath>
          </defs>
          <g className="loading-map__base">
            {studyFeatures.map((feature, index) => (
              <path key={`base-${index}`} d={path(feature) ?? undefined} />
            ))}
          </g>
          <g className="loading-map__fill" clipPath={`url(#${clipPathId})`}>
            {studyFeatures.map((feature, index) => (
              <path key={`fill-${index}`} d={path(feature) ?? undefined} />
            ))}
          </g>
        </svg>
        <span>Cargando mapa</span>
      </div>
    </div>
  )
}
