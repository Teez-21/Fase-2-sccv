import { geoMercator, geoPath } from 'd3-geo'
import type { FeatureCollection, Geometry } from 'geojson'
import geometry from '../../geo/municipios-sabana-centro.json'
import type { DataBundle } from '../../lib/types'

type Municipality = DataBundle['municipios'][number]

const sabanaGeometry = geometry as FeatureCollection<Geometry>
const sabanaCentroIds = new Set(['25785', '25817', '25214', '25799', '25175', '25758', '25126', '25295', '25899', '25486', '25200'])
const sabanaCentroFeatures = sabanaGeometry.features.filter((feature) => sabanaCentroIds.has(String(feature.properties?.codigo ?? '')))
const sabanaCentroGeometry: FeatureCollection<Geometry> = {
  type: 'FeatureCollection',
  features: sabanaCentroFeatures,
}
const sabanaProjection = geoMercator().fitExtent(
  [
    [18, 10],
    [222, 140],
  ],
  sabanaCentroGeometry,
)
const sabanaPath = geoPath(sabanaProjection)

const steps = [
  {
    number: '01',
    label: 'El punto de partida',
    title: 'Formulación y planeación',
    text: 'El alcalde y su equipo elaboran el borrador del Plan de Desarrollo. Diagnostican las necesidades del municipio y organizan las propuestas del programa de gobierno.',
    arrow: 'right',
  },
  {
    number: '02',
    label: 'La revisión democrática',
    title: 'Debate y aprobación',
    text: 'La propuesta pasa por el Consejo Territorial de Planeación y el Concejo Municipal. Allí recibe recomendaciones, ajustes y aprobación legal.',
    arrow: 'right',
  },
  {
    number: '03',
    label: 'El mapa estratégico a cuatro años',
    title: 'Plan de Desarrollo Municipal aprobado',
    text: 'Una vez sancionado, el plan se convierte en la hoja de ruta oficial. Fija la visión general, los objetivos de largo plazo y las grandes líneas de inversión pública.',
    arrow: 'down',
  },
  {
    number: '04',
    label: '¿Cómo lo vamos a hacer?',
    title: 'Planes de Acción anuales',
    text: 'Cada secretaría traduce las metas generales en proyectos concretos y asigna presupuesto, responsables y tiempos para cada año.',
    arrow: 'left',
  },
  {
    number: '05',
    label: 'El examen anual',
    title: 'Informe de Gestión y rendición de cuentas',
    text: 'La administración muestra los avances físicos y financieros, los logros y las dificultades. El informe sirve para rendir cuentas ante el Concejo y la ciudadanía.',
  },
]

