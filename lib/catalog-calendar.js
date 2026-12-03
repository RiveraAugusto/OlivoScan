export const MESES_DEL_ANIO = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

function normalizeMonth(value) {
  return typeof value === 'string'
    ? value
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('es')
    : ''
}

// Marca únicamente los meses guardados; una celda vacía no implica ausencia de riesgo.
export function calendarMonths(months = [], currentMonth = '') {
  const recorded = new Set((Array.isArray(months) ? months : []).map(normalizeMonth))
  return MESES_DEL_ANIO.map((name) => ({
    name,
    abbreviation: name.slice(0, 3),
    marked: recorded.has(normalizeMonth(name)),
    current: normalizeMonth(name) === normalizeMonth(currentMonth),
  }))
}
