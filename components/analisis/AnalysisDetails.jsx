import RecommendationContent from './RecommendationContent'

// La misma lectura se utiliza en el resultado, el historial y los enlaces autorizados.
export default function AnalysisDetails({ analysis, shared = false, headingLevel = 2 }) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2'
  return (
    <div className="analysis-reading">
      {(!shared || analysis.descripcion !== undefined) && (
        <section className="analysis-reading-section">
          <Heading>Descripción del diagnóstico</Heading>
          <div className="analysis-reading-field prewrap">
            {analysis.descripcion || 'Sin información descriptiva provista.'}
          </div>
        </section>
      )}
      {(!shared || analysis.notas !== undefined) && (
        <section className="analysis-reading-section">
          <Heading>Notas de campo registradas</Heading>
          <div className="analysis-reading-field">
            <p className={'prewrap' + (analysis.notas ? '' : ' empty-field')}>
              {analysis.notas || 'No se registraron notas de campo para esta evaluación.'}
            </p>
            {analysis.plaga_corregida && (
              <p className="farmer-suggestion">
                <strong>Corrección sugerida por el agricultor:</strong> {analysis.plaga_corregida}
              </p>
            )}
          </div>
        </section>
      )}
      {(!shared || analysis.recomendacion !== undefined) && (
        <section className="analysis-reading-section">
          <Heading>Recomendaciones de tratamiento generadas por IA</Heading>
          <div
            className="analysis-reading-field analysis-treatment-field"
            role="region"
            aria-label="Contenido de recomendaciones de tratamiento"
            tabIndex={0}
          >
            {analysis.recomendacion?.trim() ? (
              <RecommendationContent text={analysis.recomendacion} />
            ) : (
              <p className="empty-field">
                No se registraron recomendaciones de tratamiento para esta evaluación.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
