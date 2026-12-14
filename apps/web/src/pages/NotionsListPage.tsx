import { useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../components/classes.ts'
import LocationTagFilters from '../components/LocationTagFilters.tsx'
import { usePreference } from '../components/preferences.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import ViewToggle, { type View } from '../components/ViewToggle.tsx'
import { listNotions } from '../features/notions/api.ts'
import { CATEGORIES } from '../features/notions/catalog.ts'
import {
  filterNotions,
  isFiltered,
  NO_FILTERS,
  sortNotions,
  type Filters,
  type SortOrder,
} from '../features/notions/filter.ts'
import NotionCard from '../features/notions/NotionCard.tsx'
import { useProjects } from '../features/projects/api.ts'
import { usedAmount } from '../features/projects/usage.ts'
import type { Notion, NotionCategory } from '../features/notions/types.ts'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; notions: Notion[] }

const select =
  'rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink'

export default function NotionsListPage() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [order, setOrder] = usePreference<SortOrder>(
    'costura.notions.order',
    'recent',
  )
  const [view, setView] = usePreference<View>('costura.notions.view', 'list')
  const set = (change: Partial<Filters>) =>
    setFilters((f) => ({ ...f, ...change }))

  useEffect(() => {
    let active = true
    listNotions()
      .then((notions) => active && setState({ kind: 'ok', notions }))
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [attempt])

  const notions = state.kind === 'ok' ? state.notions : []
  const projects = useProjects()
  const archivedCount = notions.filter((n) => n.archived).length
  const pool = filters.archived ? archivedCount : notions.length - archivedCount
  const shown = sortNotions(filterNotions(notions, filters), order)
  const one = pool === 1
  const noun = filters.archived
    ? one
      ? 'archivada'
      : 'archivadas'
    : one
      ? 'cosa'
      : 'cosas'
  const clear = () => setFilters({ ...NO_FILTERS, archived: filters.archived })

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Mercería</h1>
        <Link to="/merceria/nueva" className={buttonPrimary}>
          <Plus className="size-5" aria-hidden />
          Agregar mercería
        </Link>
      </div>

      {state.kind === 'loading' && (
        <p className="text-muted">Cargando tu mercería…</p>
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

      {state.kind === 'ok' && notions.length === 0 && (
        <div className={`${card} space-y-3 p-10 text-center`}>
          <p className="text-lg font-medium">
            Todavía no has cargado mercería.
          </p>
          <p className="text-muted">
            Cierres, botones, hilos, elásticos: anótalos para no comprar
            repetido.
          </p>
          <Link to="/merceria/nueva" className={buttonPrimary}>
            Agregar la primera
          </Link>
        </div>
      )}

      {state.kind === 'ok' && notions.length > 0 && (
        <>
          <div className="space-y-3">
            <div className="relative">
              <label htmlFor="search" className="sr-only">
                Buscar en mercería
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
                placeholder="Buscar en mercería"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="filter-category">
                Categoría
              </label>
              <select
                id="filter-category"
                className={select}
                value={filters.category}
                onChange={(e) =>
                  set({ category: e.target.value as NotionCategory | '' })
                }
              >
                <option value="">Todas las categorías</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <LocationTagFilters
                items={notions}
                location={filters.location}
                tag={filters.tag}
                onChange={set}
              />
              {archivedCount > 0 && (
                <label className="flex items-center gap-2 px-1 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.archived}
                    onChange={(e) => set({ archived: e.target.checked })}
                    className="size-4 accent-brand"
                  />
                  Archivadas ({archivedCount})
                </label>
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
                  <option value="recent">Recientes</option>
                  <option value="name">Nombre</option>
                </select>
                <ViewToggle view={view} onChange={setView} />
              </div>
            </div>
            <p className="text-sm text-muted" aria-live="polite">
              {shown.length === pool
                ? `${pool} ${noun}`
                : `${shown.length} de ${pool} ${noun}`}
            </p>
          </div>

          {shown.length === 0 ? (
            <div className={`${card} space-y-3 p-10 text-center`}>
              <p>Nada coincide con tu búsqueda.</p>
              <button type="button" className={buttonSecondary} onClick={clear}>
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
              {shown.map((n) => (
                <li key={n.id} className="flex">
                  <NotionCard
                    notion={n}
                    view={view}
                    used={usedAmount(n.id, projects)}
                  />
                </li>
              ))}
            </ul>
          )}
          {isFiltered(filters) && shown.length > 0 && (
            <button
              type="button"
              className="text-sm text-brand underline"
              onClick={clear}
            >
              Limpiar filtros
            </button>
          )}
        </>
      )}
    </Page>
  )
}
