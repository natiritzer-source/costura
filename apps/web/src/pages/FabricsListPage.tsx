import { useEffect, useState } from 'react'
import { LayoutGrid, List, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../components/classes.ts'
import { usePreference } from '../components/preferences.ts'
import LocationTagFilters from '../components/LocationTagFilters.tsx'
import { ErrorMessage, Page } from '../components/ui.tsx'
import { listFabrics } from '../features/fabrics/api.ts'
import {
  DRAPE_LABELS,
  FIBERS,
  PRINT_LABELS,
  SHEERNESS_LABELS,
  STRUCTURE_LABELS,
} from '../features/fabrics/catalog.ts'
import FabricCard from '../features/fabrics/FabricCard.tsx'
import { useProjects } from '../features/projects/api.ts'
import { usedMeters } from '../features/projects/usage.ts'
import {
  filterFabrics,
  isFiltered,
  moreFiltered,
  NO_FILTERS,
  sortFabrics,
  typesIn,
  type Filters,
  type SortOrder,
} from '../features/fabrics/filter.ts'
import { EASE_LABELS } from '../features/fabrics/suggest.ts'
import type { Ease, Fabric } from '../features/fabrics/types.ts'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; fabrics: Fabric[] }

const select =
  'rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink'

// A filter select: «all» first, then every value of a fixed list.
function FilterSelect<T extends string>({
  id,
  label,
  all,
  value,
  labels,
  onChange,
}: {
  id: string
  label: string
  all: string
  value: T | ''
  labels: Record<T, string>
  onChange: (value: T | '') => void
}) {
  return (
    <>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={select}
        value={value}
        onChange={(e) => onChange(e.target.value as T | '')}
      >
        <option value="">{all}</option>
        {(Object.keys(labels) as T[]).map((k) => (
          <option key={k} value={k}>
            {labels[k]}
          </option>
        ))}
      </select>
    </>
  )
}

