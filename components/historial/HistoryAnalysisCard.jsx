'use client'
import { useId, useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff, FileText, Share2, Trash2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/lib/client-api'
import { generarPDF } from '@/lib/pdf'
import { estadoRevision } from '@/lib/contracts'
import AnalysisDetails from '@/components/analisis/AnalysisDetails'
import ShareDialog from '@/components/analisis/ShareDialog'
import PrivateImage from '@/components/ui/PrivateImage'
import { Button, Modal, Notice, StatusTag, fecha } from '@/components/ui/kit'

export default function HistoryAnalysisCard({ analysis, selected, onSelect, multiple, onRetired }) {
  const uid = useId(),
    { objUsuario, objPerfil } = useAuth()
  const [expanded, setExpanded] = useState(false),
    [share, setShare] = useState(false),
    [retire, setRetire] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null)
  const owner = analysis.usuario_id === objUsuario?.id
  async function download() {
    setBusy(true)
    setError(null)
    try {
      await generarPDF(analysis, objPerfil?.nombre)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function withdraw() {
    setBusy(true)
    setError(null)
    try {
      await api('/api/historial?id=' + analysis.id, { method: 'DELETE' })
      setRetire(false)
      onRetired()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <article className={'history-analysis-card' + (expanded ? ' is-expanded' : '')}>
      <div className="history-analysis-header">
        {onSelect && multiple && (
          <label className="history-analysis-select">
            <span className="sr-only">Seleccionar {analysis.plaga_detectada} para comparar</span>
            <input type="checkbox" checked={selected} onChange={() => onSelect(analysis)} />
          </label>
        )}
        <div className="history-analysis-thumbnail">
          <PrivateImage src={analysis.imagen_url} alt="Muestra de olivo del historial" />
        </div>
        <div className="history-analysis-heading">
          <h2>{analysis.plaga_detectada}</h2>
          <p className="history-analysis-date">{fecha(analysis.creado_en)}</p>
          <div className="history-analysis-badges">
            <StatusTag state={analysis.severidad} />
            <span
              className="history-confidence"
              title="Estimación del modelo, no precisión validada"
            >
              {Number(analysis.confianza).toFixed(1)}% Confianza
            </span>
          </div>
          <p className="history-analysis-parcel">
            <strong>Parcela:</strong>{' '}
            {analysis.parcela
              ? analysis.parcela.codigo + ' · ' + analysis.parcela.nombre
              : 'Histórico sin parcela'}
            {' · '}
            {analysis.olivo ? 'Olivo: ' + analysis.olivo.codigo : 'Olivo no identificado'}
          </p>
        </div>
      </div>
      <div className="history-analysis-actions">
        <button
          type="button"
          className="history-icon-button"
          aria-label={expanded ? 'Ocultar detalles' : 'Ver recomendaciones y notas'}
          aria-expanded={expanded}
          aria-controls={uid + '-details'}
          title={expanded ? 'Ocultar detalles' : 'Ver recomendaciones y notas'}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? <EyeOff size={23} /> : <Eye size={23} />}
        </button>
        <button
          type="button"
          className="history-icon-button"
          aria-label="Exportar a PDF"
          title="Exportar a PDF"
          disabled={busy}
          onClick={download}
        >
          <FileText size={23} />
        </button>
        {owner && (
          <>
            <button
              type="button"
              className="history-icon-button"
              aria-label="Compartir muestra"
              title="Compartir muestra"
              onClick={() => setShare(true)}
            >
              <Share2 size={23} />
            </button>
            <button
              type="button"
              className="history-icon-button history-icon-danger"
              aria-label="Retirar muestra del historial"
              title="Retirar muestra del historial"
              disabled={busy}
              onClick={() => setRetire(true)}
            >
              <Trash2 size={23} />
            </button>
          </>
        )}
      </div>
      {error && <Notice type="error">{error}</Notice>}
      <div id={uid + '-details'} hidden={!expanded} className="history-analysis-details">
        <AnalysisDetails analysis={analysis} headingLevel={3} />
        <div className="history-analysis-followup">
          <StatusTag state={estadoRevision(analysis)} />
          <Link className="btn btn-secondary" href={'/analisis/' + analysis.id}>
            Ver muestra
          </Link>
        </div>
        <p className="muted history-analysis-disclaimer">
          Las recomendaciones son preliminares. Requieren revisión agronómica antes de aplicar
          tratamientos; la confianza no equivale a precisión validada.
        </p>
      </div>
      {onSelect && !multiple && (
        <div className="history-reference-action">
          <Button variant="secondary" onClick={() => onSelect(analysis)}>
            Elegir como referencia
          </Button>
        </div>
      )}
      {owner && (
        <>
          <ShareDialog analysis={analysis} open={share} onClose={() => setShare(false)} />
          <Modal
            open={retire}
            onClose={() => setRetire(false)}
            title="Retirar muestra del historial"
          >
            <div className="stack">
              <p>
                La muestra se ocultará del historial y sus enlaces se revocarán. Los datos y las
                revisiones se conservarán para trazabilidad.
              </p>
              {error && <Notice type="error">{error}</Notice>}
              <Button variant="danger" disabled={busy} onClick={withdraw}>
                Confirmar retirada
              </Button>
            </div>
          </Modal>
        </>
      )}
    </article>
  )
}
