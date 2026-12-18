import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FABRIC_DEFAULTS, type Fabric } from '../fabrics/types.ts'
import {
  missingPurchases,
  newPurchase,
  newTask,
  pendingTotal,
  toBuyMeters,
  withTemplate,
} from './lists.ts'
import type { Wish } from '../wishes/types.ts'
import { fabricRow, notionRow } from './rows.ts'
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

// CO-93: what is to buy lives in the wishlist.
const wish = (over: Partial<Wish>): Wish => ({
  id: 'w1',
  kind: 'fabric',
  name: 'Gabardina azul',
  url: 'https://www.telas.com/gabardina-azul',
  cover: null,
  bought: false,
  quantity: null,
  createdAt: '',
  updatedAt: '',
  ...over,
})

test('a wish not bought becomes a purchase with its link, once', () => {
  const p = project({
    fabrics: [fabricRow({ wishId: 'w1', neededMeters: 2.5, usedMeters: 0.5 })],
    notions: [notionRow({ wishId: 'w2' })],
  })
  const wishes = [
    wish({}),
    wish({ id: 'w2', kind: 'notion', name: 'Cierre', url: '' }),
  ]
  const found = missingPurchases(p, [], [], [], wishes)
  assert.deepEqual(
    found.map((x) => [x.text, x.kind, x.itemId, x.meters, x.url]),
    [
      [
        'Gabardina azul',
        'fabric',
        null,
        2,
        'https://www.telas.com/gabardina-azul',
      ],
      ['Cierre', 'notion', null, null, ''],
    ],
  )
  assert.deepEqual(
    missingPurchases({ ...p, purchases: found }, [], [], [], wishes),
    [],
  )
})

test('a wish bought or deleted is not to buy', () => {
  const p = project({ fabrics: [fabricRow({ wishId: 'w1', neededMeters: 1 })] })
  assert.deepEqual(
    missingPurchases(p, [], [], [], [wish({ bought: true })]),
    [],
  )
  assert.deepEqual(missingPurchases(p, [], [], [], []), [])
})

test('toBuyMeters is what is needed and not used yet', () => {
  assert.equal(toBuyMeters({ neededMeters: null, usedMeters: 1 }), null)
  assert.equal(toBuyMeters({ neededMeters: 2.5, usedMeters: null }), 2.5)
  assert.equal(toBuyMeters({ neededMeters: 1, usedMeters: 3 }), 0)
})
