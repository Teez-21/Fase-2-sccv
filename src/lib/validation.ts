import type { DataBundle, MunicipalityData } from './types'

export function validateMunicipalities(municipalities: MunicipalityData[]): void {
  if (municipalities.length !== 11) throw new Error(`Se esperaban 11 municipios y se encontraron ${municipalities.length}`)
  const ids = new Set<string>()
  let cells = 0
  for (const municipality of municipalities) {
    if (ids.has(municipality.id)) throw new Error(`Municipio duplicado: ${municipality.id}`)
    ids.add(municipality.id)
    if (municipality.records.length !== 8) throw new Error(`El municipio ${municipality.nombre} no tiene 8 celdas documentales`)
    for (const record of municipality.records) {
      cells += 1
      if (![0, 1, 2].includes(record.estado)) throw new Error(`Estado inválido en ${municipality.nombre}`)
      if (record.estado === 2 && !record.descripcionAlternativa) throw new Error(`Alternativo sin descripción en ${municipality.nombre}`)
    }
  }
  if (cells !== 88) throw new Error(`Se esperaban 88 celdas y se encontraron ${cells}`)
}

export function validateBundle(bundle: DataBundle): void {
  validateMunicipalities(bundle.municipios)
}
