// How «Tareas y compras» groups the lists of every project (CO-37). Pure, tested.
import type { Collection } from '../projects/collections.ts'
import { STATUS_LABELS } from '../projects/statuses.ts'
import { STATUSES, type Project } from '../projects/types.ts'

export type GroupBy = 'status' | 'collection'
export type Show = 'all' | 'purchases' | 'tasks'

type Listed = Pick<
  Project,
  'id' | 'status' | 'collectionId' | 'tasks' | 'purchases' | 'updatedAt'
>

// Whether a project has something to show.
export function hasItems(p: Listed, show: Show, hideDone: boolean) {
  const open = <T extends { done: boolean }>(list: T[]) =>
    hideDone ? list.filter((x) => !x.done) : list
  return (
    (show !== 'tasks' && open(p.purchases).length > 0) ||
    (show !== 'purchases' && open(p.tasks).length > 0)
  )
}

// Groups in order, each with its projects (latest change first); empty groups
// are left out. Projects in hidden collections are left out.
export function groupProjects<P extends Listed>(
  projects: P[],
  collections: Collection[],
  by: GroupBy,
  show: Show,
  hideDone: boolean,
): { key: string; label: string; projects: P[] }[] {
  const hidden = new Set(collections.filter((c) => c.hidden).map((c) => c.id))
  const listed = projects
    .filter(
      (p) =>
        !(p.collectionId && hidden.has(p.collectionId)) &&
        hasItems(p, show, hideDone),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const groups =
    by === 'status'
      ? STATUSES.map((s) => ({
          key: s,
          label: STATUS_LABELS[s],
          projects: listed.filter((p) => p.status === s),
        }))
      : [
          ...collections
            .filter((c) => !c.hidden)
            .map((c) => ({
              key: c.id,
              label: c.name,
              projects: listed.filter((p) => p.collectionId === c.id),
            })),
          {
            key: 'none',
            label: 'Sin colección',
            projects: listed.filter(
              (p) =>
                !p.collectionId ||
                !collections.some((c) => c.id === p.collectionId),
            ),
          },
        ]
  return groups.filter((g) => g.projects.length > 0)
}
