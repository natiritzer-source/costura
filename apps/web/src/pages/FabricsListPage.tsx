import { useEffect, useState } from 'react'
import { Heart, Plus, Search, SlidersHorizontal } from 'lucide-react'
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
import { usePreference } from '../components/preferences.ts'
import ViewToggle from '../components/ViewToggle.tsx'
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
      <label className="sr-only" id={`${id}-label`} htmlFor={id}>
        {label}
      </label>
      <Select
        id={id}
        className={filter}
        value={value}
        onChange={(v) => onChange(v as T | '')}
      >
        <option value="">{all}</option>
        {(Object.keys(labels) as T[]).map((k) => (
          <option key={k} value={k}>
            {labels[k]}
          </option>
        ))}
      </Select>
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
  const shown = sortFabrics(filterFabrics(fabrics, filters), order)
  const pool = fabrics.filter((f) => f.archived === filters.archived).length
  const one = pool === 1
  const noun = filters.archived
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
        <div className="flex flex-wrap gap-2">
          {/* What you want to buy lives apart, in the wishlist (CO-93). */}
          <Link to="/wishlist?nuevo=fabric" className={buttonSecondary}>
            <Heart className="size-5" aria-hidden />
            Agregar a la wishlist
          </Link>
          <Link to="/telas/nueva" className={buttonPrimary}>
            <Plus className="size-5" aria-hidden />
            Agregar tela
          </Link>
        </div>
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
            <div className={filterBar}>
              <label
                className="sr-only"
                id="filter-type-label"
                htmlFor="filter-type"
              >
                Tipo
              </label>
              <Select
                id="filter-type"
                className={filter}
                value={filters.type}
                onChange={(v) => set({ type: v })}
              >
                <option value="">Todos los tipos</option>
                {typesIn(fabrics).map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </Select>
              <label
                className="sr-only"
                id="filter-fiber-label"
                htmlFor="filter-fiber"
              >
                Fibra principal
              </label>
              <Select
                id="filter-fiber"
                className={filter}
                value={filters.fiber}
                onChange={(v) => set({ fiber: v })}
              >
                <option value="">Todas las fibras</option>
                {FIBERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </Select>
              <label
                className="sr-only"
                id="filter-ease-label"
                htmlFor="filter-ease"
              >
                Facilidad
              </label>
              <Select
                id="filter-ease"
                className={filter}
                value={filters.ease}
                onChange={(v) => set({ ease: v as Ease | '' })}
              >
                <option value="">Cualquier facilidad</option>
                {(Object.keys(EASE_LABELS) as Ease[]).map((k) => (
                  <option key={k} value={k}>
                    {EASE_LABELS[k]}
                  </option>
                ))}
              </Select>
              <LocationTagFilters
                items={fabrics}
                location={filters.location}
                tag={filters.tag}
                onChange={set}
              />
              <button
                type="button"
                className={`${buttonSecondary} w-full sm:w-auto ${more || moreFiltered(filters) ? 'text-brand' : ''}`}
                aria-expanded={more}
                aria-controls="more-filters"
                onClick={() => setMore((m) => !m)}
              >
                <SlidersHorizontal className="size-4" aria-hidden />
                Más filtros
              </button>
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
            {more && (
              <div id="more-filters" className={filterBar}>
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
                  ? 'grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4'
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
