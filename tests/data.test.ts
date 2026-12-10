import { describe, expect, it } from 'vitest'
import data from '../src/data/disponibilidad.json'
import { metricsFor, type FilterState } from '../src/lib/metrics'
import { validateMunicipalities } from '../src/lib/validation'
import type { DataBundle } from '../src/lib/types'

const bundle = data as DataBundle
const base: FilterState = { anio: 'ambos', grupo: 'todos', categoria: 'todos', tipo: 'todos', modo: 'normal' }

const complete: FilterState = { ...base, modo: 'contrastacion' }

describe('pipeline de disponibilidad', () => {
  it('valida exactamente 11 municipios, 88 celdas y los estados documentales', () => {
    expect(() => validateMunicipalities(bundle.municipios)).not.toThrow()
    expect(bundle.municipios).toHaveLength(11)
    expect(bundle.municipios.flatMap((municipality) => municipality.records)).toHaveLength(88)
  })

  it('rechaza estados fuera de 0, 1 y 2', () => {
    const copy = structuredClone(bundle.municipios)
    copy[0].records[0].estado = 3 as never
    expect(() => validateMunicipalities(copy)).toThrow(/Estado inválido/)
  })

  it('rechaza municipios duplicados y alternativos sin descripción', () => {
    const duplicate = structuredClone(bundle.municipios)
    duplicate[1].id = duplicate[0].id
    expect(() => validateMunicipalities(duplicate)).toThrow(/duplicado/)
    const noDescription = structuredClone(bundle.municipios)
    const record = noDescription.find((municipality) => municipality.id === '25126')!.records.find((item) => item.estado === 2)!
    delete record.descripcionAlternativa
    expect(() => validateMunicipalities(noDescription)).toThrow(/Alternativo sin descripción/)
  })

  it('normaliza Cajicá, Sopó y Tabio con 8 registros cada uno', () => {
    expect(bundle.municipios.map((item) => item.nombre)).toContain('Cajicá')
    expect(bundle.municipios.map((item) => item.nombre)).toContain('Sopó')
    expect(bundle.municipios.map((item) => item.nombre)).toContain('Tabio')
    expect(bundle.municipios.every((item) => item.records.length === 8)).toBe(true)
  })

  it('conserva la confirmación de entrega de planes ejecutados por municipio', () => {
    const expected: Record<string, boolean> = {
      '25175': false,
      '25126': true,
      '25899': false,
      '25200': false,
      '25817': true,
      '25295': true,
      '25486': true,
      '25758': true,
      '25214': true,
      '25785': false,
      '25799': true,
    }
    for (const municipality of bundle.municipios) expect(municipality.entregoPlanEjecutado).toBe(expected[municipality.id])
  })
})

describe('conteos por filtro', () => {
  it('coincide con los conteos completos del brief', () => {
    const expected: Record<string, number> = {
      '25758': 8,
      '25175': 7,
      '25214': 7,
      '25799': 7,
      '25817': 5,
      '25200': 4,
      '25899': 3,
      '25126': 3,
      '25295': 2,
      '25486': 0,
      '25785': 2,
    }
    for (const municipality of bundle.municipios) expect(metricsFor(municipality, complete).available).toBe(expected[municipality.id])
  })

  it('calcula el modo normal sobre cuatro documentos', () => {
    const expected: Record<string, number> = {
      '25175': 4,
      '25126': 3,
      '25899': 1,
      '25200': 2,
      '25817': 3,
      '25295': 0,
      '25486': 0,
      '25758': 4,
      '25214': 4,
      '25785': 0,
      '25799': 3,
    }
    for (const municipality of bundle.municipios) expect(metricsFor(municipality, base).available).toBe(expected[municipality.id])
  })

  it('reduce el denominador al filtrar por año', () => {
    const filtered = { ...base, anio: '2024' as const }
    expect(metricsFor(bundle.municipios.find((item) => item.id === '25758')!, filtered)).toMatchObject({ available: 2, possible: 2 })
  })
})
