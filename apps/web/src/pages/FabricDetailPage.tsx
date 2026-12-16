import { useState, type ReactNode } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Copy,
  Pencil,
  ShoppingBag,
  Trash2,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  buttonDanger,
  buttonPrimary,
  buttonSecondary,
  card,
} from '../components/classes.ts'
import { commonFacts } from '../components/commonDraft.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import {
  ErrorMessage,
  MissingFabric,
  Page,
  SourceTag,
} from '../components/ui.tsx'
import {
  createFabric,
  deleteFabric,
  toInput,
  updateFabric,
} from '../features/fabrics/api.ts'
import {
  DRAPE_LABELS,
  PRINT_LABELS,
  SHEERNESS_LABELS,
  STRUCTURE_LABELS,
  WEIGHT_LABELS,
  stretchText,
} from '../features/fabrics/catalog.ts'
import {
  compositionText,
  fabricTitle,
  sizeText,
  typeLabel,
} from '../features/fabrics/format.ts'
import Gallery from '../components/photos/Gallery.tsx'
import MeterLog from '../features/fabrics/MeterLog.tsx'
import { stockMeters } from '../features/fabrics/stock.ts'
import { useProjects } from '../features/projects/api.ts'
import { LeftText, UsedInList } from '../features/projects/UsedIn.tsx'
import { projectsUsing, usedMeters } from '../features/projects/usage.ts'
import { EASE_LABELS, suggest } from '../features/fabrics/suggest.ts'
import type { Fabric } from '../features/fabrics/types.ts'
import { useFabric } from '../features/fabrics/useFabric.ts'

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-3">
      <dt className="flex items-center gap-2 font-medium text-muted">
        {label}
      </dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  )
}

