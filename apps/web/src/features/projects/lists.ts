// Tasks and purchases of a project (CO-33). Pure functions, tested.
import { stockMeters } from '../fabrics/stock.ts'
import type { Fabric } from '../fabrics/types.ts'
import { mainUnit } from '../notions/format.ts'
import type { Notion } from '../notions/types.ts'
import type { Project, ProjectFabric, Purchase, Task } from './types.ts'
import { remaining, usedAmount, usedMeters } from './usage.ts'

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
