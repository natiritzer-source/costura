// Search, filters and sort order for the yarn list.
import { normalize } from '../fabrics/catalog.ts'
import { fiberLabel } from './catalog.ts'
import { metersLeft, thicknessText, yarnTitle } from './format.ts'
import type { Yarn } from './types.ts'

export type Filters = {
  query: string
  thickness: string // '' is any; '0' is lace
  fiber: string
  color: string
  location: string
  tag: string
  archived: boolean
}
export type SortOrder = 'recent' | 'name' | 'meters'

export const NO_FILTERS: Filters = {
  query: '',
  thickness: '',
  fiber: '',
  color: '',
  location: '',
  tag: '',
  archived: false,
}

const haystack = (y: Yarn) =>
  normalize(
    [
      y.name,
      y.brand,
      y.color,
      y.colorNumber,
      y.dyeLot,
      thicknessText(y.thickness),
      ...y.composition.map((c) => fiberLabel(c.fiber)),
      y.store,
      y.notes,
      y.location,
      ...y.tags,
    ].join(' '),
  )

export function filterYarns(yarns: Yarn[], f: Filters): Yarn[] {
  const words = normalize(f.query).split(/\s+/).filter(Boolean)
  return yarns.filter(
    (y) =>
      y.archived === f.archived &&
      (!f.thickness || String(y.thickness) === f.thickness) &&
      (!f.fiber ||
        y.composition.some((c) => normalize(c.fiber) === normalize(f.fiber))) &&
      (!f.color || normalize(y.color) === normalize(f.color)) &&
      (!f.location || y.location === f.location) &&
      (!f.tag || y.tags.includes(f.tag)) &&
      words.every((w) => haystack(y).includes(w)),
  )
}

export function sortYarns(yarns: Yarn[], order: SortOrder): Yarn[] {
  const list = [...yarns]
  if (order === 'name')
    return list.sort((a, b) => yarnTitle(a).localeCompare(yarnTitle(b), 'es'))
  if (order === 'meters')
    return list.sort((a, b) => (metersLeft(b) ?? -1) - (metersLeft(a) ?? -1))
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export const isFiltered = (f: Filters) =>
  Boolean(f.query || f.thickness || f.fiber || f.color || f.location || f.tag)

// The different values on the list, ignoring case and accents, for a filter.
export function options(values: string[]): string[] {
  const seen = new Map<string, string>()
  for (const v of values.filter(Boolean))
    if (!seen.has(normalize(v))) seen.set(normalize(v), v)
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'es'))
}