export default function FabricsListPage() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [order, setOrder] = usePreference<SortOrder>(
    'costura.fabrics.order',
    'recent',
  )
  const [view, setView] = usePreference<'list' | 'grid'>(
    'costura.fabrics.view',
    'list',
  )
  const set = (change: Partial<Filters>) =>
    setFilters((f) => ({ ...f, ...change }))
  const [more, setMore] = useState(false)

  useEffect(() => {
    let active = true
    listFabrics()
      .then((fabrics) => active && setState({ kind: 'ok', fabrics }))
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [attempt])

  const fabrics = state.kind === 'ok' ? state.fabrics : []
  const projects = useProjects()
  const active = fabrics.filter((f) => !f.archived)
  const archivedCount = fabrics.length - active.length
  const wishCount = active.filter((f) => f.wish).length
  const shown = sortFabrics(filterFabrics(fabrics, filters), order)
  const pool = fabrics.filter(
    (f) => f.archived === filters.archived && f.wish === filters.wish,
  ).length
  const one = pool === 1
  const noun = filters.wish
    ? one
      ? 'deseo'
      : 'deseos'
    : filters.archived
      ? one
        ? 'archivada'
        : 'archivadas'
      : one
        ? 'tela'
        : 'telas'

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Telas</h1>
        <Link to="/telas/nueva" className={buttonPrimary}>
          <Plus className="size-5" aria-hidden />
          Agregar tela
        </Link>
      </div>

      {state.kind === 'loading' && (
        <p className="text-muted">Cargando tus telas…</p>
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

      {state.kind === 'ok' && fabrics.length === 0 && (
        <div className={`${card} space-y-3 p-10 text-center`}>
          <p className="text-lg font-medium">Todavía no has cargado telas.</p>
          <p className="text-muted">
            Cárgalas para saber qué tienes antes de comprar más.
          </p>
          <Link to="/telas/nueva" className={buttonPrimary}>
            Agregar tu primera tela
          </Link>
        </div>
      )}

      {state.kind === 'ok' && fabrics.length > 0 && (
        <>
          <div className="space-y-3">
            <div className="relative">
              <label htmlFor="search" className="sr-only">
                Buscar en telas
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
                placeholder="Buscar en telas"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="filter-type">
                Tipo
              </label>
              <select
                id="filter-type"
                className={select}
                value={filters.type}
                onChange={(e) => set({ type: e.target.value })}
              >
                <option value="">Todos los tipos</option>
                {typesIn(fabrics).map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor="filter-fiber">
                Fibra principal
              </label>
              <select
                id="filter-fiber"
                className={select}
                value={filters.fiber}
                onChange={(e) => set({ fiber: e.target.value })}
              >
                <option value="">Todas las fibras</option>
                {FIBERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor="filter-ease">
                Facilidad
              </label>
              <select
                id="filter-ease"
                className={select}
                value={filters.ease}
                onChange={(e) => set({ ease: e.target.value as Ease | '' })}
              >
                <option value="">Cualquier facilidad</option>
                {(Object.keys(EASE_LABELS) as Ease[]).map((k) => (
                  <option key={k} value={k}>
                    {EASE_LABELS[k]}
                  </option>
                ))}
              </select>
              <LocationTagFilters
                items={fabrics}
                location={filters.location}
                tag={filters.tag}
                onChange={set}
              />
              <button
                type="button"
                className={`${select} inline-flex items-center gap-1.5 ${more || moreFiltered(filters) ? 'border-brand text-brand' : ''}`}
                aria-expanded={more}
                aria-controls="more-filters"
                onClick={() => setMore((m) => !m)}
              >
                <SlidersHorizontal className="size-4" aria-hidden />
                Más filtros
              </button>
              {(wishCount > 0 || filters.wish) && (
                <label className="flex items-center gap-2 px-1 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.wish}
                    onChange={(e) => set({ wish: e.target.checked })}
                    className="size-4 accent-brand"
                  />
                  Lista de deseos ({wishCount})
                </label>
              )}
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
                  <option value="meters">Más metros</option>
                </select>
                <div
                  className="flex rounded-lg border border-line bg-card p-0.5"
                  role="group"
                  aria-label="Vista"
                >
                  {(
                    [
                      ['list', List, 'Ver en lista'],
                      ['grid', LayoutGrid, 'Ver en cuadrícula'],
                    ] as const
                  ).map(([value, Icon, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={view === value}
                      aria-label={label}
                      title={label}
                      onClick={() => setView(value)}
                      className={`rounded-md p-1.5 ${view === value ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink'}`}
                    >
                      <Icon className="size-5" aria-hidden />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {more && (
              <div
                id="more-filters"
                className="flex flex-wrap items-center gap-2"
              >
                <FilterSelect
                  id="filter-quantity"
                  label="Cantidad"
                  all="Metros y retazos"
                  value={filters.quantity}
                  labels={{ meters: 'En metros', scrap: 'Solo retazos' }}
                  onChange={(quantity) => set({ quantity })}
                />
                <FilterSelect
                  id="filter-structure"
                  label="Tejido"
                  all="Cualquier tejido"
                  value={filters.structure}
                  labels={STRUCTURE_LABELS}
                  onChange={(structure) => set({ structure })}
                />
                <FilterSelect
                  id="filter-print"
                  label="Estampado"
                  all="Cualquier estampado"
                  value={filters.print}
                  labels={PRINT_LABELS}
                  onChange={(print) => set({ print })}
                />
                <FilterSelect
                  id="filter-stretch"
                  label="Elasticidad"
                  all="Con o sin elasticidad"
                  value={filters.stretch}
                  labels={{ yes: 'Estira', no: 'No estira' }}
                  onChange={(stretch) => set({ stretch })}
                />
                <FilterSelect
                  id="filter-drape"
                  label="Caída"
                  all="Cualquier caída"
                  value={filters.drape}
                  labels={DRAPE_LABELS}
                  onChange={(drape) => set({ drape })}
                />
                <FilterSelect
                  id="filter-sheer"
                  label="Transparencia"
                  all="Cualquier transparencia"
                  value={filters.sheerness}
                  labels={SHEERNESS_LABELS}
                  onChange={(sheerness) => set({ sheerness })}
                />
              </div>
            )}
            <p className="text-sm text-muted" aria-live="polite">
              {shown.length === pool
                ? `${pool} ${noun}`
                : `${shown.length} de ${pool} ${noun}`}
            </p>
          </div>

          {shown.length === 0 ? (
            <div className={`${card} space-y-3 p-10 text-center`}>
              <p>Ninguna tela coincide con tu búsqueda.</p>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() =>
                  setFilters({
                    ...NO_FILTERS,
                    archived: filters.archived,
                    wish: filters.wish,
                  })
                }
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
              {shown.map((f) => (
                <li key={f.id} className="flex">
                  <FabricCard
                    fabric={f}
                    view={view}
                    used={usedMeters(f.id, projects)}
                  />
                </li>
              ))}
            </ul>
          )}
          {isFiltered(filters) && shown.length > 0 && (
            <button
              type="button"
              className="text-sm text-brand underline"
              onClick={() =>
                setFilters({
                  ...NO_FILTERS,
                  archived: filters.archived,
                  wish: filters.wish,
                })
              }
            >
              Limpiar filtros
            </button>
          )}
        </>
      )}
    </Page>
  )
}
