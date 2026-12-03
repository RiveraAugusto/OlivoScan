import { describe, expect, it } from 'vitest'
import { calendarMonths } from '../lib/catalog-calendar'

describe('Calendario de las fichas de plagas', () => {
  it('conserva los doce meses y marca únicamente los que figuran en la ficha', () => {
    const calendar = calendarMonths(
      [' ENERO ', 'marzo', 'DICIEMBRE', 'marzo', 'desconocido'],
      'diciembre',
    )
    expect(calendar).toHaveLength(12)
    expect(calendar.filter((month) => month.marked).map((month) => month.name)).toEqual([
      'Enero',
      'Marzo',
      'Diciembre',
    ])
    expect(calendar.filter((month) => month.current).map((month) => month.name)).toEqual([
      'Diciembre',
    ])
  })
  it('no fabrica meses de riesgo cuando la ficha carece de calendario', () => {
    const calendar = calendarMonths(null)
    expect(calendar).toHaveLength(12)
    expect(calendar.some((month) => month.marked || month.current)).toBe(false)
  })
})
