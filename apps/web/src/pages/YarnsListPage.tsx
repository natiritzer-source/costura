import { useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import Select from '../components/Select.tsx'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  filter,
  filterBar,
  input,
} from '../components/classes.ts'
import LocationTagFilters from '../components/LocationTagFilters.tsx'
import { usePreference } from '../components/preferences.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import ViewToggle, { type View } from '../components/ViewToggle.tsx'
import { listYarns } from '../features/yarns/api.ts'
import { fiberLabel, THICKNESSES } from '../features/yarns/catalog.ts'
import { thicknessText } from '../features/yarns/format.ts'
import {
  filterYarns,
  isFiltered,
  options,
  NO_FILTERS,
  sortYarns,
  type Filters,
  type SortOrder,
} from '../features/yarns/filter.ts'
import YarnCard from '../features/yarns/YarnCard.tsx'
import type { Yarn } from '../features/yarns/types.ts'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; yarns: Yarn[] }

export default function YarnsListPage() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [order, setOrder] = usePreference<SortOrder>(
    'costura.yarns.order',
    'recent',
  )
  const [view, setView] = usePreference<View>('costura.yarns.view', 'list')
  const set = (change: Partial<Filters>) =>
    setFilters((f) => ({ ...f, ...change }))

  useEffect(() => {
    let active = true
    listYarns()
      .then((yarns) => active && setState({ kind: 'ok', yarns }))
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [attempt])

  const yarns = state.kind === 'ok' ? state.yarns : []
  const archivedCount = yarns.filter((n) => n.archived).length
  const pool = filters.archived ? archivedCount : yarns.length - archivedCount
  const shown = sortYarns(filterYarns(yarns, filters), order)
  const one = pool === 1
  const noun = filters.archived
    ? one
      ? 'archivada'
      : 'archivadas'
    : one
      ? 'lana'
      : 'lanas'
  const fibers = options(
    yarns.flatMap((y) => y.composition.map((c) => c.fiber)),
  )
  const colors = options(yarns.map((y) => y.color))
  const clear = () => setFilters({ ...NO_FILTERS, archived: filters.archived })

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Lanas</h1>
        <Link to="/lanas/nueva" className={buttonPrimary}>
          <Plus className="size-5" aria-hidden />
          Agregar lana
        </Link>
      </div>

      {state.kind === 'loading' && (
        <p className="text-muted">Cargando tus lanas…</p>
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

      {state.kind === 'ok' && yarns.length === 0 && (
        <div className={`${card} space-y-3 p-10 text-center`}>
          <p className="text-lg font-medium">Todavía no has cargado lanas.</p>
          <p className="text-muted">
            Anota cuántos ovillos tienes y de qué lote, y sabrás cuántos metros
            te quedan para tejer.
          </p>
          <Link to="/lanas/nueva" className={buttonPrimary}>
            Agregar la primera
          </Link>
        </div>
      )}

      {state.kind === 'ok' && yarns.length > 0 && (
        <>
          <div className="space-y-3">
            <div className="relative">
              <label htmlFor="search" className="sr-only">
                Buscar en lanas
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
                placeholder="Buscar en lanas"
              />
            </div>
            <div className={filterBar}>
              <label
                className="sr-only"
                id="filter-thickness-label"
                htmlFor="filter-thickness"
              >
                Grosor
              </label>
              <Select
                id="filter-thickness"
                className={filter}
                value={filters.thickness}
                onChange={(v) => set({ thickness: v })}
              >
                <option value="">Todos los grosores</option>
                {THICKNESSES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {thicknessText(t.value)}
                  </option>
                ))}
              </Select>
              {fibers.length > 0 && (
                <>
                  <label
                    className="sr-only"
                    id="filter-fiber-label"
                    htmlFor="filter-fiber"
                  >
                    Fibra
                  </label>
                  <Select
                    id="filter-fiber"
                    className={filter}
                    value={filters.fiber}
                    onChange={(v) => set({ fiber: v })}
                  >
                    <option value="">Todas las fibras</option>
                    {fibers.map((f) => (
                      <option key={f} value={f}>
                        {fiberLabel(f)}
                      </option>
                    ))}
                  </Select>
                </>
              )}
              {colors.length > 0 && (
                <>
                  <label
                    className="sr-only"
                    id="filter-color-label"
                    htmlFor="filter-color"
                  >
                    Color
                  </label>
                  <Select
                    id="filter-color"
                    className={filter}
                    value={filters.color}
                    onChange={(v) => set({ color: v })}
                  >
                    <option value="">Todos los colores</option>
                    {colors.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </>
              )}
              <LocationTagFilters
                items={yarns}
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
                    className="size-4"
                  />
                  Archivadas ({archivedCount})
                </label>
              )}
              <div className="col-span-2 flex items-center gap-2 sm:ml-auto">
                <label className="sr-only" id="sort-label" htmlFor="sort">
                  Ordenar
                </label>
                <Select
                  id="sort"
                  className={filter}
                  value={order}
                  onChange={(v) => setOrder(v as SortOrder)}
                >
                  <option value="recent">Recientes</option>
                  <option value="name">Nombre</option>
                  <option value="meters">Más metros</option>
                </Select>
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
                  ? 'grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4'
                  : 'grid auto-rows-fr gap-3 md:grid-cols-2'
              }
            >
              {shown.map((n) => (
                <li key={n.id} className="flex">
                  <YarnCard yarn={n} view={view} />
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
