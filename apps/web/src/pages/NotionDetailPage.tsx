import { useState, type ReactNode } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Copy,
  Minus,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  buttonDanger,
  buttonSecondary,
  card,
  iconButton,
} from '../components/classes.ts'
import { commonFacts } from '../components/commonDraft.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import Gallery from '../components/photos/Gallery.tsx'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import {
  createNotion,
  deleteNotion,
  updateNotion,
  useNotion,
} from '../features/notions/api.ts'
import {
  categoryLabel,
  fieldsFor,
  findCategory,
} from '../features/notions/catalog.ts'
import {
  amountText,
  mainUnit,
  notionTitle,
  step,
  withUsed,
} from '../features/notions/format.ts'
import { useProjects } from '../features/projects/api.ts'
import { LeftText, UsedInList } from '../features/projects/UsedIn.tsx'
import { projectsUsing, usedAmount } from '../features/projects/usage.ts'
import type { Notion } from '../features/notions/types.ts'

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-3">
      <dt className="font-medium text-muted">{label}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  )
}

function Details({ initial }: { initial: Notion }) {
  const navigate = useNavigate()
  const [notion, setNotion] = useState(initial)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const title = notionTitle(notion)
  const projects = useProjects()
  const used = usedAmount(notion.id, projects)
  const usedIn = projectsUsing(notion.id, 'notion', projects)
  const main = mainUnit(notion)
  const format = findCategory(notion.category).formats?.find(
    (f) => f.id === notion.format,
  )
  const { details } = fieldsFor(notion.category, notion.format)
  const down = step(notion, -1)
  const up = step(notion, 1)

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
  const save = (input: ReturnType<typeof toInput<Notion>>) =>
    run(async () => setNotion(await updateNotion(notion.id, input)))
  const duplicate = () =>
    run(async () => {
      // Photos are not shared between items: the copy starts without them.
      const copy = await createNotion({
        ...toInput(notion),
        name: `${title} (copia)`,
        photos: [],
        archived: false,
      })
      navigate(`/merceria/${copy.id}/editar`)
    })

  async function remove() {
    setBusy(true)
    setDialogError(null)
    try {
      await deleteNotion(notion.id)
      navigate('/merceria')
    } catch (e) {
      setDialogError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <Link
        to="/merceria"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Mercería
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {notion.archived && (
            <p className="mt-1 text-sm font-medium text-muted">Archivada</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/merceria/${notion.id}/editar`}
            className={buttonSecondary}
          >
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
            onClick={() =>
              save({ ...toInput(notion), archived: !notion.archived })
            }
            disabled={busy}
          >
            {notion.archived ? (
              <ArchiveRestore className="size-4" aria-hidden />
            ) : (
              <Archive className="size-4" aria-hidden />
            )}
            {notion.archived ? 'Desarchivar' : 'Archivar'}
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
        <Gallery photos={notion.photos} title={title} />
        <div className="space-y-4">
          <section
            className={`${card} flex items-center justify-between gap-4 p-5`}
            aria-label="Cuánto tienes"
          >
            <div>
              <p className="text-sm text-muted">Cuánto tienes</p>
              <p className="text-2xl font-semibold" aria-live="polite">
                {amountText(withUsed(notion, used)) || 'Sin dato'}
              </p>
              {main.key !== 'fullness' && (
                <LeftText
                  total={notion[main.key]}
                  used={used}
                  unit={main.unit}
                />
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className={iconButton}
                aria-label="Restar uno"
                title="Restar"
                disabled={busy || !down}
                onClick={() => down && save(down)}
              >
                <Minus className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                className={iconButton}
                aria-label="Sumar uno"
                title="Sumar"
                disabled={busy || !up}
                onClick={() => up && save(up)}
              >
                <Plus className="size-5" aria-hidden />
              </button>
            </div>
          </section>
          <section className={`${card} px-5 py-2`}>
            <h2 className="sr-only">Datos</h2>
            <dl className="divide-y divide-line">
              <Row label="Categoría">
                {categoryLabel(notion.category)}
                {format && ` · ${format.label.toLowerCase()}`}
              </Row>
              {notion.color && <Row label="Color">{notion.color}</Row>}
              {details
                .filter((d) => notion.details[d.key])
                .map((d) => (
                  <Row key={d.key} label={d.label}>
                    {notion.details[d.key]}
                  </Row>
                ))}
              {(notion.store || notion.storeUrl) && (
                <Row label="Dónde lo compraste">
                  {notion.store}
                  {notion.storeUrl && (
                    <>
                      {notion.store && ' · '}
                      <a
                        href={notion.storeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand underline"
                      >
                        Ver en la tienda
                      </a>
                    </>
                  )}
                </Row>
              )}
              {commonFacts(notion).map(([label, value]) => (
                <Row key={label} label={label}>
                  {value}
                </Row>
              ))}
              {usedIn.length > 0 && (
                <Row label="Usada en">
                  <UsedInList projects={usedIn} />
                </Row>
              )}
              {notion.notes && (
                <Row label="Notas">
                  <span className="whitespace-pre-line">{notion.notes}</span>
                </Row>
              )}
            </dl>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        title={`¿Eliminar ${title}?`}
        message="Se borra junto con sus fotos y no se puede deshacer. Si solo ya no la usas, puedes archivarla."
        confirmLabel="Eliminar"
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

export default function NotionDetailPage() {
  const { id } = useParams()
  const state = useNotion(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Esta mercería no existe"
        to="/merceria"
        label="Ir a Mercería"
      />
    )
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
