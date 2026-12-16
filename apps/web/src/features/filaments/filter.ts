// Search, filters and sort order for the filament list.
import { normalize } from '../fabrics/catalog.ts'
import { materialLabel } from './catalog.ts'
import { filamentTitle } from './format.ts'
import { gramsLeft } from './stock.ts'
import type { Filament } from './types.ts'

export type Filters = {
  query: string
  material: string
  color: string
  location: string
  tag: string
  archived: boolean
}
export type SortOrder = 'recent' | 'name' | 'grams'

export const NO_FILTERS: Filters = {
  query: '',
  material: '',
  color: '',
  location: '',
  tag: '',
  archived: false,
}

const haystack = (f: Filament) =>
  normalize(
    [
      f.name,
      f.brand,
      materialLabel(f.material),
      f.color,
      f.store,
      f.notes,
      f.location,
      ...f.tags,
    ].join(' '),
  )

export function filterFilaments(list: Filament[], f: Filters): Filament[] {
  const words = normalize(f.query).split(/\s+/).filter(Boolean)
  return list.filter(
    (x) =>
      x.archived === f.archived &&
      (!f.material || x.material === f.material) &&
      (!f.color || normalize(x.color) === normalize(f.color)) &&
      (!f.location || x.location === f.location) &&
      (!f.tag || x.tags.includes(f.tag)) &&
      words.every((w) => haystack(x).includes(w)),
  )
}

export function sortFilaments(
  list: Filament[],
  order: SortOrder,
  usedOf: (id: string) => number = () => 0,
): Filament[] {
  const copy = [...list]
  if (order === 'name')
    return copy.sort((a, b) =>
      filamentTitle(a).localeCompare(filamentTitle(b), 'es'),
    )
  if (order === 'grams')
    return copy.sort(
      (a, b) =>
        (gramsLeft(b, usedOf(b.id)) ?? -1) - (gramsLeft(a, usedOf(a.id)) ?? -1),
    )
  return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export const isFiltered = (f: Filters) =>
  Boolean(f.query || f.material || f.color || f.location || f.tag)
