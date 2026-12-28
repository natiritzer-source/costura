import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { buttonSecondary } from '../components/classes.ts'
import { purchaseLine, storageFacts } from '../components/commonDraft.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import { joined, notesFact, storeLine } from '../components/facts.tsx'
import Profile, { Amount, InfoGroup } from '../components/Profile.tsx'
import SpoolArt from '../features/filaments/SpoolArt.tsx'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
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
import { gramsLeft, isLow, LOW_GRAMS } from '../features/filaments/stock.ts'
import type { Filament } from '../features/filaments/types.ts'
import { useProjects } from '../features/projects/api.ts'
import { UsedInList } from '../features/projects/UsedIn.tsx'
import { projectsUsing, usedGrams } from '../features/projects/usage.ts'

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
  const info = findMaterial(filament.material)
  // The grams are written down when you ask for it.
  const [logging, setLogging] = useState(false)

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
      <Profile
        back={{ to: '/filamentos', label: 'Filamentos' }}
        title={
          <span className="flex items-center gap-3">
            <Swatch hex={filament.colorHex} size="size-7" />
            {title}
          </span>
        }
        status="Archivado"
        editTo={`/filamentos/${filament.id}/editar`}
        archived={filament.archived}
        busy={busy}
        error={error}
        onDuplicate={duplicate}
        onArchive={() =>
          run(() =>
            save({ ...toInput(filament), archived: !filament.archived }),
          )
        }
        onDelete={() => setConfirming(true)}
        picture={
          <div className="absolute inset-0">
            <SpoolArt hex={filament.colorHex} />
          </div>
        }
        lines={[
          joined(
            info?.label,
            filament.brand,
            filament.color,
            filament.diameter !== null && diameterText(filament.diameter),
          ),
          joined(
            filament.netGrams !== null &&
              `Bobina de ${weightText(filament.netGrams)}`,
            filament.spoolGrams !== null &&
              `vacía pesa ${num(filament.spoolGrams)} g`,
          ),
          info?.note,
          purchaseLine(filament, 'por bobina'),
          storeLine(filament),
          usedIn.length > 0 && (
            <div className="flex flex-wrap gap-x-2">
              Usado en <UsedInList projects={usedIn} />
            </div>
          ),
        ]}
        amount={
          <Amount
            label="Queda"
            value={left === null ? '' : weightText(left)}
            action={
              <button
                type="button"
                className={buttonSecondary}
                aria-expanded={logging}
                onClick={() => setLogging((v) => !v)}
              >
                {logging ? 'Cerrar el registro' : 'Anotar gramos'}
              </button>
            }
          >
            {used > 0 && (
              <p className="mt-1 text-sm text-muted">
                Ya descuenta {weightText(used)} usados en proyectos.
              </p>
            )}
            {isLow(filament, used) && (
              <p className="mt-1 text-sm font-medium text-amber-800 dark:text-amber-300">
                Queda poco: menos de {LOW_GRAMS} g. Mira si alcanza antes de
                imprimir.
              </p>
            )}
          </Amount>
        }
        log={
          logging && (
            <GramLog
              filament={filament}
              used={used}
              busy={busy}
              onSave={(log) => save({ ...toInput(filament), log })}
            />
          )
        }
      >
        <InfoGroup
          title="Orden y notas"
          facts={[...storageFacts(filament), notesFact(filament.notes)]}
        />
      </Profile>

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
