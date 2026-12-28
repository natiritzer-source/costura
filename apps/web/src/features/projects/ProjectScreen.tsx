// One screen to create, see and edit a project (CO-87). It works on a copy:
// nothing reaches the server until «Guardar» or «Crear proyecto». While
// seeing, the same sections show what they have; only materials and the journal
// can be added to, and that is saved right away (CO-107, CO-108).
import { useCallback, useEffect, useRef, useState } from 'react'
import { Tabs } from '@heroui/react'
import { ArrowLeft, Copy, Pencil, Trash2 } from 'lucide-react'
import { Link, useBlocker, useLocation, useNavigate } from 'react-router-dom'
import {
  buttonDanger,
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../../components/classes.ts'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import { toInput } from '../../lib/api.ts'
import { listFabrics } from '../fabrics/api.ts'
import { importPhoto } from '../../components/importLink.ts'
import type { Fabric } from '../fabrics/types.ts'
import { listFilaments } from '../filaments/api.ts'
import type { Filament } from '../filaments/types.ts'
import { listWishes } from '../wishes/api.ts'
import type { Wish } from '../wishes/types.ts'
import { listNotions } from '../notions/api.ts'
import type { Notion } from '../notions/types.ts'
import {
  createProject,
  deleteProject,
  updateProject,
  useProjects,
} from './api.ts'
import {
  emptyProject,
  forSaving,
  isDirty,
  NOTHING_TYPED,
  readyToSave,
  withTyped,
  type Typed,
} from './draft.ts'
import { importProject, withPage } from './analyze.ts'
import { EditingContext, TypedContext, type TypedKind } from './editing.ts'
import GeneralSection, { OrganizationSection } from './GeneralSection.tsx'
import {
  emptyEntry,
  hasEntry,
  newEntry,
  withEntry,
  type EntryDraft,
} from './journal.ts'
import { SiteLink } from './LinkedTools.tsx'
import { TaskList } from './ProjectLists.tsx'
import { MaterialsCost, PrintCost } from './sections/Cost.tsx'
import FabricsSection from './sections/FabricsSection.tsx'
import FilamentsSection from './sections/FilamentsSection.tsx'
import JournalSection from './sections/JournalSection.tsx'
import Materials from './sections/Materials.tsx'
import NotionsSection from './sections/NotionsSection.tsx'
import OthersSection from './sections/OthersSection.tsx'
import PatternsSection from './sections/PatternsSection.tsx'
import StlSection from './sections/StlSection.tsx'
import type { Project, ProjectInput } from './types.ts'

type Stash = {
  fabrics: Fabric[]
  notions: Notion[]
  filaments: Filament[]
  wishes: Wish[] // the wishlist (CO-93)
}

type Tab = 'info' | 'journal'
const panel = 'mt-0 p-0 data-inert:hidden'

export default function ProjectScreen({
  initial,
  startEditing,
}: {
  initial?: Project
  startEditing: boolean
}) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const id = initial?.id
  const [saved, setSaved] = useState<ProjectInput>(() =>
    initial ? toInput(initial) : emptyProject(),
  )
  const [draft, setDraft] = useState(saved)
  const [editing, setEditing] = useState(startEditing || !initial)
  const [typed, setTyped] = useState<Typed>(NOTHING_TYPED)
  const [tab, setTab] = useState<Tab>('info') // CO-111
  // What is written for the journal and not added yet (CO-108).
  const [entry, setEntry] = useState<EntryDraft>(emptyEntry)
  // Pictures of the journal on their way (CO-115).
  const [entryUploads, setEntryUploads] = useState(0)
  // Bumped after saving or cancelling: the sections start again, so what was
  // written in them and not added goes too.
  const [round, setRound] = useState(0)
  const report = useCallback(
    (kind: TypedKind, text: string) =>
      setTyped((t) => (t[kind] === text ? t : { ...t, [kind]: text })),
    [],
  )
  const [photosBusy, setPhotosBusy] = useState(false)
  // «Analizar» the link (CO-88): reading, and what came of it.
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState<string | null>(null)
  const [filesBusy, setFilesBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [stash, setStash] = useState<Stash>({
    fabrics: [],
    notions: [],
    filaments: [],
    wishes: [],
  })
  const projects = useProjects()
  // What is to buy goes to the wishlist (CO-93): the sections add or check
  // wishes, and the screen keeps them.
  const wishProps = {
    wishes: stash.wishes,
    onWishSaved: (w: Wish) =>
      setStash((s) => ({
        ...s,
        wishes: [w, ...s.wishes.filter((x) => x.id !== w.id)],
      })),
  }
  const [addError, setAddError] = useState<string | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const savedNow = useRef(saved)
  const editingNow = useRef(editing)
  useEffect(() => {
    savedNow.current = saved
    editingNow.current = editing
  }, [saved, editing])
  // Set right before this screen moves away on purpose, so it does not ask.
  const leaving = useRef(false)

  useEffect(() => {
    let active = true
    Promise.all([listFabrics(), listNotions(), listFilaments(), listWishes()])
      .then(
        ([fabrics, notions, filaments, wishes]) =>
          active && setStash({ fabrics, notions, filaments, wishes }),
      )
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [])

  const dirty = (editing && isDirty(saved, draft, typed)) || hasEntry(entry)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !leaving.current &&
      dirty &&
      currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const ask = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [dirty])

  // What the sections see: the copy, as a project.
  const project: Project = {
    ...draft,
    id: id ?? 'nuevo',
    createdAt: initial?.createdAt ?? '',
    updatedAt: initial?.updatedAt ?? '',
  }
  type Change = (current: Project) => Partial<ProjectInput>
  const save = (change: Change) =>
    setDraft((d) => ({
      ...d,
      ...change({ ...project, ...d }),
    }))
  // Materials: while seeing, what is added goes to the server at once. Adding a
  // wish takes a moment, so what counts is whether it is being edited by then.
  const saveMaterials = (change: Change) =>
    editingNow.current
      ? save(change)
      : void saveNow(change).then((wrong) => setAddError(wrong))
  async function addEntry() {
    const added = newEntry(entry)
    const change: Change = (cur) => ({ journal: [...cur.journal, added] })
    if (editing) save(change)
    else {
      const wrong = await saveNow(change)
      if (wrong) return wrong
    }
    setEntry(emptyEntry())
    return null
  }
  // One after the other, each on top of what the last one saved. Says what went
  // wrong, or null.
  function saveNow(change: Change): Promise<string | null> {
    const run = queue.current.then(async () => {
      if (!id) return null
      setSaving(true)
      try {
        const before = savedNow.current
        const next = toInput(
          await updateProject(
            id,
            forSaving({ ...before, ...change({ ...project, ...before }) }),
          ),
        )
        savedNow.current = next
        setSaved(next)
        setDraft(next)
        return null
      } catch (e) {
        return `No se pudo guardar: ${(e as Error).message}`
      } finally {
        setSaving(false)
      }
    })
    queue.current = run
    return run
  }
  const change = (c: Partial<ProjectInput>) => setDraft((d) => ({ ...d, ...c }))
  const leave = (to: string) => {
    leaving.current = true
    navigate(to, { replace: true })
  }
  const onEditPage = pathname.endsWith('/editar')

  async function submit() {
    setError(null)
    const input = forSaving(withEntry(withTyped(draft, typed), entry))
    const why = readyToSave(
      input,
      photosBusy || filesBusy || entryUploads > 0 || analyzing,
    )
    if (why) return setError(why)
    setSaving(true)
    try {
      if (!id) {
        const created = await createProject(input)
        return leave(`/proyectos/${created.id}`)
      }
      const next = toInput(await updateProject(id, input))
      setSaved(next)
      setDraft(next)
      setTyped(NOTHING_TYPED)
      setEntry(emptyEntry())
      setRound((r) => r + 1)
      setEditing(false)
      if (onEditPage) leave(`/proyectos/${id}`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  function cancel() {
    if (!id) return leave('/proyectos')
    setDraft(saved)
    setTyped(NOTHING_TYPED)
    setEntry(emptyEntry())
    setRound((r) => r + 1)
    setError(null)
    setEditing(false)
    if (onEditPage) leave(`/proyectos/${id}`)
  }

  async function duplicate() {
    setSaving(true)
    setError(null)
    try {
      // The copy starts as an idea, without photos or what was used.
      const copy = await createProject({
        ...saved,
        title: `${saved.title} (copia)`.slice(0, 120),
        status: 'idea',
        photos: [],
        startedAt: '',
        finishedAt: '',
        fabrics: saved.fabrics.map((f) => ({ ...f, usedMeters: null })),
        notions: saved.notions.map((n) => ({ ...n, usedAmount: null })),
        filaments: saved.filaments.map((f) => ({ ...f, usedGrams: null })),
        pieces: saved.pieces.map((p) => ({
          ...p,
          id: crypto.randomUUID(),
          state: 'todo',
        })),
        tasks: saved.tasks.map((t) => ({
          ...t,
          id: crypto.randomUUID(),
          done: false,
        })),
        purchases: [],
        journal: [], // The diary is of that time; the copy starts its own.
      })
      navigate(`/proyectos/${copy.id}/editar`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!id) return
    setSaving(true)
    setDialogError(null)
    try {
      await deleteProject(id)
      leaving.current = true
      navigate('/proyectos')
    } catch (e) {
      setDialogError((e as Error).message)
      setSaving(false)
    }
  }

  const is3d = draft.craft === 'print3d'
  const canAnalyze = URL.canParse(draft.url) && /^https?:/i.test(draft.url)

  // Reads the link's page and fills what is still empty; nothing is saved.
  async function analyze() {
    const url = draft.url
    setAnalysis(null)
    setAnalyzing(true)
    try {
      const { page } = await importProject(url)
      save((cur) => withPage(cur, page, url))
      let note = 'Listo: completé lo que estaba vacío. Revisa y toca Guardar.'
      if (page.imageUrl && draft.photos.length === 0) {
        setPhotosBusy(true)
        try {
          const photo = await importPhoto(page.imageUrl)
          save((cur) => (cur.photos.length ? {} : { photos: [photo] }))
        } catch {
          note = 'Listo, pero no se pudo traer la foto. Revisa y toca Guardar.'
        } finally {
          setPhotosBusy(false)
        }
      }
      setAnalysis(note)
    } catch (e) {
      setAnalysis(`${(e as Error).message} Completa el resto a mano.`)
    } finally {
      setAnalyzing(false)
    }
  }
  const shared = { project, projects, busy: saving, save }
  const material = { ...shared, save: saveMaterials }
  const draftFor = {
    draft: typed.pattern,
    onDraft: (text: string) => setTyped((t) => ({ ...t, pattern: text })),
    onUploading: setFilesBusy,
  }
  // «Crear … nueva» leaves the screen: only with nothing to lose.
  const createTo = (kind: string) =>
    id && !dirty ? `/${kind}?proyecto=${id}` : undefined

  const info = (
    <div key={round} className="space-y-6">
      <OrganizationSection value={draft} onChange={change} />
      <section
        className={`${card} space-y-3 p-5`}
        aria-label="Link al proyecto"
      >
        <h2 className="text-lg font-semibold">Link al proyecto</h2>
        {editing ? (
          <>
            <label htmlFor="project-url" className="sr-only">
              Link al proyecto
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="project-url"
                type="url"
                className={`${input} min-w-48 flex-1`}
                value={draft.url}
                maxLength={2000}
                placeholder="https://…"
                onChange={(e) => {
                  setAnalysis(null)
                  change({ url: e.target.value.trim() })
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  e.preventDefault()
                  if (canAnalyze && !analyzing) void analyze()
                }}
              />
              <button
                type="button"
                className={buttonSecondary}
                disabled={!canAnalyze || analyzing || saving}
                onClick={() => void analyze()}
              >
                {analyzing ? 'Analizando…' : 'Analizar'}
              </button>
            </div>
            <p className="text-sm text-muted">
              La página del patrón o del modelo. «Analizar» completa lo que esté
              vacío con lo que diga la página.
            </p>
            <p role="status" className="text-sm empty:hidden">
              {analysis}
            </p>
          </>
        ) : draft.url ? (
          <SiteLink name={saved.title} url={draft.url} />
        ) : (
          <p className="text-sm text-muted">Nada cargado.</p>
        )}
      </section>
      {is3d ? (
        <StlSection {...shared} onUploading={setFilesBusy} />
      ) : (
        <PatternsSection {...shared} {...draftFor} />
      )}
      <Materials
        project={project}
        error={addError}
        cost={
          is3d ? (
            <PrintCost project={project} filaments={stash.filaments} />
          ) : (
            <MaterialsCost
              project={project}
              fabrics={stash.fabrics}
              notions={stash.notions}
            />
          )
        }
      >
        {is3d ? (
          <FilamentsSection
            {...material}
            filaments={stash.filaments}
            {...wishProps}
          />
        ) : (
          <>
            <FabricsSection
              {...material}
              fabrics={stash.fabrics}
              createTo={createTo('telas/nueva')}
              {...wishProps}
            />
            <NotionsSection
              {...material}
              notions={stash.notions}
              createTo={createTo('merceria/nueva')}
              {...wishProps}
            />
          </>
        )}
        <OthersSection {...material} />
      </Materials>
      <TaskList project={project} busy={saving} save={save} />
    </div>
  )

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
        <h1 className="text-3xl font-bold tracking-tight">
          {id ? saved.title : 'Nuevo proyecto'}
        </h1>
        {id && !editing && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => {
                leaving.current = false
                setAddError(null)
                setEditing(true)
              }}
              disabled={saving}
            >
              <Pencil className="size-4" aria-hidden />
              Editar
            </button>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => void duplicate()}
              disabled={saving}
            >
              <Copy className="size-4" aria-hidden />
              Duplicar
            </button>
            <button
              type="button"
              className={buttonDanger}
              onClick={() => setConfirming(true)}
              disabled={saving}
            >
              <Trash2 className="size-4" aria-hidden />
              Eliminar
            </button>
          </div>
        )}
      </div>
      {!editing && error && <ErrorMessage>{error}</ErrorMessage>}

      <EditingContext value={editing}>
        <TypedContext value={report}>
          {/* Above the tabs: it stays whichever is open (CO-113). */}
          <GeneralSection
            key={`general-${round}`}
            value={draft}
            onChange={change}
            onUploading={setPhotosBusy}
          />
          {id ? (
            <Tabs
              selectedKey={tab}
              onSelectionChange={(key) => setTab(key as Tab)}
              className="gap-6"
            >
              <Tabs.ListContainer className="bg-brand-soft">
                <Tabs.List aria-label="Secciones del proyecto">
                  <Tabs.Tab id="info">
                    Info del proyecto
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="journal">
                    Diario
                    <Tabs.Indicator />
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs.ListContainer>
              {/* Both stay mounted: what is typed in one is kept in the other. */}
              <Tabs.Panel id="info" shouldForceMount className={panel}>
                {info}
              </Tabs.Panel>
              <Tabs.Panel id="journal" shouldForceMount className={panel}>
                <JournalSection
                  key={round}
                  {...shared}
                  draft={entry}
                  onDraft={setEntry}
                  onAdd={addEntry}
                  uploading={entryUploads > 0}
                  onUploading={(busy) =>
                    setEntryUploads((n) => n + (busy ? 1 : -1))
                  }
                />
              </Tabs.Panel>
            </Tabs>
          ) : (
            info
          )}
        </TypedContext>
      </EditingContext>

      {editing && (
        <div
          role="region"
          aria-label="Guardar el proyecto"
          className="sticky bottom-0 z-20 -mx-4 space-y-2 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur"
        >
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <p className="mr-auto text-sm text-muted">
              {dirty ? 'Cambios sin guardar' : 'Editando'}
            </p>
            <button
              type="button"
              className={buttonSecondary}
              onClick={cancel}
              disabled={saving || entryUploads > 0}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={buttonPrimary}
              onClick={() => void submit()}
              disabled={saving}
            >
              {saving ? 'Guardando…' : id ? 'Guardar' : 'Crear proyecto'}
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="¿Salir sin guardar?"
        message="Lo que cambiaste en el proyecto se pierde."
        confirmLabel="Salir"
        cancelLabel="Seguir editando"
        busy={false}
        error={null}
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      />
      <ConfirmDialog
        open={confirming}
        title={`¿Eliminar ${saved.title}?`}
        message="Se borra el proyecto con sus fotos y los documentos de sus patrones. Lo que anotaste como usado vuelve a contar en tu inventario."
        confirmLabel="Eliminar"
        busy={saving}
        error={dialogError}
        onConfirm={() => void remove()}
        onCancel={() => {
          setConfirming(false)
          setDialogError(null)
        }}
      />
    </>
  )
}
