import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, Copy, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { buttonDanger, buttonSecondary, card } from '../components/classes.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import Gallery from '../components/photos/Gallery.tsx'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import { listFabrics } from '../features/fabrics/api.ts'
import type { Fabric } from '../features/fabrics/types.ts'
import { listNotions } from '../features/notions/api.ts'
import type { Notion } from '../features/notions/types.ts'
import { usePeople } from '../features/people/api.ts'
import { peopleText } from '../features/people/format.ts'
import { sizeOf } from '../features/people/sizes.ts'
import {
  createProject,
  deleteProject,
  updateProject,
  useProject,
  useProjects,
} from '../features/projects/api.ts'
import { STATUS_CLASSES, statusLabel } from '../features/projects/statuses.ts'
import {
  STATUSES,
  type Project,
  type ProjectInput,
  type ProjectStatus,
} from '../features/projects/types.ts'
import { saveQueue } from '../features/projects/saveQueue.ts'
import Workspace from '../features/projects/Workspace.tsx'
import PrintWorkspace from '../features/projects/PrintWorkspace.tsx'
import { listFilaments } from '../features/filaments/api.ts'
import type { Filament } from '../features/filaments/types.ts'
import { useCollections } from '../features/projects/collections.ts'
import { PurchaseList, TaskList } from '../features/projects/ProjectLists.tsx'

const day = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-3">
      <dt className="font-medium text-muted">{label}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  )
}

