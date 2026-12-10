import { useEffect, type CSSProperties } from 'react'
import type { FilterState } from '../lib/metrics'
import { filteredRecords } from '../lib/metrics'
import type { MunicipalityData } from '../lib/types'
import { DOCUMENT_DEFINITIONS } from '../lib/types'
import { formatNumber } from '../lib/format'

type Props = {
  municipality: MunicipalityData | null
  filters: FilterState
  onClose: () => void
  embedded?: boolean
  accentColor?: string
  position?: { left: number; top: number }
}

export function MunicipalityDetail({ municipality, filters, onClose, embedded = false, accentColor, position }: Props) {
  useEffect(() => {
    if (!municipality) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [municipality, onClose])
  if (!municipality) return null
  const selected = filteredRecords(municipality, filters)
  const get = (kind: string, year: number) =>
    selected.find((item) => item.tipoDocumentoKey === kind && item.anio === year) ??
    municipality.records.find((item) => item.tipoDocumentoKey === kind && item.anio === year)
  const planEjecutadoNoPublicado = municipality.records.some((item) => item.tipoDocumentoKey === 'plan_ejecutado' && item.estado === 0)
  const showPlanDeliveryNote = municipality.entregoPlanEjecutado && planEjecutadoNoPublicado
  const panelStyle =
    embedded && position
      ? ({ '--detail-accent': accentColor ?? '#008997', left: position.left, top: position.top } as CSSProperties)
      : undefined
  return (
    <aside className={`detail-panel ${embedded ? 'detail-panel--map' : ''}`} style={panelStyle} aria-labelledby="detail-title">
      <div className="detail-panel__head">
        <div>
          <span className="eyebrow">Detalle municipal</span>
          <h2 id="detail-title">{municipality.nombre}</h2>
          <div className="detail-panel__meta">
            <div>
              <span>Grupo</span>
              <strong>{municipality.grupo}</strong>
            </div>
            <div>
              <span>Categoría</span>
              <strong>{municipality.categoria}</strong>
            </div>
          </div>
        </div>
        <button className="close-button" type="button" onClick={onClose} aria-label="Cerrar detalle">
          ×
        </button>
      </div>
      <p className="detail-panel__intro">
        Disponibilidad pública de los documentos relacionados con la ejecución del Plan de Desarrollo Municipal 2024-2027.
      </p>
      {showPlanDeliveryNote && <p className="detail-panel__delivery-note">La alcaldía entregó información sobre los planes de acción</p>}
      <div className="detail-matrix">
        {DOCUMENT_DEFINITIONS.map((definition) => (
          <div className="detail-row" key={definition.key}>
            <div className="detail-row__name">{definition.label}</div>
            {[2024, 2025].map((year) => {
              const record = get(definition.key, year)
              const providedButNotPublished =
                definition.key === 'plan_ejecutado' && record?.estado === 0 && municipality.entregoPlanEjecutado
              const label =
                record?.estado === 1
                  ? 'Disponible'
                  : record?.estado === 2
                    ? 'Documento alternativo'
                    : providedButNotPublished
                      ? 'No publicada, pero provista por la alcaldía'
                      : 'No publicada'
              const icon = record?.estado === 1 ? '✓' : record?.estado === 2 ? '◐' : '✗'
              return (
                <div
                  className={`detail-cell detail-cell--${record?.estado ?? 0}${providedButNotPublished ? ' detail-cell--provided' : ''}`}
                  key={year}
                >
                  <span className="detail-cell__year">{year}</span>
                  <strong>
                    {icon} {label}
                  </strong>
                  {record?.estado === 2 && <small>{record.descripcionAlternativa}</small>}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div className="detail-panel__source">
        Fuente: verificación de las páginas web municipales. Fecha de corte: 21 de octubre de 2026.
      </div>
      <span className="sr-only">
        {formatNumber(selected.filter((item) => item.estado === 1).length)} documentos disponibles en el filtro actual
      </span>
    </aside>
  )
}
