// What the home screen shows: totals, the latest items and the roulette.
import { stockMeters } from '../fabrics/stock.ts'
import type { Fabric } from '../fabrics/types.ts'
import type { Project } from '../projects/types.ts'
import { remaining, usedMeters } from '../projects/usage.ts'
import { metersLeft } from '../yarns/format.ts'
import type { Yarn } from '../yarns/types.ts'

type Item = { id: string; updatedAt: string; archived: boolean }

export function summary(
  fabrics: (Item &
    Pick<Fabric, 'meters'> &
    Partial<Pick<Fabric, 'log' | 'scrap'>>)[],
  notions: Item[],
  yarns: (Item &
    Pick<Yarn, 'balls' | 'looseGrams' | 'ballGrams' | 'ballMeters'>)[],
  projects: Pick<Project, 'id' | 'title' | 'status' | 'fabrics' | 'notions'>[],
) {
  const active = fabrics.filter((f) => !f.archived)
  const activeYarns = yarns.filter((y) => !y.archived)
  return {
    fabrics: active.length,
    meters:
      Math.round(
        active.reduce(
          (sum, f) =>
            sum +
            // Scraps are not counted in meters.
            (f.scrap
              ? 0
              : (remaining(
                  stockMeters({ meters: f.meters, log: f.log ?? [] }),
                  usedMeters(f.id, projects),
                )?.left ?? 0)),
          0,
        ) * 100,
      ) / 100,
    notions: notions.filter((n) => !n.archived).length,
    yarns: activeYarns.length,
    yarnMeters: activeYarns.reduce((sum, y) => sum + (metersLeft(y) ?? 0), 0),
    inProgress: projects.filter((p) => p.status === 'inProgress').length,
  }
}

export type Recent<F, N, Y> =
  | { kind: 'fabric'; item: F }
  | { kind: 'notion'; item: N }
  | { kind: 'yarn'; item: Y }

// The `n` latest changes across fabrics, notions and yarns, archived left out.
export function recent<F extends Item, N extends Item, Y extends Item>(
  fabrics: F[],
  notions: N[],
  yarns: Y[],
  n: number,
): Recent<F, N, Y>[] {
  const all: Recent<F, N, Y>[] = [
    ...fabrics
      .filter((f) => !f.archived)
      .map((item) => ({ kind: 'fabric' as const, item })),
    ...notions
      .filter((x) => !x.archived)
      .map((item) => ({ kind: 'notion' as const, item })),
    ...yarns
      .filter((y) => !y.archived)
      .map((item) => ({ kind: 'yarn' as const, item })),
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
