// Search, filters and sort order for the notion list.
import { normalize } from '../fabrics/catalog.ts'
import { categoryLabel } from './catalog.ts'
import { notionTitle } from './format.ts'
import type { Notion, NotionCategory } from './types.ts'

export type Filters = {
  query: string
  category: NotionCategory | ''
  location: string
  tag: string
  archived: boolean
}
export type SortOrder = 'recent' | 'name'

export const NO_FILTERS: Filters = {
  query: '',
  category: '',
  location: '',
  tag: '',
  archived: false,
}

const haystack = (n: Notion) =>
  normalize(
    [
      n.name,
      categoryLabel(n.category),
      n.color,
      ...Object.values(n.details),
      n.store,
      n.notes,
      n.location,
      ...n.tags,
    ].join(' '),
  )

export function filterNotions(notions: Notion[], f: Filters): Notion[] {
  const words = normalize(f.query).split(/\s+/).filter(Boolean)
  return notions.filter(
    (n) =>
      n.archived === f.archived &&
      (!f.category || n.category === f.category) &&
      (!f.location || n.location === f.location) &&
      (!f.tag || n.tags.includes(f.tag)) &&
      words.every((w) => haystack(n).includes(w)),
  )
}

export function sortNotions(notions: Notion[], order: SortOrder): Notion[] {
  const list = [...notions]
  if (order === 'name')
    return list.sort((a, b) =>
      notionTitle(a).localeCompare(notionTitle(b), 'es'),
    )
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export const isFiltered = (f: Filters) =>
  Boolean(f.query || f.category || f.location || f.tag)
