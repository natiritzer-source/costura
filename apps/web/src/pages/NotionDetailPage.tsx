import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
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
  createNotion,
  deleteNotion,
  updateNotion,
  useNotion,
} from '../features/notions/api.ts'
import {
  CATEGORY_ICON,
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
      <Profile
        back={{ to: '/merceria', label: 'Mercería' }}
        title={title}
        status="Archivada"
        editTo={`/merceria/${notion.id}/editar`}
        archived={notion.archived}
        busy={busy}
        error={error}
        onDuplicate={duplicate}
        onArchive={() =>
          save({ ...toInput(notion), archived: !notion.archived })
        }
        onDelete={() => setConfirming(true)}
        picture={
          <Gallery photos={notion.photos} title={title} icon={CATEGORY_ICON} />
        }
        lines={[
          joined(
            categoryLabel(notion.category),
            format?.label.toLowerCase(),
            notion.color,
          ),
          joined(
            ...details.map(
              (d) =>
                notion.details[d.key] && `${d.label}: ${notion.details[d.key]}`,
            ),
          ),
          purchaseLine(notion),
          storeLine(notion),
          usedIn.length > 0 && (
            <div className="flex flex-wrap gap-x-2">
              Usada en <UsedInList projects={usedIn} />
            </div>
          ),
        ]}
        amount={
          <Amount
            label="Tienes"
            value={amountText(withUsed(notion, used))}
            action={
              <>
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
              </>
            }
          >
            {main.key !== 'fullness' && (
              <LeftText total={notion[main.key]} used={used} unit={main.unit} />
            )}
          </Amount>
        }
      >
        <InfoGroup
          title="Orden y notas"
          facts={[...storageFacts(notion), notesFact(notion.notes)]}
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
