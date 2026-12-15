import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { scaleLinear } from 'd3-scale'
import data from './data/disponibilidad.json'
import { DataTable } from './components/DataTable'
import { FilterPanel } from './components/FilterPanel'
import { LoadingMap } from './components/LoadingMap'
import { MapPanel } from './components/MapPanel'
import { SummaryStrip } from './components/SummaryStrip'
import { countDocuments, municipalityMatches, type FilterState } from './lib/metrics'
import { formatNumber } from './lib/format'
import { readFilters, selectedMunicipalityFromUrl, writeFilters } from './lib/urlState'
import type { DataBundle } from './lib/types'
import { track } from './lib/analytics'
import { FollowupDashboard } from './components/followup/FollowupDashboard'
import { SiteNavigation, type AppPage } from './components/SiteNavigation'

type View = 'map' | 'table'
const bundle = data as DataBundle
const gaugeColor = scaleLinear<string>().domain([0, 0.5, 1]).range(['#B3171F', '#FBC80D', '#69A4D3']).clamp(true)
const wordpressOrigins = ['https://sabanacentrocomovamos.org', 'https://www.sabanacentrocomovamos.org'] as const

function pageFromHash(): AppPage {
  const hash = window.location.hash.replace('#', '')
  return hash === 'avance' || hash === 'metas' || hash === 'disponibilidad' ? hash : 'inicio'
}

function GaugeCard({
  title,
  available,
  possible,
  description,
}: {
  title: string
  available: number
  possible: number
  description: string
}) {
  const percentage = possible ? available / possible : 0
  const color = gaugeColor(percentage)
  const cardRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [animatedPercentage, setAnimatedPercentage] = useState(0)

  useEffect(() => {
    const element = cardRef.current
    if (!element) return
    if (!('IntersectionObserver' in window)) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isVisible) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) {
      setAnimatedPercentage(percentage)
      return
    }

    let frame = 0
    const startedAt = performance.now()
    const duration = 1150
    const animate = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setAnimatedPercentage(percentage * eased)
      if (progress < 1) frame = requestAnimationFrame(animate)
    }

    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [isVisible, percentage])

  return (
    <div ref={cardRef} className="hero__stat">
      <span>{title}</span>
      <div className="gauge" role="img" aria-label={`${available} de ${possible} documentos disponibles: ${description}`}>
        <svg viewBox="0 0 200 120" aria-hidden="true">
          <path className="gauge__track" d="M 20 100 A 80 80 0 0 1 180 100" />
          <path
            className="gauge__progress"
            d="M 20 100 A 80 80 0 0 1 180 100"
            pathLength="1"
            style={{ stroke: color, strokeDasharray: `${animatedPercentage} 1` }}
          />
          <path
            className="gauge__needle"
            d="M 100 100 L 100 33"
            style={{ stroke: color, transform: `rotate(${animatedPercentage * 180 - 90}deg)`, transformOrigin: '100px 100px' }}
          />
          <circle cx="100" cy="100" r="7" className="gauge__hub" style={{ fill: color }} />
        </svg>
        <div className="gauge__value">
          <strong style={{ color }}>{available}</strong>
          <span>de {possible}</span>
        </div>
      </div>
      <p>{description}</p>
    </div>
  )
}

