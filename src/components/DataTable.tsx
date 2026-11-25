import type { FilterState } from '../lib/metrics'
import { metricsFor, municipalityMatches } from '../lib/metrics'
import type { MunicipalityData } from '../lib/types'

type Props = { municipalities: MunicipalityData[]; filters: FilterState; onSelect: (id: string) => void }

export function DataTable({ municipalities, filters, onSelect }: Props) {
  const rows = municipalities
    .filter((item) => municipalityMatches(item, filters))
    .sort((a, b) => metricsFor(b, filters).available - metricsFor(a, filters).available || a.nombre.localeCompare(b.nombre, 'es'))
  return (
    <div className="table-wrap">
      <table>
        <caption>Disponibilidad documental por municipio</caption>
        <thead>
          <tr>
            <th scope="col">Municipio</th>
            <th scope="col">Grupo</th>
            <th scope="col">Categoría</th>
            <th scope="col">Disponibles</th>
            <th scope="col">Alternativos</th>
            <th scope="col">Detalle</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((municipality) => {
            const metric = metricsFor(municipality, filters)
            return (
              <tr key={municipality.id}>
                <th scope="row">{municipality.nombre}</th>
                <td>{municipality.grupo}</td>
                <td>{municipality.categoria}</td>
                <td>
                  <strong>
                    {metric.available} de {metric.possible}
                  </strong>
                </td>
                <td>{metric.alternatives || '—'}</td>
                <td>
                  <button className="table-link" type="button" onClick={() => onSelect(municipality.id)}>
                    Ver municipio
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