function Details({ initial }: { initial: Project }) {
  const navigate = useNavigate()
  const [project, setProject] = useState(initial)
  const [stash, setStash] = useState<{
    fabrics: Fabric[]
    notions: Notion[]
    filaments: Filament[]
  }>({
    fabrics: [],
    notions: [],
    filaments: [],
  })
  const { people } = usePeople()
  const { collections } = useCollections()
  const projects = useProjects()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([listFabrics(), listNotions(), listFilaments()])
      .then(
        ([fabrics, notions, filaments]) =>
          active && setStash({ fabrics, notions, filaments }),
      )
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [])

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
  // Saves go one at a time, each built from the last saved version.
  const [queue] = useState(() =>
    saveQueue(initial, (next) => updateProject(next.id, toInput(next))),
  )
  // Shown at once, so a check or a new row does not wait for the server; if
  // saving fails, what the server has comes back.
  const save = (change: (current: Project) => Partial<ProjectInput>) => {
    setProject((current) => ({ ...current, ...change(current) }))
    return run(async () => {
      try {
        setProject(await queue.save(change))
      } catch (e) {
        setProject(queue.saved())
        throw e
      }
    })
  }
  const setStatus = (change: Partial<ProjectInput>) => save(() => change)
  const duplicate = () =>
    run(async () => {
      // The copy starts as an idea, without photos or what was used.
      const copy = await createProject({
        ...toInput(project),
        title: `${project.title} (copia)`.slice(0, 120),
        status: 'idea',
        photos: [],
        startedAt: '',
        finishedAt: '',
        fabrics: project.fabrics.map((f) => ({ ...f, usedMeters: null })),
        notions: project.notions.map((n) => ({ ...n, usedAmount: null })),
        filaments: project.filaments.map((f) => ({ ...f, usedGrams: null })),
        pieces: project.pieces.map((p) => ({
          ...p,
          id: crypto.randomUUID(),
          state: 'todo',
        })),
        tasks: project.tasks.map((t) => ({
          ...t,
          id: crypto.randomUUID(),
          done: false,
        })),
        purchases: [],
      })
      navigate(`/proyectos/${copy.id}/editar`)
    })
  async function remove() {
    setBusy(true)
    setDialogError(null)
    try {
      await deleteProject(project.id)
      navigate('/proyectos')
    } catch (e) {
      setDialogError((e as Error).message)
      setBusy(false)
    }
  }

  const forWhom = peopleText(project.madeFor, people)
  const dates = [
    project.startedAt && ['Empezaste', day(project.startedAt)],
    project.deadline && ['Fecha límite', day(project.deadline)],
    project.finishedAt && ['Terminaste', day(project.finishedAt)],
  ].filter(Boolean) as [string, string][]

  return (
    <>
      <Link
        to="/proyectos"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Proyectos
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{project.title}</h1>
          <label className="sr-only" htmlFor="status">
            Estado
          </label>
          <select
            id="status"
            className={`rounded-full border-0 px-3 py-1 text-sm font-semibold ${STATUS_CLASSES[project.status]}`}
            value={project.status}
            disabled={busy}
            onChange={(e) => {
              const status = e.target.value as ProjectStatus
              const today = new Date().toLocaleDateString('sv')
              // Starting or finishing fills in the date if it was empty.
              setStatus({
                status,
                ...(status === 'inProgress' && !project.startedAt
                  ? { startedAt: today }
                  : {}),
                ...(status === 'done' && !project.finishedAt
                  ? { finishedAt: today }
                  : {}),
              })
            }}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s, project.craft)}
              </option>
            ))}
          </select>
          {collections.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="collection" className="text-muted">
                Colección
              </label>
              <select
                id="collection"
                className="rounded-lg border border-line bg-card px-2 py-1 text-ink"
                value={project.collectionId ?? ''}
                disabled={busy}
                onChange={(e) =>
                  setStatus({ collectionId: e.target.value || null })
                }
              >
                <option value="">Sin colección</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.hidden ? ' (oculta)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/proyectos/${project.id}/editar`}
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

      <div className={project.photos.length ? 'grid gap-6 lg:grid-cols-2' : ''}>
        {project.photos.length > 0 && (
          <Gallery photos={project.photos} title={project.title} />
        )}
        <section className={`${card} p-5`}>
          <dl className="divide-y divide-line">
            <Row label="Para quién">
              {forWhom ? (
                <span className="flex flex-wrap gap-x-3">
                  {people
                    .filter((p) => project.madeFor.includes(p.id))
                    .map((p) => {
                      const size = sizeOf(p)
                      return (
                        <span key={p.id}>
                          <Link
                            to={`/medidas/${p.id}`}
                            className="text-brand underline"
                          >
                            {p.name}
                          </Link>
                          {size && (
                            <span className="text-sm text-muted">
                              {' '}
                              ({size.text})
                            </span>
                          )}
                        </span>
                      )
                    })}
                </span>
              ) : (
                <span className="text-muted">Sin dato</span>
              )}
            </Row>
            {dates.map(([label, value]) => (
              <Row key={label} label={label}>
                {value}
              </Row>
            ))}
            {project.tags.length > 0 && (
              <Row label="Etiquetas">{project.tags.join(', ')}</Row>
            )}
            {project.description && (
              <Row label="Descripción">
                <span className="whitespace-pre-line">
                  {project.description}
                </span>
              </Row>
            )}
          </dl>
        </section>
      </div>

      {project.craft === 'print3d' ? (
        <PrintWorkspace
          project={project}
          projects={projects}
          filaments={stash.filaments}
          busy={busy}
          save={save}
        />
      ) : (
        <Workspace
          project={project}
          projects={projects}
          fabrics={stash.fabrics}
          notions={stash.notions}
          busy={busy}
          save={save}
        />
      )}
      <TaskList project={project} busy={busy} save={save} />
      <PurchaseList
        project={project}
        projects={projects}
        fabrics={stash.fabrics}
        notions={stash.notions}
        busy={busy}
        save={save}
      />

      <ConfirmDialog
        open={confirming}
        title={`¿Eliminar ${project.title}?`}
        message="Se borra el proyecto con sus fotos y los documentos de sus patrones. Lo que anotaste como usado vuelve a contar en tu inventario."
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

export default function ProjectDetailPage() {
  const { id } = useParams()
  const state = useProject(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Este proyecto no existe"
        to="/proyectos"
        label="Ir a Proyectos"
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
