import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { buttonDanger, buttonSecondary } from '../components/classes.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import {
  ErrorMessage,
  MissingFabric,
  Page,
  SourceTag,
} from '../components/ui.tsx'
import { deleteFabric } from '../features/fabrics/api.ts'
import {
  compositionText,
  fabricTitle,
  sizeText,
  typeLabel,
} from '../features/fabrics/format.ts'
import { EASE_LABELS, suggest } from '../features/fabrics/suggest.ts'
import type { Fabric } from '../features/fabrics/types.ts'
import { useFabric } from '../features/fabrics/useFabric.ts'

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-3">
      <dt className="flex items-center gap-2 font-medium text-stone-700">
        {label}
      </dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  )
}

function Details({ fabric }: { fabric: Fabric }) {
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const title = fabricTitle(fabric)
  const reason =
    fabric.ease?.source === 'suggested'
      ? suggest(fabric).ease?.reason
      : undefined
  const ideas = suggest(fabric).ideas
  const empty = <span className="text-stone-400">—</span>

  async function remove() {
    setDeleting(true)
    setError(null)
    try {
      await deleteFabric(fabric.id)
      navigate('/telas')
    } catch (e) {
      setError((e as Error).message)
      setDeleting(false)
    }
  }

  return (
    <>
      <Link to="/telas" className="text-sm text-stone-600 hover:text-brand">
        ← Mis telas
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{title}</h1>
        <div className="flex gap-2">
          <Link to={`/telas/${fabric.id}/editar`} className={buttonSecondary}>
            Editar
          </Link>
          <button
            type="button"
            className={buttonDanger}
            onClick={() => setConfirming(true)}
          >
            Eliminar
          </button>
        </div>
      </div>

      <section className="rounded-lg border border-stone-200 bg-white px-5 py-3">
        <h2 className="sr-only">Tus datos</h2>
        <dl className="divide-y divide-stone-100">
          <Row label="Tipo">{typeLabel(fabric.type)}</Row>
          <Row label="Composición">
            {fabric.composition.length
              ? compositionText(fabric.composition)
              : empty}
          </Row>
          <Row label="Color">{fabric.color || empty}</Row>
          <Row label="Cantidad">{sizeText(fabric) || empty}</Row>
          <Row label="Dónde la compraste">
            {fabric.store || (!fabric.storeUrl && empty)}
            {fabric.storeUrl && (
              <>
                {fabric.store && ' · '}
                <a
                  href={fabric.storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand underline"
                >
                  Ver en la tienda
                </a>
              </>
            )}
          </Row>
          {fabric.notes && (
            <Row label="Notas">
              <span className="whitespace-pre-line">{fabric.notes}</span>
            </Row>
          )}
        </dl>
      </section>

      <section className="rounded-lg border border-amber-200 bg-amber-50/40 px-5 py-3">
        <h2 className="pt-2 text-lg font-semibold">Para trabajarla</h2>
        <dl className="divide-y divide-amber-100">
          <Row
            label={
              <>
                Facilidad{' '}
                {fabric.ease && <SourceTag source={fabric.ease.source} />}
              </>
            }
          >
            {fabric.ease ? (
              <>
                {EASE_LABELS[fabric.ease.value]}
                {reason && (
                  <span className="block text-sm text-stone-600">{reason}</span>
                )}
              </>
            ) : (
              empty
            )}
          </Row>
          <Row
            label={
              <>
                Lavado{' '}
                {fabric.care && <SourceTag source={fabric.care.source} />}
              </>
            }
          >
            {fabric.care?.value || empty}
          </Row>
          <Row
            label={
              <>
                Encogimiento{' '}
                {fabric.measuredShrinkage !== null ? (
                  <SourceTag source="mine" />
                ) : (
                  fabric.shrinkage && (
                    <SourceTag source={fabric.shrinkage.source} />
                  )
                )}
              </>
            }
          >
            {fabric.measuredShrinkage !== null ? (
              <>
                {fabric.measuredShrinkage}% medido
                {fabric.shrinkage && (
                  <span className="text-stone-600">
                    {' '}
                    (estimado {fabric.shrinkage.value})
                  </span>
                )}
              </>
            ) : fabric.shrinkage ? (
              <>
                {fabric.shrinkage.value}
                <span className="block text-sm text-stone-600">
                  Prelávala antes de cortar y anota cuánto se achicó.
                </span>
              </>
            ) : (
              empty
            )}
          </Row>
          {ideas.length > 0 && (
            <Row
              label={
                <>
                  Ideas de proyectos <SourceTag source="suggested" />
                </>
              }
            >
              <ul className="list-disc pl-5">
                {ideas.map((idea) => (
                  <li key={idea}>{idea}</li>
                ))}
              </ul>
            </Row>
          )}
        </dl>
      </section>

      <ConfirmDialog
        open={confirming}
        title={`¿Eliminar ${title}?`}
        message="Se borra del inventario y no se puede deshacer."
        confirmLabel="Eliminar tela"
        busy={deleting}
        error={error}
        onConfirm={remove}
        onCancel={() => {
          setConfirming(false)
          setError(null)
        }}
      />
    </>
  )
}

export default function FabricDetailPage() {
  const { id } = useParams()
  const state = useFabric(id)
  if (state.kind === 'missing') return <MissingFabric />
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-stone-600">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && <Details fabric={state.fabric} />}
    </Page>
  )
}
