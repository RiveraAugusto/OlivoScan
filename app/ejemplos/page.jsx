'use client'
import { useState } from 'react'
import Link from 'next/link'
import CatalogImage from '@/components/ui/CatalogImage'
import ResultContent from '@/components/analisis/ResultContent'
import { CATALOG_IMAGES } from '@/lib/catalog-images'
import { PageHeader, Notice } from '@/components/ui/kit'
const examples = [
  {
    key: 'repilo',
    label: 'Ejemplo de posible afección',
    image: '/images/repilo_olivo.png',
    plaga_detectada: 'Repilo del olivo',
    estado_diagnostico: 'posible_afeccion',
    severidad: 'moderado',
    confianza: 81,
    descripcion:
      'Ejemplo ficticio: se describen manchas circulares oscuras con halo amarillo. Una imagen parecida requiere comprobación profesional.',
    recomendacion:
      '### Observación en campo\n- Revisar otras hojas de la misma parcela.\n- Registrar la distribución de los síntomas.\n### Revisión profesional\nSolicitar valoración agronómica antes de decidir un tratamiento.',
  },
  {
    key: 'sana',
    label: 'Ejemplo sin signos visibles',
    image: '/images/hoja_sana.png',
    plaga_detectada: 'Hoja Sana',
    estado_diagnostico: 'sano',
    severidad: 'no_aplica',
    confianza: 90,
    descripcion:
      'Ejemplo ficticio: en esta presentación no se describen síntomas visibles. Esto no certifica la salud del cultivo.',
    recomendacion:
      '### Seguimiento de observación\n- Mantener la inspección habitual del olivar.\n- Tomar otra fotografía si aparecen síntomas.',
  },
  {
    key: 'incierta',
    label: 'Ejemplo no reconocido',
    image: null,
    plaga_detectada: 'No reconocido',
    estado_diagnostico: 'no_reconocido',
    severidad: 'no_aplica',
    confianza: 0,
    descripcion:
      'Ejemplo ficticio: la evidencia visual no es suficiente para orientar un diagnóstico.',
    recomendacion:
      '### Mejorar la fotografía\n- Enfocar el síntoma con luz uniforme.\n- Solicitar revisión agronómica si persiste la duda.',
  },
]
export default function Page() {
  const [selected, setSelected] = useState('repilo')
  const example = examples.find((e) => e.key === selected)
  return (
    <div className="page examples-page">
      <PageHeader
        eyebrow="GUÍA VISUAL DEL EQUIPO"
        title="Ejemplos de diagnóstico"
        description="Reconozca la nueva presentación con la estructura familiar del proyecto."
        action={
          <Link className="btn btn-primary" href="/analisis">
            Analizar mi propia imagen
          </Link>
        }
      />
      <Notice>
        Demostración educativa. Los textos y porcentajes son ficticios, no se ha consultado a la IA
        ni se guardan muestras en la base de datos.
      </Notice>
      <label htmlFor="example-kind">
        Elegir ejemplo
        <select id="example-kind" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {examples.map((e) => (
            <option key={e.key} value={e.key}>
              {e.label}
            </option>
          ))}
        </select>
      </label>
      <ResultContent
        key={selected}
        analysis={{
          ...example,
          modelo_version: 'Ejemplo ficticio, sin análisis de IA',
          notas: undefined,
          revisiones: undefined,
        }}
        referenceImage={example.image}
        shared
      />
      <section className="stack">
        <h2>Imágenes de referencia del catálogo</h2>
        <p>
          Estas imágenes ya forman parte del proyecto. Son ilustrativas y requieren validación
          agronómica para su uso como referencia fitosanitaria.
        </p>
        <div className="reference-gallery">
          {CATALOG_IMAGES.map((image) => (
            <figure key={image.src} className="panel stack">
              <CatalogImage src={image.src} name={image.name} caption={false} />
              <figcaption>{image.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  )
}
