import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { buttonSecondary } from '../components/classes.ts'
import { purchaseLine, storageFacts } from '../components/commonDraft.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import { joined, notesFact, storeLine } from '../components/facts.tsx'
import Profile, { Amount, InfoGroup } from '../components/Profile.tsx'
import { ErrorMessage, MissingFabric, Page } from '../components/ui.tsx'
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
  // The meters are written down when you ask for it.
  const [logging, setLogging] = useState(false)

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
      <Profile
        back={{ to: '/telas', label: 'Telas' }}
        title={title}
        status="Archivada"
        editTo={`/telas/${fabric.id}/editar`}
        archived={fabric.archived}
        busy={busy}
        error={error}
        onDuplicate={duplicate}
        onArchive={toggleArchived}
        onDelete={() => setConfirming(true)}
        picture={<Gallery photos={fabric.photos} title={title} />}
        lines={[
          joined(typeLabel(fabric.type), fabric.color),
          compositionText(fabric.composition),
          purchaseLine(fabric, 'por metro'),
          storeLine(fabric),
          usedIn.length > 0 && (
            <div className="flex flex-wrap gap-x-2">
              Usada en <UsedInList projects={usedIn} />
            </div>
          ),
        ]}
        amount={
          <Amount
            label="Tienes"
            value={sizeText(fabric)}
            action={
              <button
                type="button"
                className={buttonSecondary}
                aria-expanded={logging}
                onClick={() => setLogging((v) => !v)}
              >
                {logging ? 'Cerrar el registro' : 'Anotar metros'}
              </button>
            }
          >
            <LeftText total={stockMeters(fabric)} used={used} unit="m" />
          </Amount>
        }
        log={
          logging && (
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
          )
        }
      >
        <InfoGroup
          title="Cómo es"
          facts={[
            {
              label: 'Peso',
              value: [
                fabric.weight ? WEIGHT_LABELS[fabric.weight] : '',
                fabric.gsm !== null ? `${fabric.gsm} g/m²` : '',
              ]
                .filter(Boolean)
                .join(' · '),
            },
            {
              label: 'Tejido',
              value: fabric.structure && STRUCTURE_LABELS[fabric.structure],
            },
            {
              label: 'Estampado',
              value: fabric.print && PRINT_LABELS[fabric.print],
            },
            {
              label: 'Elasticidad',
              value: stretchText(fabric.stretchPercent),
            },
            {
              label: 'Caída',
              value: fabric.drape && DRAPE_LABELS[fabric.drape],
            },
            {
              label: 'Transparencia',
              value: fabric.sheerness && SHEERNESS_LABELS[fabric.sheerness],
            },
          ]}
        />
        <InfoGroup
          title="Cuidado y costura"
          hint
          facts={[
            {
              label: 'Facilidad',
              value: fabric.ease && EASE_LABELS[fabric.ease.value],
              source: fabric.ease?.source,
              note: reason,
              wide: true,
            },
            {
              label: 'Lavado',
              value: fabric.care?.value,
              source: fabric.care?.source,
              wide: true,
            },
            fabric.measuredShrinkage !== null
              ? {
                  label: 'Encogimiento',
                  value: `${fabric.measuredShrinkage}% medido`,
                  source: 'mine',
                  note:
                    fabric.shrinkage && `Estimado: ${fabric.shrinkage.value}`,
                  wide: true,
                }
              : {
                  label: 'Encogimiento',
                  value: fabric.shrinkage?.value,
                  source: fabric.shrinkage?.source,
                  note: 'Prelávala antes de cortar y anota cuánto se achicó.',
                  wide: true,
                },
            {
              label: 'Ideas de proyectos',
              value: suggestion.ideas.join(' · '),
              source: 'suggested',
              wide: true,
            },
          ]}
        />
        <InfoGroup
          title="Orden y notas"
          facts={[...storageFacts(fabric), notesFact(fabric.notes)]}
        />
      </Profile>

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
