import { useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../components/classes.ts'
import { usePreference } from '../components/preferences.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import ViewToggle, { type View } from '../components/ViewToggle.tsx'
import { usePeople } from '../features/people/api.ts'
import { listProjects } from '../features/projects/api.ts'
import {
  filterProjects,
  isFiltered,
  NO_FILTERS,
  sortProjects,
  type Filters,
  type SortOrder,
} from '../features/projects/filter.ts'
import ProjectCard from '../features/projects/ProjectCard.tsx'
import CollectionBar from '../features/projects/CollectionBar.tsx'
import { useCollections } from '../features/projects/collections.ts'
import { STATUS_LABELS } from '../features/projects/statuses.ts'
import { CRAFT_LABELS } from '../features/projects/crafts.ts'
import {
  STATUSES,
  type Project,
  CRAFTS,
  type Craft,
  type ProjectStatus,
} from '../features/projects/types.ts'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; projects: Project[] }

const select =
  'rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink'

export default function ProjectsListPage() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [collection, setCollection] = usePreference(
    'costura.projects.collection',
    '',
  )
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const { collections, reload } = useCollections()
  const [order, setOrder] = usePreference<SortOrder>(
    'costura.projects.order',
    'updated',
  )
  const [view, setView] = usePreference<View>('costura.projects.view', 'grid')
  const { people } = usePeople()
  const set = (change: Partial<Filters>) =>
    setFilters((f) => ({ ...f, ...change }))

  useEffect(() => {
    let active = true
    listProjects()
      .then((projects) => active && setState({ kind: 'ok', projects }))
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [attempt])

  const projects = state.kind === 'ok' ? state.projects : []
  // A collection that was deleted is no longer chosen.
  const chosen =
    collection === '' ||
    collection === 'none' ||
    collections.some((c) => c.id === collection)
      ? collection
      : ''
  const hidden = new Set(collections.filter((c) => c.hidden).map((c) => c.id))
  const inView = filterProjects(
    projects,
    { ...NO_FILTERS, collection: chosen },
    hidden,
  )
  const shown = sortProjects(
    filterProjects(projects, { ...filters, collection: chosen }, hidden),
    order,
  )
  const tags = [...new Set(projects.flatMap((p) => p.tags))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
  const crafts = CRAFTS.filter((c) => projects.some((p) => p.craft === c))
  const madeFor = people.filter((p) =>
    projects.some((x) => x.madeFor.includes(p.id)),
  )
  const noun = inView.length === 1 ? 'proyecto' : 'proyectos'

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Proyectos</h1>
        <Link to="/proyectos/nuevo" className={buttonPrimary}>
          <Plus className="size-5" aria-hidden />
          Nuevo proyecto
        </Link>
      </div>

      {state.kind === 'loading' && (
        <p className="text-muted">Cargando tus proyectos…</p>
      )}
      {state.kind === 'error' && (
        <div className="space-y-3">
          <ErrorMessage>{state.message}</ErrorMessage>
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setAttempt((n) => n + 1)}
          >
            Reintentar
          </button>
        </div>
      )}

      {state.kind === 'ok' && projects.length === 0 && (
        <div className={`${card} space-y-3 p-10 text-center`}>
          <p className="text-lg font-medium">Todavía no tienes proyectos.</p>
          <p className="text-muted">
            Anota esa prenda que tienes en la cabeza: empieza como idea y la
            llevas hasta terminada, con sus telas y su mercería.
          </p>
          <Link to="/proyectos/nuevo" className={buttonPrimary}>
            Crear el primero
          </Link>
        </div>
      )}

      {state.kind === 'ok' && projects.length > 0 && (
        <>
          <CollectionBar
            collections={collections}
            projects={projects}
            value={chosen}
            onChange={setCollection}
            reload={async () => {
              await reload()
              setAttempt((n) => n + 1)
            }}
          />
          <div className="space-y-3">
            <div className="relative">
              <label htmlFor="search" className="sr-only">
                Buscar proyectos
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <input
                id="search"
                type="search"
                className={`${input} pl-10`}
                value={filters.query}
                onChange={(e) => set({ query: e.target.value })}
                placeholder="Buscar proyectos"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="filter-status">
                Estado
              </label>
              <select
                id="filter-status"
                className={select}
                value={filters.status}
                onChange={(e) =>
                  set({ status: e.target.value as ProjectStatus | '' })
                }
              >
                <option value="">Todos los estados</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              {crafts.length > 1 && (
                <>
                  <label className="sr-only" htmlFor="filter-craft">
                    Tipo
                  </label>
                  <select
                    id="filter-craft"
                    className={select}
                    value={filters.craft}
                    onChange={(e) =>
                      set({ craft: e.target.value as Craft | '' })
                    }
                  >
                    <option value="">Todos los tipos</option>
                    {crafts.map((c) => (
                      <option key={c} value={c}>
                        {CRAFT_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </>
              )}
              {madeFor.length > 0 && (
                <>
                  <label className="sr-only" htmlFor="filter-person">
                    Para quién
                  </label>
                  <select
                    id="filter-person"
                    className={select}
                    value={filters.person}
                    onChange={(e) => set({ person: e.target.value })}
                  >
                    <option value="">Para cualquiera</option>
                    {madeFor.map((p) => (
                      <option key={p.id} value={p.id}>
                        Para {p.name}
                      </option>
                    ))}
                  </select>
                </>
              )}
              {tags.length > 0 && (
                <>
                  <label className="sr-only" htmlFor="filter-tag">
                    Etiqueta
                  </label>
                  <select
                    id="filter-tag"
                    className={select}
                    value={filters.tag}
                    onChange={(e) => set({ tag: e.target.value })}
                  >
                    <option value="">Cualquier etiqueta</option>
                    {tags.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </>
              )}
              <div className="ml-auto flex items-center gap-2">
                <label className="sr-only" htmlFor="sort">
                  Ordenar
                </label>
                <select
                  id="sort"
                  className={select}
                  value={order}
                  onChange={(e) => setOrder(e.target.value as SortOrder)}
                >
                  <option value="updated">Actualizados</option>
                  <option value="created">Creados</option>
                  <option value="deadline">Fecha límite</option>
                  <option value="status">Estado</option>
                </select>
                <ViewToggle view={view} onChange={setView} />
              </div>
            </div>
            <p className="text-sm text-muted" aria-live="polite">
              {shown.length === inView.length
                ? `${inView.length} ${noun}`
                : `${shown.length} de ${inView.length} ${noun}`}
            </p>
          </div>

          {shown.length === 0 ? (
            <div className={`${card} space-y-3 p-10 text-center`}>
              <p>Nada coincide con tu búsqueda.</p>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => setFilters(NO_FILTERS)}
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <ul
              className={
                view === 'grid'
                  ? 'grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'
                  : 'grid auto-rows-fr gap-3 md:grid-cols-2'
              }
            >
              {shown.map((p) => (
                <li key={p.id} className="flex">
                  <ProjectCard project={p} people={people} view={view} />
                </li>
              ))}
            </ul>
          )}
          {isFiltered(filters) && shown.length > 0 && (
            <button
              type="button"
              className="text-sm text-brand underline"
              onClick={() => setFilters(NO_FILTERS)}
            >
              Limpiar filtros
            </button>
          )}
        </>
      )}
    </Page>
  )
}
