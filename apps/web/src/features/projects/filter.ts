// Search, filters and sort order for the project list.
import { normalize } from '../fabrics/catalog.ts'
import {
  STATUSES,
  type Craft,
  type Project,
  type ProjectStatus,
} from './types.ts'

export type Filters = {
  query: string
  status: ProjectStatus | ''
  craft: Craft | ''
  tag: string
  person: string
  // '' every visible collection, 'none' without one, or a collection's id.
  collection: string
}
export type SortOrder = 'updated' | 'created' | 'deadline' | 'status'

export const NO_FILTERS: Filters = {
  query: '',
  status: '',
  craft: '',
  tag: '',
  person: '',
  collection: '',
}

const haystack = (p: Project) =>
  normalize(
    [
      p.title,
      p.description,
      ...p.tags,
      ...p.patterns.flatMap((x) => [x.name, x.size]),
      ...p.models.map((x) => x.name),
      ...p.pieces.map((x) => x.name),
    ].join(' '),
  )

// `hidden`: ids of hidden collections, whose projects only show when chosen.
export function filterProjects(
  projects: Project[],
  f: Filters,
  hidden: ReadonlySet<string> = new Set(),
): Project[] {
  const words = normalize(f.query).split(/\s+/).filter(Boolean)
  return projects.filter(
    (p) =>
      (f.collection === ''
        ? !p.collectionId || !hidden.has(p.collectionId)
        : f.collection === 'none'
          ? !p.collectionId
          : p.collectionId === f.collection) &&
      (!f.status || p.status === f.status) &&
      (!f.craft || p.craft === f.craft) &&
      (!f.tag || p.tags.includes(f.tag)) &&
      (!f.person || p.madeFor.includes(f.person)) &&
      words.every((w) => haystack(p).includes(w)),
  )
}

export function sortProjects(projects: Project[], order: SortOrder): Project[] {
  const list = [...projects]
  switch (order) {
    case 'created':
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'deadline':
      // Closest first; projects without a deadline go last.
      return list.sort((a, b) =>
        (a.deadline || '9999').localeCompare(b.deadline || '9999'),
      )
    case 'status':
      return list.sort(
        (a, b) =>
          STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) ||
          b.updatedAt.localeCompare(a.updatedAt),
      )
    default:
      return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }
}

export const isFiltered = (f: Filters) =>
  Boolean(f.query || f.status || f.craft || f.tag || f.person)