function Details({ initial }: { initial: Fabric }) {
  const navigate = useNavigate()
  const [fabric, setFabric] = useState(initial)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const title = fabricTitle(fabric)
  const projects = useProjects()
  const used = usedMeters(fabric.id, projects)
  const usedIn = projectsUsing(fabric.id, 'fabric', projects)
  const suggestion = suggest(fabric)
  const reason =
    fabric.ease?.source === 'suggested' ? suggestion.ease?.reason : undefined
  const empty = <span className="text-muted">—</span>
  const weight = [
    fabric.weight ? WEIGHT_LABELS[fabric.weight] : '',
    fabric.gsm !== null ? `${fabric.gsm} g/m²` : '',
  ]
    .filter(Boolean)
    .join(' · ')
  // How it is (CO-41): only what is known.
  const looks = (
    [
      ['Tejido', fabric.structure && STRUCTURE_LABELS[fabric.structure]],
      ['Estampado', fabric.print && PRINT_LABELS[fabric.print]],
      ['Elasticidad', stretchText(fabric.stretchPercent)],
      [
        'Caída y transparencia',
        [
          fabric.drape ? DRAPE_LABELS[fabric.drape] : '',
          fabric.sheerness ? SHEERNESS_LABELS[fabric.sheerness] : '',
        ]
          .filter(Boolean)
          .join(' · '),
      ],
    ] as [string, string | null][]
  ).filter((row): row is [string, string] => Boolean(row[1]))

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const toggleArchived = () =>
    run(async () =>
      setFabric(
        await updateFabric(fabric.id, {
          ...toInput(fabric),
          archived: !fabric.archived,
        }),
      ),
    )

  const duplicate = () =>
    run(async () => {
      // Photos are not shared between fabrics: the copy starts without them.
      const copy = await createFabric({
        ...toInput(fabric),
        name: `${title} (copia)`,
        photos: [],
        log: [],
        archived: false,
      })
      navigate(`/telas/${copy.id}/editar`)
    })

  async function remove() {
    setBusy(true)
    setDialogError(null)
    try {
      await deleteFabric(fabric.id)
      navigate('/telas')
    } catch (e) {
      setDialogError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <Link
        to="/telas"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Telas
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {fabric.archived && (
            <p className="mt-1 text-sm font-medium text-muted">Archivada</p>
          )}
          {fabric.wish && (
            <p className="mt-1 text-sm font-medium text-brand">
              En tu lista de deseos
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {fabric.wish && (
            <button
              type="button"
              className={buttonPrimary}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await updateFabric(fabric.id, {
                    ...toInput(fabric),
                    wish: false,
                  })
                  navigate(`/telas/${fabric.id}/editar`)
                })
              }
            >
              <ShoppingBag className="size-4" aria-hidden />
              Ya la compré
            </button>
          )}
          <Link to={`/telas/${fabric.id}/editar`} className={buttonSecondary}>
            <Pencil className="size-4" aria-hidden />
            Editar
          </Link>
          <button
            type="button"
            className={buttonSecondary}
            onClick={duplicate}
            disabled={busy}
          >
            <Copy className="size-4" aria-hidden />
            Duplicar
          </button>
          <button
            type="button"
            className={buttonSecondary}
            onClick={toggleArchived}
            disabled={busy}
          >
            {fabric.archived ? (
              <ArchiveRestore className="size-4" aria-hidden />
            ) : (
              <Archive className="size-4" aria-hidden />
            )}
            {fabric.archived ? 'Desarchivar' : 'Archivar'}
          </button>
          <button
            type="button"
            className={buttonDanger}
            onClick={() => setConfirming(true)}
            disabled={busy}
          >
            <Trash2 className="size-4" aria-hidden />
            Eliminar
          </button>
        </div>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Gallery photos={fabric.photos} title={title} />
        <section className={`${card} px-5 py-2`}>
          <h2 className="sr-only">Tus datos</h2>
          <dl className="divide-y divide-line">
            <Row label="Tipo">{typeLabel(fabric.type)}</Row>
            <Row label="Composición">
              {fabric.composition.length
                ? compositionText(fabric.composition)
                : empty}
            </Row>
            <Row label="Color">{fabric.color || empty}</Row>
            <Row label="Cantidad">
              {sizeText(fabric) || empty}
              <LeftText total={stockMeters(fabric)} used={used} unit="m" />
            </Row>
            {usedIn.length > 0 && (
              <Row label="Usada en">
                <UsedInList projects={usedIn} />
              </Row>
            )}
            <Row label="Peso">{weight || empty}</Row>
            {looks.map(([label, value]) => (
              <Row key={label} label={label}>
                {value}
              </Row>
            ))}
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
            {commonFacts(fabric, 'Precio por metro').map(([label, value]) => (
              <Row key={label} label={label}>
                {value}
              </Row>
            ))}
            {fabric.notes && (
              <Row label="Notas">
                <span className="whitespace-pre-line">{fabric.notes}</span>
              </Row>
            )}
          </dl>
        </section>
      </div>

      {!fabric.wish && (
        <MeterLog
          fabric={fabric}
          busy={busy}
          onSave={async (change) => {
            setBusy(true)
            try {
              setFabric(
                await updateFabric(fabric.id, {
                  ...toInput(fabric),
                  ...change,
                }),
              )
            } finally {
              setBusy(false)
            }
          }}
        />
      )}

      <section className="rounded-xl border border-hint-line bg-hint px-5 py-3">
        <h2 className="pt-2 text-lg font-semibold">Para trabajarla</h2>
        <dl className="divide-y divide-hint-line">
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
                  <span className="block text-sm text-muted">{reason}</span>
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
                  <span className="text-muted">
                    {' '}
                    (estimado {fabric.shrinkage.value})
                  </span>
                )}
              </>
            ) : fabric.shrinkage ? (
              <>
                {fabric.shrinkage.value}
                <span className="block text-sm text-muted">
                  Prelávala antes de cortar y anota cuánto se achicó.
                </span>
              </>
            ) : (
              empty
            )}
          </Row>
          {suggestion.ideas.length > 0 && (
            <Row
              label={
                <>
                  Ideas de proyectos <SourceTag source="suggested" />
                </>
              }
            >
              <ul className="list-disc pl-5">
                {suggestion.ideas.map((idea) => (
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
        message="Se borra del inventario junto con sus fotos y no se puede deshacer. Si solo ya no la usas, puedes archivarla."
        confirmLabel="Eliminar tela"
        busy={busy}
        error={dialogError}
        onConfirm={remove}
        onCancel={() => {
          setConfirming(false)
          setDialogError(null)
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
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <Details key={state.item.id} initial={state.item} />
      )}
    </Page>
  )
}