export function App() {
  const [isLoading, setIsLoading] = useState(true)
  const [page, setPage] = useState<AppPage>(() => pageFromHash())
  const [filters, setFilters] = useState<FilterState>(() => readFilters())
  const [selectedId, setSelectedId] = useState<string | null>(() => selectedMunicipalityFromUrl())
  const [view, setView] = useState<View>('map')
  const visibleMunicipalities = useMemo(() => bundle.municipios.filter((item) => municipalityMatches(item, filters)), [filters])
  const planSummary = useMemo(
    () =>
      countDocuments(bundle.municipios, {
        anio: 'ambos',
        grupo: 'todos',
        categoria: 'todos',
        tipo: 'todos',
        modo: 'normal',
      }),
    [],
  )
  const programmedSummary = useMemo(
    () =>
      countDocuments(bundle.municipios, {
        anio: 'ambos',
        grupo: 'todos',
        categoria: 'todos',
        tipo: 'plan_programado',
        modo: 'normal',
      }),
    [],
  )
  const executedSummary = useMemo(
    () =>
      countDocuments(bundle.municipios, {
        anio: 'ambos',
        grupo: 'todos',
        categoria: 'todos',
        tipo: 'plan_ejecutado',
        modo: 'normal',
      }),
    [],
  )

  const updateFilters = useCallback(
    (next: Partial<FilterState>) => {
      setFilters((current) => {
        const updated = { ...current, ...next }
        writeFilters(updated, selectedId)
        track('filtro_actualizado', {
          anio: updated.anio,
          grupo: updated.grupo,
          categoria: updated.categoria,
          tipo: updated.tipo,
          modo: updated.modo,
        })
        return updated
      })
    },
    [selectedId],
  )

  const selectMunicipality = useCallback(
    (id: string) => {
      setSelectedId(id)
      writeFilters(filters, id)
      track('municipio_seleccionado', { municipio: id })
    },
    [filters],
  )

  const resetFilters = useCallback(() => {
    const defaults: FilterState = { anio: 'ambos', grupo: 'todos', categoria: 'todos', tipo: 'todos', modo: 'normal' }
    setFilters(defaults)
    setSelectedId(null)
    writeFilters(defaults, null)
    track('filtros_limpiados', {})
  }, [])

  const navigatePage = useCallback((nextPage: AppPage) => {
    setPage(nextPage)
    window.history.pushState({}, '', `${window.location.pathname}${window.location.search}${nextPage === 'inicio' ? '' : `#${nextPage}`}`)
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [])

  useEffect(() => {
    document.documentElement.lang = 'es-CO'
    track('vista_cargada', { embebida: window.parent !== window })
    const sendHeight = () => {
      const height = Math.ceil(document.documentElement.scrollHeight)
      if (window.parent !== window) {
        const message = { type: 'sabana-centro-height', height }
        wordpressOrigins.forEach((origin) => window.parent.postMessage(message, origin))
      }
    }
    const observer = new ResizeObserver(sendHeight)
    observer.observe(document.body)
    window.addEventListener('load', sendHeight)
    sendHeight()
    return () => {
      observer.disconnect()
      window.removeEventListener('load', sendHeight)
    }
  }, [])

  useEffect(() => {
    const syncPage = () => setPage(pageFromHash())
    window.addEventListener('popstate', syncPage)
    window.addEventListener('hashchange', syncPage)
    return () => {
      window.removeEventListener('popstate', syncPage)
      window.removeEventListener('hashchange', syncPage)
    }
  }, [])

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => setIsLoading(false), reducedMotion ? 120 : 650)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <>
      <LoadingMap visible={isLoading} />
      <SiteNavigation activePage={page} onNavigate={navigatePage} />
      <main className="site-shell">
        {page !== 'disponibilidad' ? <FollowupDashboard page={page === 'metas' ? 'metas' : page} onNavigate={navigatePage} /> : null}
        {page === 'disponibilidad' ? (
          <div className="availability-page-shell">
            <div className="section-shell section-shell--cream">
              <section className="hero">
                <div className="hero__intro">
                  <div className="hero__content page-width">
                    <h1>
                      Mapa de disponibilidad <em>de la información</em>
                    </h1>
                    <p className="hero__subtitle">
                      Una vista a la información relevante para el seguimiento a los planes de desarrollo municipal publicada por los
                      municipios de Sabana Centro.
                    </p>
                    <p className="hero__lead">
                      Este mapa muestra la disponibilidad de la información relevante para el proyecto de revisión de avance e inversión de
                      los planes de desarrollo municipal 2024–2027 durante los años 2024 y 2025.
                    </p>
                    <p className="hero__note">
                      La información disponible a la ciudadanía se revisó en la página web oficial de cada alcaldía, en su apartado de
                      Transparencia y acceso a la información. También se solicitó directamente a las alcaldías municipales información
                      adicional para el desarrollo del proyecto, como planes de acción ejecutados.
                    </p>
                  </div>
                </div>
                <div className="hero__meta page-width">
                  <span>
                    <i className="status-dot status-dot--teal" />
                    11 municipios
                  </span>
                  <span className="hero__meta-long">
                    <i className="status-dot status-dot--yellow" />8 Indicadores: Planes de Acción (2 programados y 2 ejecutados) +
                    Documentos adicionales que permitan la contrastación de información (Informes de Ejecución presupuestal e Informes de
                    Gestión o similares)
                  </span>
                  <span>
                    <i className="status-dot status-dot--red" />
                    Fecha de corte: 21 de octubre de 2026
                  </span>
                </div>
                <div className="hero__stats page-width">
                  <GaugeCard
                    title="Planes de Acción (Ejecutados + Programados)"
                    available={planSummary.available}
                    possible={planSummary.possible}
                    description="Cantidad de planes de acción programados y ejecutados disponibles en la región."
                  />
                  <GaugeCard
                    title="Planes de Acción Programados"
                    available={programmedSummary.available}
                    possible={programmedSummary.possible}
                    description="Cantidad de planes de acción programados disponibles en la región."
                  />
                  <GaugeCard
                    title="Planes de Acción Ejecutados"
                    available={executedSummary.available}
                    possible={executedSummary.possible}
                    description="Cantidad de planes de acción ejecutados disponibles en la región."
                  />
                </div>
              </section>
            </div>
            <div className="section-shell section-shell--warm" id="explorador">
              <section className="explorer page-width">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">Sabana Centro</span>
                    <h2>¿Qué información puede consultar la ciudadanía?</h2>
                  </div>
                  <p>
                    Comienza con planes ejecutados y programados. Agrega gestión y presupuesto cuando quieras contrastar la información.
                  </p>
                </div>
                <SummaryStrip municipalities={bundle.municipios} filters={filters} />
                <div className="map-banner">
                  <div>
                    <span className="eyebrow">Lectura territorial</span>
                    <h2>Mapa coroplético de la disponibilidad de la información</h2>
                  </div>
                  <p>Acércate a cada municipio de Sabana Centro para consultar su información disponible.</p>
                </div>
                <div className="map-workspace">
                  <div className="map-column">
                    <div className="view-toolbar">
                      <div className="view-toggle" role="group" aria-label="Cambiar vista">
                        <button
                          type="button"
                          className={view === 'map' ? 'is-active' : ''}
                          onClick={() => {
                            setView('map')
                            track('vista_mapa', {})
                          }}
                        >
                          Mapa
                        </button>
                        <button
                          type="button"
                          className={view === 'table' ? 'is-active' : ''}
                          onClick={() => {
                            setView('table')
                            track('vista_tabla', {})
                          }}
                        >
                          Tabla
                        </button>
                      </div>
                      <span className="view-toolbar__hint">
                        {formatNumber(visibleMunicipalities.length)} municipios coinciden con los filtros
                      </span>
                    </div>
                    {view === 'map' ? (
                      <div className="map-layout">
                        <MapPanel
                          municipalities={bundle.municipios}
                          filters={filters}
                          selectedId={selectedId}
                          onSelect={selectMunicipality}
                          onClose={() => {
                            setSelectedId(null)
                            writeFilters(filters, null)
                          }}
                        />
                      </div>
                    ) : (
                      <DataTable municipalities={bundle.municipios} filters={filters} onSelect={selectMunicipality} />
                    )}
                  </div>
                  <FilterPanel filters={filters} onChange={updateFilters} onReset={resetFilters} />
                </div>
                <div className="explorer__footer">
                  <span>
                    <strong>Lectura:</strong> La disponibilidad de cada documento se midió como una variable categórica de tres niveles
                    (tricotómica) y se codificó así: 1 si el documento está disponible en el sitio web oficial del municipio; 2 si el
                    municipio publica un documento alternativo que cumple una función equivalente; y 0 si no está disponible. Los códigos
                    identifican categorías y no implican un orden de magnitud: un 2 no representa “más” que un 1. El mapa asigna a cada
                    municipio el número de documentos con valor 1 sobre el total posible según el filtro seleccionado. Los documentos
                    alternativos no se suman a ese conteo y se muestran por separado.
                  </span>
                  <span>
                    Fuente: verificación de las páginas web municipales. Límites y códigos: DANE/MGN. Fecha de corte: 21 de octubre de 2026.
                  </span>
                </div>
              </section>
            </div>
            <div className="section-shell section-shell--teal">
              <footer className="site-footer page-width">
                <div className="site-footer__team">
                  <p className="site-footer__team-title">Equipo de trabajo:</p>
                  <p>Sabana Centro Como Vamos</p>
                  <p>Investigador principal: Sergio Andrés Romero Ramírez</p>
                  <p>Consultor: Juan Nicolás Garzón Acosta</p>
                  <p>Consultora: Luisa María Lozano Diaz</p>
                </div>
              </footer>
            </div>
          </div>
        ) : null}
      </main>
    </>
  )
}
