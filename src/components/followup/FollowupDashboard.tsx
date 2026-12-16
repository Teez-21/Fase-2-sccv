import { useEffect, useMemo, useRef, useState } from 'react'
import availabilityData from '../../data/disponibilidad.json'
import followupDataUrl from '../../data/seguimiento.json?url'
import { filterFollowupRecords } from '../../lib/followup-metrics'
import type { FollowupBundle } from '../../lib/followup-types'
import type { DataBundle } from '../../lib/types'
import { readFollowupRoute, writeFollowupRoute, type FollowupRoute } from '../../lib/followup-url'
import { MunicipalityPlanDetail } from './MunicipalityPlanDetail'
import { MunicipalitySelectionGrid } from './MunicipalitySelectionGrid'
import { RegionalIndicators } from './RegionalIndicators'
import type { AppPage } from '../SiteNavigation'

const municipalityBundle = availabilityData as DataBundle
const municipalities = municipalityBundle.municipios
type FollowupPage = Extract<AppPage, 'inicio' | 'avance' | 'metas'>

function validRoute(route: FollowupRoute): FollowupRoute {
  const exists = route.municipalityId && municipalities.some((item) => item.id === route.municipalityId)
  return {
    municipalityId: exists ? route.municipalityId : null,
    view: exists && route.view === 'detail' ? 'detail' : 'map',
  }
}

