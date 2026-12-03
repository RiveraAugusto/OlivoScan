'use client'
import { Activity, ShieldAlert, Leaf } from 'lucide-react'
import RecommendationContent from './RecommendationContent'
import CatalogImage from '@/components/ui/CatalogImage'
import PrivateImage from '@/components/ui/PrivateImage'
import { Notice, StatusTag, fecha } from '@/components/ui/kit'
export function ReviewVersions({ revisions = [] }) {
  if (!revisions.length)
    return <p className="muted">Todavía no se ha emitido una revisión profesional.</p>
  const labels = {
    confirmada: 'Diagnóstico confirmado',
    corregida: 'Diagnóstico corregido',
    no_concluyente: 'Resultado no concluyente',
  }
  return (
    <div className="stack">
      {[...revisions]
        .sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en))
        .map((r) => (
          <article key={r.id} className="review-version stack">
            <div className="actions">
              <strong>{labels[r.conclusion]}</strong>
              <span className="tag">Versión {r.version}</span>
            </div>
            <p>
              {r.autor_nombre} · {fecha(r.creado_en)}
            </p>
            {r.plaga_corregida && (
              <p>
                <strong>Conclusión corregida:</strong> {r.plaga_corregida}
              </p>
            )}
            <p className="prewrap">{r.observaciones}</p>
            {r.revision_anterior_id && (
              <p className="muted">
                Rectifica una versión anterior, que permanece en el historial.
              </p>
            )}
          </article>
        ))}
    </div>
  )
}
export default function ResultContent({
  analysis: a,
  shareToken,
  shared = false,
  referenceImage = null,
}) {
  const revisions = shared ? a.revisiones : (a.solicitudes || []).flatMap((s) => s.revisiones || [])
  return (
    <div className="stack diagnosis-context">
      <div
        className={
          'diagnosis-overview' +
          ((referenceImage || a.imagen_url || a.tiene_imagen) && a.plaga_detectada !== undefined
            ? ''
            : ' diagnosis-single')
        }
      >
        <div className="stack diagnosis-visual">
          {referenceImage ? (
            <div className="panel">
              <CatalogImage src={referenceImage} name={a.plaga_detectada} />
            </div>
          ) : (
            (a.imagen_url || a.tiene_imagen) && (
              <div className="panel result-photo">
                <PrivateImage
                  src={shared ? '/api/compartido/imagen' : a.imagen_url}
                  shareToken={shareToken}
                  alt="Fotografía analizada de la muestra de olivo"
                />
              </div>
            )
          )}
          {!shared && !referenceImage && !a.imagen_url && (
            <Notice>
              La imagen histórica requiere migración a almacenamiento privado para volver a
              mostrarse.
            </Notice>
          )}
          {a.parcela && (
            <p>
              <strong>Parcela:</strong> {a.parcela.codigo} · {a.parcela.nombre}
              {a.olivo && (
                <>
                  {' '}
                  · <strong>Olivo:</strong> {a.olivo.codigo}
                </>
              )}
            </p>
          )}
          {!shared && !a.parcela && (
            <Notice>
              Registro histórico sin parcela asignada. Puede asociarlo sin alterar el diagnóstico
              original.
            </Notice>
          )}
        </div>
        {a.plaga_detectada !== undefined && (
          <section className="panel stack diagnosis-summary" aria-label="Resumen del diagnóstico">
            <div className="kicker">
              <Leaf size={18} aria-hidden="true" /> Resultado detectado · IA
            </div>
            <div className="actions">
              <StatusTag state={a.estado_diagnostico} />
              {a.severidad && (
                <span className="severity-label">
                  <ShieldAlert size={18} aria-hidden="true" /> Severidad:{' '}
                  <StatusTag state={a.severidad} />
                </span>
              )}
            </div>
            <h2>
              {a.plaga_detectada === 'Hoja Sana'
                ? 'Sin signos visibles de afección'
                : a.plaga_detectada}
            </h2>
            {a.estado_diagnostico === 'no_reconocido' && (
              <Notice>
                La imagen no permite una conclusión. Esto no significa que el olivo esté sano. Tome
                otra fotografía o solicite revisión agronómica.
              </Notice>
            )}
            <div className="diagnosis-detail">
              <h3>Detalle y síntomas del diagnóstico</h3>
              <p className="prewrap">{a.descripcion}</p>
            </div>
            {a.estado_diagnostico !== 'no_reconocido' && (
              <div className="diagnosis-confidence">
                <div className="metric-heading">
                  <Activity size={20} aria-hidden="true" />
                  <h3>Confianza declarada por el modelo</h3>
                </div>
                {Number.isFinite(Number(a.confianza)) && a.confianza !== null ? (
                  <>
                    <strong className="confidence-value">
                      {Math.min(100, Math.max(0, Number(a.confianza))).toFixed(1)} %
                    </strong>
                    <progress
                      aria-label="Confianza declarada por el modelo"
                      max="100"
                      value={Math.min(100, Math.max(0, Number(a.confianza)))}
                    />
                  </>
                ) : (
                  <p>No registrada</p>
                )}
                <p className="muted">
                  No equivale a precisión medida ni a confirmación profesional.
                </p>
              </div>
            )}
            <p className="muted">
              Modelo: {a.modelo_version || 'No registrado'} · {fecha(a.creado_en)}
            </p>
          </section>
        )}
      </div>
      {!shared && a.procesamiento_imagen?.width && (
        <details className="image-processing-detail">
          <summary>Información técnica de la fotografía</summary>
          <p className="muted">
            Copia procesada: {a.procesamiento_imagen.width} × {a.procesamiento_imagen.height}{' '}
            píxeles · {(a.procesamiento_imagen.bytes / 1024 / 1024).toFixed(2)} MiB. Entrada
            recibida por el servidor: {a.procesamiento_imagen.original_width} ×{' '}
            {a.procesamiento_imagen.original_height} píxeles.
          </p>
        </details>
      )}
      {a.advertencias_imagen?.length > 0 && <Notice>{a.advertencias_imagen.join(' ')}</Notice>}
      {a.recomendacion !== undefined && (
        <section className="panel stack">
          <h2>Orientaciones preliminares</h2>
          <RecommendationContent text={a.recomendacion} />
          <p className="muted">
            Consulte con un especialista antes de aplicar productos o tratamientos.
          </p>
        </section>
      )}
      {a.notas !== undefined && (shared || a.notas || a.plaga_corregida) && (
        <section className="panel stack">
          <h2>Observaciones del agricultor</h2>
          {a.notas && <p className="prewrap">{a.notas}</p>}
          {a.plaga_corregida && (
            <p>
              <strong>Corrección comunicada por el agricultor:</strong> {a.plaga_corregida}
            </p>
          )}
          <p className="muted">
            Estas observaciones no modifican el diagnóstico de IA ni constituyen una revisión
            profesional.
          </p>
        </section>
      )}
      {(!shared || a.revisiones !== undefined) && (
        <section className="panel stack">
          <div className="kicker">AUTORÍA Y TRAZABILIDAD</div>
          <h2>Revisión agronómica</h2>
          <ReviewVersions revisions={revisions || []} />
        </section>
      )}
    </div>
  )
}
