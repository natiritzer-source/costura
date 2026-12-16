import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FABRIC_DEFAULTS, type Fabric } from '../fabrics/types.ts'
import {
  missingPurchases,
  newPurchase,
  newTask,
  pendingTotal,
  withTemplate,
} from './lists.ts'
import { fabricRow } from './rows.ts'
import type { Project } from './types.ts'

const fabric = (over: Partial<Fabric>): Fabric => ({
  ...FABRIC_DEFAULTS,
  id: 'f1',
  type: 'lino',
  composition: [],
  color: 'azul',
  store: '',
  storeUrl: '',
  notes: '',
  meters: 1,
  widthCm: null,
  ease: null,
  care: null,
  shrinkage: null,
  measuredShrinkage: null,
  createdAt: '',
  updatedAt: '',
  ...over,
})

const project = (over: Partial<Project>) =>
  ({
    id: 'p1',
    title: 'Vestido',
    fabrics: [],
    notions: [],
    purchases: [],
    ...over,
  }) as Pick<Project, 'id' | 'title' | 'fabrics' | 'notions' | 'purchases'>

test('what is to buy and what is missing become purchases, once', () => {
  const lino = fabric({ meters: 1, log: [] })
  const p = project({
    fabrics: [
      fabricRow({ fabricId: 'f1', neededMeters: 2.5 }),
      fabricRow({ wanted: 'Forro de seda', neededMeters: 1 }),
    ],
  })
  const found = missingPurchases(p, [lino], [], [])
  assert.deepEqual(
    found.map((x) => [x.text, x.kind, x.itemId, x.meters]),
    [
      ['Lino · azul', 'fabric', 'f1', 1.5],
      ['Forro de seda', 'fabric', null, 1],
    ],
  )
  // Already in the list: not proposed again.
  const again = missingPurchases({ ...p, purchases: found }, [lino], [], [])
  assert.deepEqual(again, [])
})

test('enough fabric means nothing to buy', () => {
  const p = project({
    fabrics: [fabricRow({ fabricId: 'f1', neededMeters: 1 })],
  })
  assert.deepEqual(missingPurchases(p, [fabric({ meters: 3 })], [], []), [])
})

test('pending total counts what is not bought and has a price', () => {
  assert.equal(
    pendingTotal([
      newPurchase({ text: 'a', price: 100 }),
      newPurchase({ text: 'b', price: 50, done: true }),
      newPurchase({ text: 'c' }),
      // A fabric's price is per meter.
      newPurchase({ text: 'd', kind: 'fabric', price: 2000, meters: 1.5 }),
    ]),
    100 + 3000,
  )
})

test('a template adds its tasks without repeating', () => {
  const tasks = [newTask('Prelavar la tela')]
  assert.deepEqual(
    withTemplate(tasks, ['prelavar la tela', 'Cortar', 'Coser']).map(
      (t) => t.text,
    ),
    ['Prelavar la tela', 'Cortar', 'Coser'],
  )
})
