import { parsearTextoRecomendacion } from '@/lib/recomendaciones'
function Inline({ fragments }) {
  return fragments.map((f, i) =>
    f.negrita ? (
      <strong key={i}>{f.texto}</strong>
    ) : f.cursiva ? (
      <em key={i}>{f.texto}</em>
    ) : (
      <span key={i}>{f.texto}</span>
    ),
  )
}
export default function RecommendationContent({ text }) {
  const blocks = parsearTextoRecomendacion(text)
  return (
    <div className="recommendation-content stack">
      {blocks.map((b, i) =>
        b.tipo === 'titulo' ? (
          <h3 key={i}>
            <Inline fragments={b.fragmentos} />
          </h3>
        ) : b.tipo === 'lista' ? (
          <ul key={i}>
            {b.elementos.map((item, j) => (
              <li key={j}>
                <Inline fragments={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <Inline fragments={b.fragmentos} />
          </p>
        ),
      )}
    </div>
  )
}
