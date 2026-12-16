import { useState, type ReactNode } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Copy,
  Disc3,
  Pencil,
  Trash2,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { buttonDanger, buttonSecondary, card } from '../components/classes.ts'
import { commonFacts } from '../components/commonDraft.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import Gallery from '../components/photos/Gallery.tsx'
import {
  ErrorMessage,
  MissingItem,
  Page,
  SourceTag,
} from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import {
  createFilament,
  deleteFilament,
  updateFilament,
  useFilament,
} from '../features/filaments/api.ts'
import { findMaterial } from '../features/filaments/catalog.ts'
import { Swatch } from '../features/filaments/FilamentCard.tsx'
import {
  diameterText,
  filamentTitle,
  num,
  weightText,
} from '../features/filaments/format.ts'
import GramLog from '../features/filaments/GramLog.tsx'
import {
  fullness,
  gramsLeft,
  isLow,
  LOW_GRAMS,
} from '../features/filaments/stock.ts'
import type { Filament } from '../features/filaments/types.ts'
import { useProjects } from '../features/projects/api.ts'
import { UsedInList } from '../features/projects/UsedIn.tsx'
import { projectsUsing, usedGrams } from '../features/projects/usage.ts'

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-3">
      <dt className="font-medium text-muted">{label}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  )
}

const longDay = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

function Details({ initial }: { initial: Filament }) {
  const navigate = useNavigate()
  const [filament, setFilament] = useState(initial)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const title = filamentTitle(filament)
  const projects = useProjects()
  const used = usedGrams(filament.id, projects)
  const usedIn = projectsUsing(filament.id, 'filament', projects)
  const left = gramsLeft(filament, used)
  const share = fullness(filament, used)
  const info = findMaterial(filament.material)

  // Throws, so the form that asked shows the error.
  async function save(input: ReturnType<typeof toInput<Filament>>) {
    setBusy(true)
    setError(null)
    try {
      setFilament(await updateFilament(filament.id, input))
    } finally {
      setBusy(false)
    }
  }
  const run = (action: () => Promise<void>) =>
    action().catch((e: Error) => setError(e.message))

  const duplicate = () =>
    run(async () => {
      // A copy is another spool of the same filament: new and full.
      const copy = await createFilament({
        ...toInput(filament),
        name: filament.name ? `${filament.name} (copia)` : '',
        photos: [],
        log: [],
        grams: filament.netGrams,
        openedAt: '',
        driedAt: '',
        archived: false,
      })
      navigate(`/filamentos/${copy.id}/editar`)
    })

  async function remove() {
    setBusy(true)
    setDialogError(null)
    try {
      await deleteFilament(filament.id)
      navigate('/filamentos')
    } catch (e) {
      setDialogError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <Link
        to="/filamentos"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Filamentos
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
            <Swatch hex={filament.colorHex} size="size-7" />
            {title}
          </h1>
          {filament.archived && (
            <p className="mt-1 text-sm font-medium text-muted">Archivado</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/filamentos/${filament.id}/editar`}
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
              run(() =>
                save({ ...toInput(filament), archived: !filament.archived }),
              )
            }
            disabled={busy}
          >
            {filament.archived ? (
              <ArchiveRestore className="size-4" aria-hidden />
            ) : (
              <Archive className="size-4" aria-hidden />
            )}
            {filament.archived ? 'Desarchivar' : 'Archivar'}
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
        <Gallery photos={filament.photos} title={title} icon={Disc3} />
        <div className="space-y-4">
          <section
            className={`${card} space-y-2 p-5`}
            aria-label="Cuánto queda"
          >
            <p className="text-sm text-muted">Cuánto queda</p>
            <p className="text-2xl font-semibold" aria-live="polite">
              {left === null ? 'Sin dato' : weightText(left)}
            </p>
            {share !== null && (
              <div
                className="h-2 overflow-hidden rounded-full bg-brand-soft"
                role="img"
                aria-label={`${Math.round(share * 100)} % de una bobina nueva`}
              >
                <div
                  className={`h-full rounded-full ${isLow(filament, used) ? 'bg-amber-600' : 'bg-brand'}`}
                  style={{ width: `${share * 100}%` }}
                />
              </div>
            )}
            {used > 0 && (
              <p className="text-sm text-muted">
                Ya descuenta {weightText(used)} usados en proyectos.
              </p>
            )}
            {isLow(filament, used) && (
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                Queda poco: menos de {LOW_GRAMS} g. Mira si alcanza antes de
                imprimir.
              </p>
            )}
          </section>
          <section className={`${card} px-5 py-2`}>
            <h2 className="sr-only">Datos</h2>
            <dl className="divide-y divide-line">
              {usedIn.length > 0 && (
                <Row label="Usado en">
                  <UsedInList projects={usedIn} />
                </Row>
              )}
              {info && <Row label="Material">{info.label}</Row>}
              {filament.brand && <Row label="Marca">{filament.brand}</Row>}
              {filament.color && <Row label="Color">{filament.color}</Row>}
              {filament.diameter !== null && (
                <Row label="Diámetro">{diameterText(filament.diameter)}</Row>
              )}
              {(filament.netGrams !== null || filament.spoolGrams !== null) && (
                <Row label="Bobina">
                  {[
                    filament.netGrams !== null
                      ? `${weightText(filament.netGrams)} de filamento`
                      : '',
                    filament.spoolGrams !== null
                      ? `vacía pesa ${num(filament.spoolGrams)} g`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Row>
              )}
              {(filament.nozzleTemp || info?.nozzle) && (
                <Row label="Boquilla">
                  {filament.nozzleTemp || info?.nozzle} °C{' '}
                  {!filament.nozzleTemp && <SourceTag source="suggested" />}
                </Row>
              )}
              {(filament.bedTemp || info?.bed) && (
                <Row label="Cama">
                  {filament.bedTemp || info?.bed} °C{' '}
                  {!filament.bedTemp && <SourceTag source="suggested" />}
                </Row>
              )}
              {info?.note && (
                <Row label="Para tener en cuenta">{info.note}</Row>
              )}
              {filament.openedAt && (
                <Row label="La abriste el">{longDay(filament.openedAt)}</Row>
              )}
              {filament.driedAt && (
                <Row label="La secaste el">{longDay(filament.driedAt)}</Row>
              )}
              {(filament.store || filament.storeUrl) && (
                <Row label="Dónde la compraste">
                  {filament.store}
                  {filament.storeUrl && (
                    <>
                      {filament.store && ' · '}
                      <a
                        href={filament.storeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand underline"
                      >
                        Ver el producto
                      </a>
                    </>
                  )}
                </Row>
              )}
              {commonFacts(filament).map(([key, value]) => (
                <Row
                  key={key}
                  label={key === 'Precio' ? 'Precio por bobina' : key}
                >
                  {value}
                </Row>
              ))}
              {filament.notes && (
                <Row label="Notas">
                  <span className="whitespace-pre-line">{filament.notes}</span>
                </Row>
              )}
            </dl>
          </section>
        </div>
      </div>

      <GramLog
        filament={filament}
        used={used}
        busy={busy}
        onSave={(log) => save({ ...toInput(filament), log })}
      />

      <ConfirmDialog
        open={confirming}
        title={`¿Eliminar ${title}?`}
        message="Se borra junto con sus fotos y su registro, y no se puede deshacer. Si se terminó, puedes archivarlo."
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

export default function FilamentDetailPage() {
  const { id } = useParams()
  const state = useFilament(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Este filamento no existe"
        to="/filamentos"
        label="Ir a Filamentos"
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
