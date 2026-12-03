import { calendarMonths } from '@/lib/catalog-calendar'

export default function PlagaCalendar({ name, months, currentMonth }) {
  const calendar = calendarMonths(months, currentMonth)
  return (
    <section className="pest-calendar">
      <h3>Meses de mayor riesgo de infección</h3>
      <ul className="pest-calendar-grid" aria-label={'Calendario de riesgo de ' + name}>
        {calendar.map((month) => (
          <li
            key={month.name}
            className={
              'pest-calendar-month' +
              (month.marked ? ' is-marked' : '') +
              (month.current ? ' is-current' : '')
            }
            aria-label={
              month.name +
              ': ' +
              (month.marked ? 'mes marcado en la ficha' : 'sin marca en la ficha') +
              (month.current ? '; mes actual' : '')
            }
            title={month.name + (month.marked ? ': marcado en la ficha' : ': sin marca')}
          >
            <abbr title={month.name}>{month.abbreviation}</abbr>
          </li>
        ))}
      </ul>
      <p className="pest-calendar-legend">
        <span>
          <i aria-hidden="true" />
          Mes indicado en la ficha
        </span>
        <span>
          <i className="unmarked" aria-hidden="true" />
          Sin marca
        </span>
      </p>
      <p className="muted pest-calendar-note">
        {calendar.some((month) => month.marked)
          ? 'Calendario de referencia; requiere interpretación local.'
          : 'Sin meses de riesgo registrados en esta ficha.'}{' '}
        No es una predicción climática. Un mes sin marca no significa ausencia de plagas.
      </p>
    </section>
  )
}
