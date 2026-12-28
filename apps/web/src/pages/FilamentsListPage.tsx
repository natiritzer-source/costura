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
import { listFilaments } from '../features/filaments/api.ts'
import { MATERIAL_INFO, materialLabel } from '../features/filaments/catalog.ts'
import {
  filterFilaments,
  isFiltered,
  NO_FILTERS,
  sortFilaments,
  type Filters,
  type SortOrder,
} from '../features/filaments/filter.ts'
import FilamentCard from '../features/filaments/FilamentCard.tsx'
import { weightText } from '../features/filaments/format.ts'
import { isLow, totalsByMaterial } from '../features/filaments/stock.ts'
import type { Filament } from '../features/filaments/types.ts'
import { options } from '../features/yarns/filter.ts'
import { useProjects } from '../features/projects/api.ts'
import { usedGrams } from '../features/projects/usage.ts'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; filaments: Filament[] }

export default function FilamentsListPage() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [order, setOrder] = usePreference<SortOrder>(
    'costura.filaments.order',
    'recent',
  )
  const [view, setView] = usePreference<View>('costura.filaments.view', 'list')
  const set = (change: Partial<Filters>) =>
    setFilters((f) => ({ ...f, ...change }))

  useEffect(() => {
    let active = true
    listFilaments()
      .then((filaments) => active && setState({ kind: 'ok', filaments }))
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [attempt])

  const filaments = state.kind === 'ok' ? state.filaments : []
  const projects = useProjects()
  const usedOf = (id: string) => usedGrams(id, projects)
  const archivedCount = filaments.filter((n) => n.archived).length
  const pool = filters.archived
    ? archivedCount
    : filaments.length - archivedCount
  const shown = sortFilaments(
    filterFilaments(filaments, filters),
    order,
    usedOf,
  )
  const one = pool === 1
  const noun = filters.archived
    ? one
      ? 'archivado'
      : 'archivados'
    : one
      ? 'bobina'
      : 'bobinas'
  const materials = MATERIAL_INFO.filter((m) =>
    filaments.some((f) => f.material === m.id),
  )
  const colors = options(filaments.map((f) => f.color))
  const totals = totalsByMaterial(filaments, usedOf)
  const spools = totals.reduce((s, t) => s + t.spools, 0)
  const low = filaments.filter(
    (f) => !f.archived && isLow(f, usedOf(f.id)),
  ).length
  const clear = () => setFilters({ ...NO_FILTERS, archived: filters.archived })

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Filamentos</h1>
        <Link to="/filamentos/nuevo" className={buttonPrimary}>
          <Plus className="size-5" aria-hidden />
          Agregar filamento
        </Link>
      </div>

      {state.kind === 'loading' && (
        <p className="text-muted">Cargando tus filamentos…</p>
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

      {state.kind === 'ok' && filaments.length === 0 && (
        <div className={`${card} space-y-3 p-10 text-center`}>
          <p className="text-lg font-medium">
            Todavía no has cargado filamentos.
          </p>
          <p className="text-muted">
            Carga cada bobina con su material y color, anota o pesa lo que usas
            y sabrás cuánto te queda antes de imprimir.
          </p>
          <Link to="/filamentos/nuevo" className={buttonPrimary}>
            Agregar la primera
          </Link>
        </div>
      )}

      {state.kind === 'ok' && filaments.length > 0 && (
        <>
          {totals.length > 0 && (
            <section
              aria-label="Lo que tienes"
              className="flex flex-wrap gap-2"
            >
              {totals.length > 1 && (
                <div className={`${card} bg-brand-soft px-4 py-2`}>
                  <p className="text-sm text-muted">Total</p>
                  <p className="font-semibold">
                    {weightText(totals.reduce((s, t) => s + t.grams, 0))}{' '}
                    <span className="text-sm font-normal text-muted">
                      · {spools} {spools === 1 ? 'bobina' : 'bobinas'}
                    </span>
                  </p>
                </div>
              )}
              {totals.map((t) => (
                <div key={t.label} className={`${card} px-4 py-2`}>
                  <p className="text-sm text-muted">{t.label}</p>
                  <p className="font-semibold">
                    {weightText(t.grams)}{' '}
                    <span className="text-sm font-normal text-muted">
                      · {t.spools} {t.spools === 1 ? 'bobina' : 'bobinas'}
                    </span>
                  </p>
                </div>
              ))}
              {low > 0 && (
                <p className="self-center text-sm font-medium text-amber-800 dark:text-amber-300">
                  {low === 1
                    ? '1 bobina está por terminarse.'
                    : `${low} bobinas están por terminarse.`}
                </p>
              )}
            </section>
          )}
          <div className="space-y-3">
            <div className="relative">
              <label htmlFor="search" className="sr-only">
                Buscar en filamentos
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
                placeholder="Buscar en filamentos"
              />
            </div>
            <div className={filterBar}>
              {materials.length > 0 && (
                <>
                  <label
                    className="sr-only"
                    id="filter-material-label"
                    htmlFor="filter-material"
                  >
                    Material
                  </label>
                  <Select
                    id="filter-material"
                    className={filter}
                    value={filters.material}
                    onChange={(v) => set({ material: v })}
                  >
                    <option value="">Todos los materiales</option>
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {materialLabel(m.id)}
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
                items={filaments}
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
                  Archivados ({archivedCount})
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
                  <option value="grams">Más gramos</option>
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
                  <FilamentCard filament={n} used={usedOf(n.id)} view={view} />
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
