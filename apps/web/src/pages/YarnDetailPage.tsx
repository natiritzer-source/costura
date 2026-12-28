import { useState } from 'react'
import { Minus, Plus, Spool } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { iconButton } from '../components/classes.ts'
import { purchaseLine, storageFacts } from '../components/commonDraft.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import { joined, notesFact, storeLine } from '../components/facts.tsx'
import Profile, { Amount, InfoGroup } from '../components/Profile.tsx'
import Gallery from '../components/photos/Gallery.tsx'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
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
      <Profile
        back={{ to: '/lanas', label: 'Lanas' }}
        title={title}
        status="Archivada"
        editTo={`/lanas/${yarn.id}/editar`}
        archived={yarn.archived}
        busy={busy}
        error={error}
        onDuplicate={duplicate}
        onArchive={() => save({ ...toInput(yarn), archived: !yarn.archived })}
        onDelete={() => setConfirming(true)}
        picture={<Gallery photos={yarn.photos} title={title} icon={Spool} />}
        lines={[
          joined(
            yarn.brand,
            yarn.color,
            yarn.colorNumber && `n.º ${yarn.colorNumber}`,
            yarn.dyeLot && `lote ${yarn.dyeLot}`,
          ),
          compositionText(yarn.composition),
          joined(
            yarn.ballGrams && `${num(yarn.ballGrams)} g por ovillo`,
            yarn.ballMeters && `${num(yarn.ballMeters)} m por ovillo`,
          ),
          purchaseLine(yarn, 'por ovillo'),
          storeLine(yarn),
        ]}
        amount={
          <Amount
            label="Tienes"
            value={stockText(yarn)}
            action={
              <>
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
              </>
            }
          >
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
          </Amount>
        }
      >
        <InfoGroup
          title="Cómo es"
          facts={[
            {
              label: 'Grosor',
              value: usual && thicknessText(yarn.thickness),
              note: usual && `Sirve para: ${usual.ideas.toLowerCase()}`,
              wide: true,
            },
          ]}
        />
        <InfoGroup
          title="Para tejer y cuidado"
          facts={[
            {
              label: 'Agujas',
              value:
                (yarn.needles || usual) &&
                `${yarn.needles || usual?.needles} mm`,
              source: yarn.needles ? undefined : 'suggested',
            },
            {
              label: 'Ganchillo',
              value: (yarn.hook || usual) && `${yarn.hook || usual?.hook} mm`,
              source: yarn.hook ? undefined : 'suggested',
            },
            { label: 'Muestra (10 cm)', value: label },
            { label: 'Tu muestra (10 cm)', value: mine },
            { label: 'Lavado', value: yarn.wash && WASH_LABELS[yarn.wash] },
            {
              label: 'Cuidado',
              value: yarn.care || careIdea,
              source: yarn.care ? undefined : 'suggested',
              wide: true,
            },
          ]}
        />
        <InfoGroup
          title="Orden y notas"
          facts={[...storageFacts(yarn), notesFact(yarn.notes)]}
        />
      </Profile>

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