export function FollowupLanding({ municipalities, onExplore }: { municipalities: Municipality[]; onExplore: () => void }) {
  return (
    <div className="followup-landing">
      <section className="followup-landing__hero" aria-labelledby="followup-title">
        <div className="page-width followup-landing__hero-inner">
          <div className="followup-landing__hero-copy">
            <span className="followup-eyebrow">Seguimiento y transparencia ciudadana</span>
            <h1 id="followup-title">Sabana Centro en datos: ¿Cómo va el Plan de Desarrollo en tu municipio?</h1>
            <p>
              Entiende cómo se gestionó tu territorio en los dos primeros años de gobierno (2024-2027) y sigue de cerca el cumplimiento de
              las metas locales de forma simple, visual y transparente.
            </p>
            <div className="followup-landing__hero-actions">
              <button type="button" className="followup-landing__cta" onClick={onExplore}>
                Explorar los datos por municipio <span aria-hidden="true">→</span>
              </button>
              <a className="followup-landing__cta followup-landing__cta--secondary" href="#plan-de-desarrollo">
                ¿Qué es un Plan de Desarrollo Municipal? <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
          <div className="followup-landing__hero-panel" aria-label="Resumen del periodo de seguimiento">
            <div className="followup-landing__hero-panel-top">
              <span>Periodo de seguimiento</span>
              <strong>2024–2027</strong>
            </div>
            <svg
              className="followup-landing__hero-map"
              viewBox="0 0 240 150"
              role="img"
              aria-label="Silueta de los municipios de Sabana Centro"
            >
              {sabanaCentroFeatures.map((feature, index) => (
                <path key={String(feature.properties?.codigo ?? index)} d={sabanaPath(feature) ?? ''} />
              ))}
            </svg>
            <div className="followup-landing__hero-panel-bottom">
              <strong>11</strong>
              <span>municipios de Sabana Centro</span>
            </div>
          </div>
        </div>
      </section>

      <section
        id="sabana-centro"
        className="followup-landing__section followup-landing__section--light"
        aria-labelledby="sabana-centro-title"
      >
        <div className="page-width followup-landing__two-column">
          <div>
            <span className="followup-landing__kicker">¿Qué es Sabana Centro y a quiénes evalúa este portal?</span>
            <h2 id="sabana-centro-title">Una región unida por el territorio y el desarrollo</h2>
            <p>
              Sabana Centro es una subregión clave de Cundinamarca ubicada en la Sabana de Bogotá, integrada por 11 municipios. Aunque cada
              uno tiene sus propias autoridades, comparten retos en movilidad, servicios públicos, medio ambiente y calidad de vida.
            </p>
            <p>
              Desde Sabana Centro Cómo Vamos hacemos seguimiento a las administraciones locales para revisar si sus compromisos se
              convierten en bienestar para la comunidad.
            </p>
          </div>
          <div className="followup-landing__municipalities" aria-labelledby="municipalities-title">
            <h3 id="municipalities-title">Los 11 municipios</h3>
            <ul>
              {municipalities.map((municipality) => (
                <li key={municipality.id}>
                  <span aria-hidden="true">⌖</span>
                  {municipality.nombre}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="plan-de-desarrollo" className="followup-landing__section followup-landing__section--sand" aria-labelledby="plan-title">
        <div className="page-width">
          <div className="followup-landing__section-intro followup-landing__section-intro--left">
            <span className="followup-landing__kicker">El Plan de Desarrollo Municipal (PDM)</span>
            <h2 id="plan-title">¿Qué es el Plan de Desarrollo Municipal y quién lo aprueba?</h2>
            <p>
              El PDM es la hoja de ruta que orienta las decisiones, obras y programas de una alcaldía durante sus cuatro años de gobierno.
              Define qué problemas se quieren resolver, qué metas se esperan alcanzar y con qué recursos públicos se financiarán.
            </p>
          </div>
          <div className="followup-landing__approval-card">
            <h3>
              ¿El alcalde aprueba el plan solo? <mark>¡No!</mark>
            </h3>
            <p>La ley exige que el proyecto sea revisado y debatido con participación de la comunidad y sus representantes.</p>
            <div className="followup-landing__approval-grid">
              <article>
                <span className="followup-landing__icon-box" aria-hidden="true">
                  <svg viewBox="0 0 32 32" role="presentation">
                    <path d="m4 7 8-3 8 3 8-3v21l-8 3-8-3-8 3V7Z" />
                    <path d="M12 4v21M20 7v21" />
                  </svg>
                </span>
                <h4>Consejo Territorial de Planeación</h4>
                <p>
                  Representantes de la comunidad, líderes sociales y sectores del municipio estudian la propuesta y entregan
                  recomendaciones.
                </p>
              </article>
              <article>
                <span className="followup-landing__icon-box" aria-hidden="true">
                  <svg viewBox="0 0 32 32" role="presentation">
                    <path d="M4 13h24L16 6 4 13Z" />
                    <path d="M7 15v9M12 15v9M20 15v9M25 15v9M4 27h24" />
                  </svg>
                </span>
                <h4>Concejo Municipal</h4>
                <p>Los concejales debaten la propuesta, proponen ajustes y votan su aprobación mediante un Acuerdo Municipal.</p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section
        id="como-se-conecta"
        className="followup-landing__section followup-landing__section--light"
        aria-labelledby="connection-title"
      >
        <div className="page-width">
          <div className="followup-landing__section-intro">
            <span className="followup-landing__kicker">El engranaje público: ¿Cómo se conecta todo?</span>
            <h2 id="connection-title">De las grandes promesas a los resultados diarios</h2>
            <p>Para que las metas del municipio no se queden en el papel, la gestión pública avanza en una cadena de cinco pasos.</p>
          </div>
          <ol className="followup-landing__steps followup-landing__steps--five">
            {steps.map((step, index) => (
              <li key={step.number} className={`followup-landing__steps-item followup-landing__steps-item--${index + 1}`}>
                <article>
                  <span className="followup-landing__step-number" aria-hidden="true">
                    {step.number}
                  </span>
                  <span className="followup-landing__step-label">{step.label}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
                {step.arrow ? (
                  <span className={`followup-landing__step-arrow followup-landing__step-arrow--${step.arrow}`} aria-hidden="true">
                    {step.arrow === 'down' ? '↓' : step.arrow === 'left' ? '←' : '→'}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        id="transparencia"
        className="followup-landing__section followup-landing__section--mint"
        aria-labelledby="transparency-title"
      >
        <div className="page-width followup-landing__transparency">
          <div>
            <span className="followup-landing__kicker">Tu derecho a saber: transparencia y control ciudadano</span>
            <h2 id="transparency-title">
              La información pública es <span className="followup-landing__highlight">TUYA</span>: úsala y exige resultados
            </h2>
            <p>
              Por mandato constitucional y legal, las alcaldías deben publicar sus planes de desarrollo, presupuestos anuales y planes de
              acción.
            </p>
            <p>
              Estos documentos suelen ser extensos o usar lenguaje técnico. Por eso, este portal traduce datos complejos a un lenguaje claro
              para que puedas hacer preguntas informadas y vigilar cómo se invierten los recursos de tu municipio.
            </p>
          </div>
        </div>
      </section>

      <section id="mitad-del-camino" className="followup-landing__section followup-landing__section--deep" aria-labelledby="timeline-title">
        <div className="page-width followup-landing__timeline-content">
          <span className="followup-landing__kicker">¿Por qué evaluamos los primeros dos años (2024-2025)?</span>
          <h2 id="timeline-title">Llegamos a la mitad del camino: el momento de evaluar</h2>
          <div className="followup-landing__timeline" aria-label="Línea de tiempo ampliada del mandato entre 2022 y 2029">
            <div className="is-boundary is-edge">
              <strong>2022</strong>
              <span>Contexto previo</span>
            </div>
            <div className="is-boundary">
              <strong>2023</strong>
              <span>Inicio del mandato</span>
            </div>
            <div className="is-evaluated">
              <strong>2024</strong>
              <span>Evaluado</span>
            </div>
            <div className="is-evaluated">
              <strong>2025</strong>
              <span>Evaluado</span>
            </div>
            <div>
              <strong>2026</strong>
              <span>Segunda mitad</span>
            </div>
            <div>
              <strong>2027</strong>
              <span>Segunda mitad</span>
            </div>
            <div className="is-boundary">
              <strong>2028</strong>
              <span>Final del mandato</span>
            </div>
            <div className="is-boundary is-edge">
              <strong>2029</strong>
              <span>Contexto posterior</span>
            </div>
          </div>
          <p>
            Evaluar los Planes de Acción de 2024 y 2025 permite ver con evidencia si las alcaldías avanzan a buen ritmo o si existen
            retrasos en las obras y metas comprometidas.
          </p>
          <button type="button" className="followup-landing__cta followup-landing__cta--light" onClick={onExplore}>
            Consultar el avance de mi municipio <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>
    </div>
  )
}