export function FollowupDashboard({ page, onNavigate }: { page: FollowupPage; onNavigate: (page: AppPage) => void }) {
  const [route, setRoute] = useState<FollowupRoute>(() => validRoute(readFollowupRoute()))
  const [bundle, setBundle] = useState<FollowupBundle | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const previousRoute = useRef<FollowupRoute | null>(null)
  const municipality = municipalities.find((item) => item.id === route.municipalityId) ?? null
  const metricRecords = useMemo(
    () =>
      bundle
        ? route.municipalityId
          ? filterFollowupRecords(bundle.records, { municipalityId: route.municipalityId })
          : bundle.records
        : [],
    [bundle, route.municipalityId],
  )
  const scopeLabel = municipality ? `Indicadores de ${municipality.nombre}` : 'Indicadores regionales · 7 municipios'
  const recordsForMunicipality = useMemo(
    () => (bundle && route.municipalityId ? filterFollowupRecords(bundle.records, { municipalityId: route.municipalityId }) : []),
    [bundle, route.municipalityId],
  )
  const municipalitiesWithData = useMemo(
    () => municipalities.filter((item) => bundle?.records.some((record) => record.municipalityId === item.id)),
    [bundle],
  )
  const metasMunicipality =
    page === 'metas' ? (municipalitiesWithData.find((item) => item.id === route.municipalityId) ?? municipalitiesWithData[0] ?? null) : null
  const metasRecords = metasMunicipality && bundle ? filterFollowupRecords(bundle.records, { municipalityId: metasMunicipality.id }) : []

  function navigate(next: FollowupRoute, historyMode: 'push' | 'replace' = 'replace') {
    const safeRoute = validRoute(next)
    setRoute(safeRoute)
    writeFollowupRoute(safeRoute, historyMode)
  }

  useEffect(() => {
    const controller = new AbortController()
    let timedOut = false
    const timeoutId = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 15000)
    setLoadError(false)
    fetch(followupDataUrl, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('No fue posible leer los datos')
        return (await response.json()) as FollowupBundle
      })
      .then((data) => setBundle(data))
      .catch((error: unknown) => {
        if (error instanceof Error && (error.name !== 'AbortError' || timedOut)) setLoadError(true)
      })
      .finally(() => window.clearTimeout(timeoutId))
    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [loadAttempt])

  useEffect(() => {
    const syncFromUrl = () => setRoute(validRoute(readFollowupRoute()))
    window.addEventListener('popstate', syncFromUrl)
    return () => window.removeEventListener('popstate', syncFromUrl)
  }, [])

  useEffect(() => {
    if (!bundle) return
    const previous = previousRoute.current
    const changed = !previous || previous.view !== route.view || previous.municipalityId !== route.municipalityId
    previousRoute.current = route
    if (!changed || (!previous && route.view === 'map')) return
    const targetId = route.view === 'detail' ? 'followup-detail' : 'followup-map-section'
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(
      () => document.getElementById(targetId)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }),
      60,
    )
    return () => window.clearTimeout(timer)
  }, [bundle, route])

  return (
    <section className={`followup-dashboard followup-dashboard--${page}`} aria-labelledby="followup-title">
      {page === 'inicio' ? (
        <div className="followup-hero-shell">
          <div className="followup-hero page-width">
            <span className="followup-eyebrow">Sabana Centro Cómo Vamos · Observatorio de desarrollo municipal</span>
            <h1 id="followup-title">
              Seguimiento de los primeros dos años de los Planes de Desarrollo Municipales (2024-2027) - Región Sabana Centro
            </h1>
            <p className="followup-hero__description">
              Aplicativo para visualizar los avances materiales y presupuestales de los municipios de Sabana Centro durante 2024 y 2025, en
              el marco de sus Planes de Desarrollo Municipales 2024–2027.
            </p>
            <p className="followup-hero__note">
              Los planes de desarrollo municipales se aprueban durante el primer semestre del año en que los alcaldes inician su mandato.
              Por esta razón, algunos municipios no programaron avances para 2024.
            </p>
            <div className="followup-fronts-flow" aria-label="Relación entre los cinco frentes temáticos y los tres frentes priorizados">
              <div className="followup-fronts-note">
                <span className="followup-fronts-note__number" aria-hidden="true">
                  5
                </span>
                <p>
                  Las metas se clasificaron en cinco frentes temáticos: Seguridad y Convivencia Ciudadana, Políticas Sociales, Desarrollo
                  Económico y Empleo, Movilidad y Seguridad Vial, y Servicios Públicos y Vivienda.
                </p>
              </div>
              <span className="followup-fronts-flow__arrow" aria-hidden="true">
                →
              </span>
              <div className="followup-fronts-note followup-fronts-note--priority">
                <span className="followup-fronts-note__number" aria-hidden="true">
                  3
                </span>
                <p>
                  Esta revisión presenta únicamente los tres primeros, priorizados por la ciudadanía según la Encuesta de Percepción
                  Ciudadana de Sabana Centro Cómo Vamos.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {page !== 'inicio' ? (
        <div className="followup-explorer-shell">
          <section className="followup-explorer page-width" aria-labelledby="followup-region-title">
            <header className="followup-section-heading">
              <div>
                <span className="followup-eyebrow">{page === 'metas' ? 'Detalle municipal' : 'Avance regional'}</span>
                <h2 id="followup-region-title">
                  {page === 'metas' ? 'Metas por frente temático' : 'Avance de los Planes de Desarrollo de la región'}
                </h2>
              </div>
              <p>
                {page === 'metas'
                  ? 'Consulta el detalle de las metas del municipio seleccionado, organizado por los tres frentes temáticos priorizados.'
                  : 'Explora los 11 municipios y compara los avances materiales y presupuestales disponibles de 2024 y 2025. Una ejecución sin reporte se muestra como 0; los municipios pendientes muestran “Los datos aún no están disponibles”.'}
              </p>
            </header>

            {bundle ? (
              <>
                {page !== 'metas' && metricRecords.length > 0 ? (
                  <RegionalIndicators records={metricRecords} scopeLabel={scopeLabel} />
                ) : page !== 'metas' ? (
                  <p className="followup-empty" role="status">
                    Los datos aún no están disponibles.
                  </p>
                ) : null}
                {page === 'metas' ? (
                  <>
                    <div className="followup-detail-filters" aria-label="Seleccionar municipio para consultar sus metas">
                      <label>
                        Municipio
                        <select
                          value={metasMunicipality?.id ?? ''}
                          onChange={(event) => navigate({ municipalityId: event.target.value, view: 'detail' }, 'push')}
                          disabled={municipalitiesWithData.length === 0}
                        >
                          {municipalitiesWithData.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.nombre}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {metasMunicipality ? (
                      <MunicipalityPlanDetail
                        municipality={metasMunicipality}
                        records={metasRecords}
                        allFrontCounts={bundle.quality.allFrontCounts[metasMunicipality.id] ?? {}}
                        cutoffDate={bundle.cutoffDate}
                        onBack={() => onNavigate('avance')}
                        showDashboard={false}
                      />
                    ) : (
                      <p className="followup-empty" role="status">
                        Los datos de metas aún no están disponibles.
                      </p>
                    )}
                  </>
                ) : route.view === 'detail' && municipality ? (
                  <MunicipalityPlanDetail
                    municipality={municipality}
                    records={recordsForMunicipality}
                    allFrontCounts={bundle.quality.allFrontCounts[municipality.id] ?? {}}
                    cutoffDate={bundle.cutoffDate}
                    onExplore={() => onNavigate('metas')}
                    onBack={() => {
                      navigate({ municipalityId: route.municipalityId, view: 'map' }, 'push')
                      onNavigate('avance')
                    }}
                  />
                ) : (
                  <section id="followup-map-section" className="followup-map-section" aria-labelledby="followup-map-title">
                    <div className="followup-map-section__heading">
                      <div>
                        <span className="followup-eyebrow">Exploración municipal</span>
                        <h3 id="followup-map-title">Selecciona un municipio</h3>
                      </div>
                      <p>Selecciona una tarjeta para consultar el avance del municipio; el color solo indica la selección.</p>
                    </div>
                    <div className="followup-municipality-selection" id="followup-map">
                      <MunicipalitySelectionGrid
                        municipalities={municipalities}
                        selectedId={route.municipalityId}
                        onSelect={(id) => navigate({ municipalityId: id, view: 'detail' }, 'push')}
                      />
                      <div className="followup-municipality-explainers" aria-label="Ayudas sobre clasificación municipal">
                        <details>
                          <summary>¿Qué es grupo?</summary>
                          <p>Es la agrupación de municipios con capacidades financieras similares.</p>
                        </details>
                        <details>
                          <summary>¿Qué es categoría?</summary>
                          <p>
                            Es la clasificación de la Contaduría General de la Nación según los recursos financieros asignados a cada
                            municipio: Especial tiene más recursos y sexta tiene menos.
                          </p>
                        </details>
                      </div>
                    </div>
                    <div className="followup-map-actions">
                      <button
                        type="button"
                        className="followup-secondary-button"
                        onClick={() => navigate({ municipalityId: null, view: 'map' }, 'replace')}
                        disabled={!route.municipalityId}
                      >
                        Ver resumen regional
                      </button>
                    </div>
                  </section>
                )}
                <div className="followup-source-note">
                  <span>
                    Fuente: hoja “Consolidado ” del archivo de seguimiento · Corte: {bundle.cutoffDate ?? 'Sin dato'} ·{' '}
                    {bundle.records.length.toLocaleString('es-CO')} metas incluidas
                  </span>
                  <span>
                    Una ejecución anual en blanco se muestra como 0 porque corresponde a una meta sin reporte de la alcaldía; la ausencia
                    total de presupuesto conserva el aviso de disponibilidad.
                  </span>
                </div>
              </>
            ) : (
              <div className="followup-data-loading" role={loadError ? 'alert' : 'status'} aria-live="polite">
                {loadError ? (
                  <>
                    <strong>No se pudieron cargar los datos de seguimiento.</strong>
                    <span>Intenta de nuevo; el módulo documental permanece disponible debajo.</span>
                    <button type="button" className="followup-secondary-button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
                      Reintentar carga
                    </button>
                  </>
                ) : (
                  <>
                    <span className="followup-data-loading__pulse" aria-hidden="true" />
                    <strong>Cargando los datos de seguimiento…</strong>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </section>
  )
}
