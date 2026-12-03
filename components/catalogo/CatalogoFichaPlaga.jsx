'use client'
import { useId, useRef, useState } from 'react'
import CatalogImage from '@/components/ui/CatalogImage'
import RecommendationContent from '@/components/analisis/RecommendationContent'
import { Button } from '@/components/ui/kit'
import PlagaCalendar from './PlagaCalendar'

const tabs = [
  { key: 'general', label: 'General' },
  { key: 'sintomas', label: 'Síntomas y entorno' },
  { key: 'tratamiento', label: 'Tratamiento' },
]

export default function CatalogoFichaPlaga({ plaga, currentMonth, canEdit, onEdit, onRemove }) {
  const uid = useId(),
    buttons = useRef([])
  const [active, setActive] = useState('general')
  function navigate(event, index) {
    const target =
      event.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : event.key === 'ArrowLeft'
          ? (index + tabs.length - 1) % tabs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? tabs.length - 1
              : null
    if (target === null) return
    event.preventDefault()
    setActive(tabs[target].key)
    buttons.current[target]?.focus()
  }
  return (
    <article className="panel stack catalog-card catalog-familiar-card">
      <CatalogImage src={plaga.imagen_referencia_url} name={plaga.nombre} />
      <h2>{plaga.nombre}</h2>
      <div className="pest-tabs" role="tablist" aria-label={'Información de ' + plaga.nombre}>
        {tabs.map((tab, index) => (
          <button
            key={tab.key}
            ref={(node) => {
              buttons.current[index] = node
            }}
            type="button"
            role="tab"
            id={uid + '-' + tab.key}
            aria-controls={uid + '-panel-' + tab.key}
            aria-selected={active === tab.key}
            tabIndex={active === tab.key ? 0 : -1}
            onClick={() => setActive(tab.key)}
            onKeyDown={(event) => navigate(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.key}
          role="tabpanel"
          id={uid + '-panel-' + tab.key}
          aria-labelledby={uid + '-' + tab.key}
          hidden={active !== tab.key}
          tabIndex={0}
          className="pest-tab-panel stack"
        >
          {tab.key === 'general' ? (
            <>
              <p>{plaga.descripcion}</p>
              <PlagaCalendar
                name={plaga.nombre}
                months={plaga.meses_riesgo}
                currentMonth={currentMonth}
              />
            </>
          ) : tab.key === 'sintomas' ? (
            <>
              <section className="stack">
                <h3>Síntomas característicos</h3>
                <p className="analysis-reading-field prewrap">{plaga.sintomas}</p>
              </section>
              <section className="stack">
                <h3>Condiciones de desarrollo</h3>
                <p className="analysis-reading-field prewrap">{plaga.condiciones}</p>
              </section>
            </>
          ) : (
            <>
              <section className="stack">
                <h3>Medidas orgánicas / preventivas</h3>
                <div className="analysis-reading-field">
                  <RecommendationContent text={plaga.tratamiento_organico} />
                </div>
              </section>
              <section className="stack">
                <h3>Medidas químicas</h3>
                <div className="analysis-reading-field">
                  <RecommendationContent text={plaga.tratamiento_quimico} />
                </div>
              </section>
              <p className="muted">
                Verifique la etiqueta y la recomendación agronómica antes de aplicar tratamientos.
              </p>
            </>
          )}
        </div>
      ))}
      {canEdit && (
        <div className="actions">
          <Button variant="secondary" onClick={() => onEdit(plaga)}>
            Editar ficha
          </Button>
          <Button variant="danger" onClick={() => onRemove(plaga)}>
            Eliminar ficha
          </Button>
        </div>
      )}
    </article>
  )
}
