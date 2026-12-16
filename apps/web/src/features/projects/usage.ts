// What projects used from the stash, and what is left. Nothing is subtracted
// from the fabric itself: what is left is always «bought minus used», so fixing
// or deleting a project fixes it too.
import type { Fabric } from '../fabrics/types.ts'
import { fieldsFor } from '../notions/catalog.ts'
import type { Notion } from '../notions/types.ts'
import type { Project } from './types.ts'

type Using = Pick<Project, 'id' | 'title' | 'fabrics' | 'notions'> &
  Partial<Pick<Project, 'filaments'>>

const round = (n: number) => Math.round(n * 100) / 100

export const usedMeters = (fabricId: string, projects: Using[]) =>
  round(
    projects
      .flatMap((p) => p.fabrics)
      .filter((f) => f.fabricId === fabricId)
      .reduce((sum, f) => sum + (f.usedMeters ?? 0), 0),
  )

export const usedAmount = (notionId: string, projects: Using[]) =>
  round(
    projects
      .flatMap((p) => p.notions)
      .filter((n) => n.notionId === notionId)
      .reduce((sum, n) => sum + (n.usedAmount ?? 0), 0),
  )

export const usedGrams = (filamentId: string, projects: Using[]) =>
  round(
    projects
      .flatMap((p) => p.filaments ?? [])
      .filter((f) => f.filamentId === filamentId)
      .reduce((sum, f) => sum + (f.usedGrams ?? 0), 0),
  )

// What is left of `total` after `used`; `over` is how much more than bought was used.
export function remaining(total: number | null, used: number) {
  if (total === null) return null
  return {
    left: round(Math.max(0, total - used)),
    over: round(Math.max(0, used - total)),
  }
}

export function projectsUsing<P extends Using>(
  id: string,
  kind: 'fabric' | 'notion' | 'filament',
  projects: P[],
): P[] {
  return projects.filter((p) =>
    kind === 'fabric'
      ? p.fabrics.some((f) => f.fabricId === id)
      : kind === 'notion'
        ? p.notions.some((n) => n.notionId === id)
        : (p.filaments ?? []).some((f) => f.filamentId === id),
  )
}

// How much more is needed beyond what is left. `usedHere` was already taken
// from the stash by this project, so it no longer counts as needed. Null when
// the needed or the left amount is not known.
export function shortage(
  needed: number | null,
  usedHere: number,
  left: number | null,
) {
  if (needed === null || left === null) return null
  return round(Math.max(0, Math.max(0, needed - usedHere) - left))
}

type PricedFabric = Pick<Fabric, 'id' | 'meters' | 'price'>
type PricedNotion = Pick<
  Notion,
  | 'id'
  | 'category'
  | 'format'
  | 'quantity'
  | 'length'
  | 'meters'
  | 'width'
  | 'fullness'
  | 'price'
>

// What the materials cost: for each fabric and notion, what was used ×
// its price per meter (fabrics) or per unit bought (notions); plus other materials. `missing` counts what was
// used but has no price or amount to divide by, and other materials without a price.
export function materialsCost(
  project: Pick<Project, 'fabrics' | 'notions' | 'others'>,
  fabrics: PricedFabric[],
  notions: PricedNotion[],
) {
  let total = 0
  let missing = 0
  const add = (
    used: number | null,
    price: number | null | undefined,
    bought: number | null | undefined,
  ) => {
    if (!used) return
    if (price == null || !bought) missing++
    else total += (used * price) / bought
  }
  for (const row of project.fabrics) {
    if (!row.fabricId) continue
    const f = fabrics.find((x) => x.id === row.fabricId)
    // A fabric's price is per meter (CO-76).
    add(row.usedMeters, f?.price, f ? 1 : null)
  }
  for (const row of project.notions) {
    if (!row.notionId) continue
    const n = notions.find((x) => x.id === row.notionId)
    const main = n ? fieldsFor(n.category, n.format).measures[0].key : null
    add(
      row.usedAmount,
      n?.price,
      n && main && main !== 'fullness' ? n[main] : null,
    )
  }
  for (const o of project.others) {
    if (o.price === null) missing++
    else total += o.price
  }
  return { total: Math.round(total), missing }
}
