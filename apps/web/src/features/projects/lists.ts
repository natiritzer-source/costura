// Tasks and purchases of a project (CO-33). Pure functions, tested.
import { fabricTitle } from '../fabrics/format.ts'
import { stockMeters } from '../fabrics/stock.ts'
import type { Fabric } from '../fabrics/types.ts'
import { mainUnit, notionTitle } from '../notions/format.ts'
import type { Notion } from '../notions/types.ts'
import type { Wish } from '../wishes/types.ts'
import type { Project, ProjectFabric, Purchase, Task } from './types.ts'
import { remaining, shortage, usedAmount, usedMeters } from './usage.ts'

type Using = Pick<Project, 'id' | 'title' | 'fabrics' | 'notions'>

const round = (n: number) => Math.round(n * 100) / 100

export const newTask = (text: string): Task => ({
  id: crypto.randomUUID(),
  text: text.trim(),
  done: false,
})

export const newPurchase = (change: Partial<Purchase> = {}): Purchase => ({
  id: crypto.randomUUID(),
  text: '',
  done: false,
  price: null,
  kind: 'other',
  itemId: null,
  meters: null,
  url: '',
  ...change,
})

// What is left of a fabric or notion after every project; null when unknown.
export const fabricLeft = (f: Fabric, projects: Using[]) =>
  remaining(stockMeters(f), usedMeters(f.id, projects))?.left ?? null

// What a fabric row still needs to buy: needed minus used; null when unknown.
export const toBuyMeters = (
  row: Pick<ProjectFabric, 'neededMeters' | 'usedMeters'>,
) =>
  row.neededMeters === null
    ? null
    : round(Math.max(0, row.neededMeters - (row.usedMeters ?? 0)))

export function notionLeft(n: Notion, projects: Using[]) {
  const main = mainUnit(n).key
  return main === 'fullness' || n[main] === null
    ? null
    : Math.max(0, n[main] - usedAmount(n.id, projects))
}

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 2 })

// What the materials say is still to buy, as purchases: rows to buy, wishes
// not bought yet (CO-93), and what is missing of a fabric or notion you have.
// Leaves out what the list has.
export function missingPurchases(
  project: Using & Pick<Project, 'purchases'>,
  fabrics: Fabric[],
  notions: Notion[],
  projects: Using[],
  wishes: Wish[] = [],
): Purchase[] {
  const all = [...projects.filter((p) => p.id !== project.id), project as Using]
  const found: Purchase[] = []
  const wished = (id: string | null) =>
    id ? wishes.find((w) => w.id === id && !w.bought) : undefined
  for (const row of project.fabrics) {
    if (!row.fabricId && row.wishId) {
      const w = wished(row.wishId)
      if (w)
        found.push(
          newPurchase({
            text: w.name,
            kind: 'fabric',
            meters: toBuyMeters(row) || null,
            url: w.url,
          }),
        )
      continue
    }
    if (!row.fabricId) {
      if (row.wanted)
        found.push(
          newPurchase({
            text: row.wanted,
            kind: 'fabric',
            meters: toBuyMeters(row) || null,
          }),
        )
      continue
    }
    const f = fabrics.find((x) => x.id === row.fabricId)
    if (!f) continue
    const missing = shortage(
      row.neededMeters,
      row.usedMeters ?? 0,
      fabricLeft(f, all),
    )
    if (missing)
      found.push(
        newPurchase({
          text: fabricTitle(f),
          kind: 'fabric',
          itemId: f.id,
          meters: missing,
        }),
      )
  }
  for (const row of project.notions) {
    if (!row.notionId && row.wishId) {
      const w = wished(row.wishId)
      if (w)
        found.push(newPurchase({ text: w.name, kind: 'notion', url: w.url }))
      continue
    }
    if (!row.notionId) {
      if (row.wanted)
        found.push(newPurchase({ text: row.wanted, kind: 'notion' }))
      continue
    }
    const n = notions.find((x) => x.id === row.notionId)
    if (!n) continue
    const missing = shortage(
      row.neededAmount,
      row.usedAmount ?? 0,
      notionLeft(n, all),
    )
    if (missing)
      found.push(
        newPurchase({
          text: `${notionTitle(n)}: ${num(missing)} ${mainUnit(n).unit}`,
          kind: 'notion',
          itemId: n.id,
        }),
      )
  }
  const has = (p: Purchase) =>
    project.purchases.some((q) =>
      p.itemId
        ? q.itemId === p.itemId && q.kind === p.kind
        : q.text.trim().toLowerCase() === p.text.trim().toLowerCase(),
    )
  return found.filter((p) => !has(p))
}

// What a purchase costs: a fabric's price is per meter (CO-76), so it is
// times the meters; without meters, the price once.
export const purchaseCost = (p: Pick<Purchase, 'kind' | 'price' | 'meters'>) =>
  p.price === null
    ? null
    : Math.round(
        (p.kind === 'fabric' && p.meters !== null
          ? p.price * p.meters
          : p.price) * 100,
      ) / 100

// What is still to buy, in money: the purchases not done that have a price.
export const pendingTotal = (purchases: Purchase[]) =>
  purchases
    .filter((p) => !p.done)
    .reduce((sum, p) => sum + (purchaseCost(p) ?? 0), 0)

// The tasks of a template, after those there are, without repeating any.
export function withTemplate(tasks: Task[], template: string[]): Task[] {
  const has = new Set(tasks.map((t) => t.text.trim().toLowerCase()))
  return [
    ...tasks,
    ...template
      .filter((t) => !has.has(t.trim().toLowerCase()))
      .map((t) => newTask(t)),
  ]
}
