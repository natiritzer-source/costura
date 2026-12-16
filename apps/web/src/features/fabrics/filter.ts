// Search, filters and sort order for the fabric list. Pure functions, tested.
import { normalize, typeKey } from './catalog.ts'
import { compositionText, fabricTitle, typeLabel } from './format.ts'
import { stockMeters } from './stock.ts'
import type {
  Drape,
  Ease,
  Fabric,
  Print,
  Sheerness,
  Structure,
} from './types.ts'

export type Filters = {
  query: string
  type: string
  fiber: string
  ease: Ease | ''
  location: string
  tag: string
  archived: boolean
  wish: boolean
  // «Más filtros» (CO-41).
  structure: Structure | ''
  print: Print | ''
  stretch: '' | 'yes' | 'no'
  drape: Drape | ''
  sheerness: Sheerness | ''
  quantity: '' | 'meters' | 'scrap'
}
export type SortOrder = 'recent' | 'name' | 'meters'

export const NO_FILTERS: Filters = {
  query: '',
  type: '',
  fiber: '',
  ease: '',
  location: '',
  tag: '',
  archived: false,
  wish: false,
  structure: '',
  print: '',
  stretch: '',
  drape: '',
  sheerness: '',
  quantity: '',
}

export function mainFiber(f: Pick<Fabric, 'composition'>): string | null {
  const [main] = [...f.composition].sort((a, b) => b.percent - a.percent)
  return main ? main.fiber : null
}

const haystack = (f: Fabric) =>
  normalize(
    [
      f.name,
      typeLabel(f.type),
      f.type,
      f.color,
      compositionText(f.composition),
      f.store,
      f.notes,
      f.location,
      ...f.tags,
    ].join(' '),
  )

export function filterFabrics(fabrics: Fabric[], filters: Filters): Fabric[] {
  const words = normalize(filters.query).split(/\s+/).filter(Boolean)
  return fabrics.filter(
    (f) =>
      f.archived === filters.archived &&
      f.wish === filters.wish &&
      (!filters.type || typeKey(f.type) === filters.type) &&
      (!filters.fiber ||
        normalize(mainFiber(f) ?? '') === normalize(filters.fiber)) &&
      (!filters.ease || f.ease?.value === filters.ease) &&
      (!filters.location || f.location === filters.location) &&
      (!filters.tag || f.tags.includes(filters.tag)) &&
      (!filters.structure || f.structure === filters.structure) &&
      (!filters.print || f.print === filters.print) &&
      (!filters.stretch ||
        (filters.stretch === 'yes'
          ? (f.stretchPercent ?? 0) > 0
          : f.stretchPercent === 0)) &&
      (!filters.drape || f.drape === filters.drape) &&
      (!filters.sheerness || f.sheerness === filters.sheerness) &&
      (!filters.quantity || (filters.quantity === 'scrap') === !!f.scrap) &&
      words.every((w) => haystack(f).includes(w)),
  )
}

export function sortFabrics(fabrics: Fabric[], order: SortOrder): Fabric[] {
  const list = [...fabrics]
  if (order === 'name')
    return list.sort((a, b) =>
      fabricTitle(a).localeCompare(fabricTitle(b), 'es'),
    )
  if (order === 'meters')
    return list.sort((a, b) => (stockMeters(b) ?? -1) - (stockMeters(a) ?? -1))
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export const moreFiltered = (f: Filters) =>
  Boolean(
    f.structure || f.print || f.stretch || f.drape || f.sheerness || f.quantity,
  )

export const isFiltered = (f: Filters) =>
  Boolean(f.query || f.type || f.fiber || f.ease || f.location || f.tag) ||
  moreFiltered(f)

// The types there are in the list, to choose one: only what would find something.
export const typesIn = (fabrics: Fabric[]) =>
  [
    ...new Map(
      fabrics
        .filter((f) => f.type)
        .map((f) => [typeKey(f.type), typeLabel(f.type)]),
    ),
  ]
    .map(([key, label]) => ({ key, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))
