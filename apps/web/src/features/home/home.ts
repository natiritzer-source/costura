// What the home screen shows: totals, the latest items and the roulette.
import type { Project } from '../projects/types.ts'
import { remaining, usedMeters } from '../projects/usage.ts'

type Item = { id: string; updatedAt: string; archived: boolean }

export function summary(
  fabrics: (Item & { meters: number | null })[],
  notions: Item[],
  projects: Pick<Project, 'id' | 'title' | 'status' | 'fabrics' | 'notions'>[],
) {
  const active = fabrics.filter((f) => !f.archived)
  return {
    fabrics: active.length,
    meters:
      Math.round(
        active.reduce(
          (sum, f) =>
            sum + (remaining(f.meters, usedMeters(f.id, projects))?.left ?? 0),
          0,
        ) * 100,
      ) / 100,
    notions: notions.filter((n) => !n.archived).length,
    inProgress: projects.filter((p) => p.status === 'inProgress').length,
  }
}

export type Recent<F, N> =
  { kind: 'fabric'; item: F } | { kind: 'notion'; item: N }

// The `n` latest changes across fabrics and notions, archived left out.
export function recent<F extends Item, N extends Item>(
  fabrics: F[],
  notions: N[],
  n: number,
): Recent<F, N>[] {
  const all: Recent<F, N>[] = [
    ...fabrics
      .filter((f) => !f.archived)
      .map((item) => ({ kind: 'fabric' as const, item })),
    ...notions
      .filter((x) => !x.archived)
      .map((item) => ({ kind: 'notion' as const, item })),
  ]
  return all
    .sort((a, b) => b.item.updatedAt.localeCompare(a.item.updatedAt))
    .slice(0, n)
}

// One item at random among those not archived; null when there is none.
export function pick<T extends Item>(
  items: T[],
  random: () => number = Math.random,
): T | null {
  const pool = items.filter((i) => !i.archived)
  return pool.length
    ? pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]
    : null
}
