import { useState, type ReactNode } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Copy,
  Minus,
  Pencil,
  Plus,
  Spool,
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
import {
  ErrorMessage,
  MissingItem,
  Page,
  SourceTag,
} from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import {
  createYarn,
  deleteYarn,
  updateYarn,
  useYarn,
} from '../features/yarns/api.ts'
import {
  findThickness,
  suggestedCare,
  WASH_LABELS,
} from '../features/yarns/catalog.ts'
import {
  compositionText,
  gaugeText,
  looseUncounted,
  gramsLeft,
  metersLeft,
  num,
  stepBalls,
  stockText,
  thicknessText,
  yarnTitle,
} from '../features/yarns/format.ts'
import type { Yarn } from '../features/yarns/types.ts'

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-3">
      <dt className="font-medium text-muted">{label}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  )
}

function Details({ initial }: { initial: Yarn }) {
  const navigate = useNavigate()
  const [yarn, setYarn] = useState(initial)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const title = yarnTitle(yarn)
  const left = metersLeft(yarn)
  const grams = gramsLeft(yarn)
  const usual = findThickness(yarn.thickness)
  const careIdea = yarn.care ? null : suggestedCare(yarn.composition)
  const label = gaugeText(yarn.gaugeStitches, yarn.gaugeRows)
  const mine = [
    gaugeText(yarn.myStitches, yarn.myRows),
    yarn.myNeedles ? `agujas ${yarn.myNeedles} mm` : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const down = stepBalls(yarn, -1)
  const up = stepBalls(yarn, 1)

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
  const save = (input: ReturnType<typeof toInput<Yarn>>) =>
    run(async () => setYarn(await updateYarn(yarn.id, input)))
  const duplicate = () =>
    run(async () => {
      // Photos are not shared between items, and the usual reason to copy is
      // another dye lot: both start empty.
      const copy = await createYarn({
        ...toInput(yarn),
        name: `${title} (copia)`,
        photos: [],
        dyeLot: '',
        archived: false,
      })
      navigate(`/lanas/${copy.id}/editar`)
    })

  async function remove() {
    setBusy(true)
    setDialogError(null)
    try {
      await deleteYarn(yarn.id)
      navigate('/lanas')
    } catch (e) {
      setDialogError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <Link
        to="/lanas"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Lanas
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {yarn.archived && (
            <p className="mt-1 text-sm font-medium text-muted">Archivada</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/lanas/${yarn.id}/editar`} className={buttonSecondary}>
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
            onClick={() => save({ ...toInput(yarn), archived: !yarn.archived })}
            disabled={busy}
          >
            {yarn.archived ? (
              <ArchiveRestore className="size-4" aria-hidden />
            ) : (
              <Archive className="size-4" aria-hidden />
            )}
            {yarn.archived ? 'Desarchivar' : 'Archivar'}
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
        <Gallery photos={yarn.photos} title={title} icon={Spool} />
        <div className="space-y-4">
          <section
            className={`${card} flex items-center justify-between gap-4 p-5`}
            aria-label="Cuánto tienes"
          >
            <div>
              <p className="text-sm text-muted">Cuánto tienes</p>
              <p className="text-2xl font-semibold" aria-live="polite">
                {stockText(yarn) || 'Sin dato'}
              </p>
              {/* Meters only for yarns saved with them, before CO-100. */}
              {grams !== null && Boolean(yarn.balls) && (
                <p>{num(grams)} g en total</p>
              )}
              {left !== null && <p>{num(left)} m en total</p>}
              {looseUncounted(yarn) && (
                <p className="text-sm text-muted">
                  Sin contar el empezado: faltan los gramos por ovillo.
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className={iconButton}
                aria-label="Restar un ovillo"
                title="Restar"
                disabled={busy || !down}
                onClick={() => down && save(down)}
              >
                <Minus className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                className={iconButton}
                aria-label="Sumar un ovillo"
                title="Sumar"
                disabled={busy || !up}
                onClick={() => up && save(up)}
              >
                <Plus className="size-5" aria-hidden />
              </button>
            </div>
          </section>
          <section className={`${card} px-5 py-2 has-[dl:empty]:hidden`}>
            <h2 className="sr-only">Datos</h2>
            <dl className="divide-y divide-line">
              {yarn.brand && <Row label="Marca">{yarn.brand}</Row>}
              {(yarn.color || yarn.colorNumber) && (
                <Row label="Color">
                  {[
                    yarn.color,
                    yarn.colorNumber ? `n.º ${yarn.colorNumber}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Row>
              )}
              {yarn.dyeLot && <Row label="Lote (partida)">{yarn.dyeLot}</Row>}
              {usual && (
                <Row label="Grosor">
                  {thicknessText(yarn.thickness)}
                  <span className="block text-sm text-muted">
                    Sirve para: {usual.ideas.toLowerCase()}
                  </span>
                </Row>
              )}
              {yarn.composition.length > 0 && (
                <Row label="Composición">
                  {compositionText(yarn.composition)}
                </Row>
              )}
              {(yarn.ballGrams || yarn.ballMeters) && (
                <Row label="Cada ovillo">
                  {[
                    yarn.ballGrams ? `${num(yarn.ballGrams)} g` : '',
                    yarn.ballMeters ? `${num(yarn.ballMeters)} m` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Row>
              )}
              {(yarn.needles || usual) && (
                <Row label="Agujas">
                  {yarn.needles || usual?.needles} mm{' '}
                  {!yarn.needles && <SourceTag source="suggested" />}
                </Row>
              )}
              {(yarn.hook || usual) && (
                <Row label="Ganchillo">
                  {yarn.hook || usual?.hook} mm{' '}
                  {!yarn.hook && <SourceTag source="suggested" />}
                </Row>
              )}
              {label && <Row label="Muestra (10 cm)">{label}</Row>}
              {mine && <Row label="Tu muestra (10 cm)">{mine}</Row>}
              {yarn.wash && <Row label="Lavado">{WASH_LABELS[yarn.wash]}</Row>}
              {(yarn.care || careIdea) && (
                <Row label="Cuidado">
                  {yarn.care || careIdea}{' '}
                  {careIdea && <SourceTag source="suggested" />}
                </Row>
              )}
              {(yarn.store || yarn.storeUrl) && (
                <Row label="Dónde la compraste">
                  {yarn.store}
                  {yarn.storeUrl && (
                    <>
                      {yarn.store && ' · '}
                      <a
                        href={yarn.storeUrl}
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
              {commonFacts(yarn).map(([key, value]) => (
                <Row
                  key={key}
                  label={key === 'Precio' ? 'Precio por ovillo' : key}
                >
                  {value}
                </Row>
              ))}
              {yarn.notes && (
                <Row label="Notas">
                  <span className="whitespace-pre-line">{yarn.notes}</span>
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

export default function YarnDetailPage() {
  const { id } = useParams()
  const state = useYarn(id)
  if (state.kind === 'missing')
    return (
      <MissingItem title="Esta lana no existe" to="/lanas" label="Ir a Lanas" />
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
