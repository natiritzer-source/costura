import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fabricRow, notionRow } from './rows.ts'
import {
  materialsCost,
  projectsUsing,
  remaining,
  shortage,
  usedAmount,
  usedMeters,
} from './usage.ts'

type P = Parameters<typeof usedMeters>[1][number]
const project = (
  id: string,
  fabrics: P['fabrics'],
  notions: P['notions'] = [],
): P => ({ id, title: id, fabrics, notions })

const projects = [
  project(
    'a',
    [fabricRow({ fabricId: 'lino', use: 'delantero', usedMeters: 1.2 })],
    [notionRow({ notionId: 'btn', usedAmount: 4 })],
  ),
  project('b', [
    fabricRow({ fabricId: 'lino', use: '', usedMeters: 1 }),
    fabricRow({ fabricId: 'denim', use: '', usedMeters: null }),
  ]),
]

test('used adds every project and counts empty as zero', () => {
  assert.equal(usedMeters('lino', projects), 2.2)
  assert.equal(usedMeters('denim', projects), 0)
  assert.equal(usedMeters('nope', projects), 0)
  assert.equal(usedAmount('btn', projects), 4)
})

test('remaining never goes below zero', () => {
  assert.deepEqual(remaining(3, 2.2), { left: 0.8, over: 0 })
  assert.deepEqual(remaining(3, 3.5), { left: 0, over: 0.5 })
  assert.equal(remaining(null, 1), null)
})

test('projects using an item, once each', () => {
  assert.deepEqual(
    projectsUsing('lino', 'fabric', projects).map((p) => p.id),
    ['a', 'b'],
  )
  assert.deepEqual(
    projectsUsing('btn', 'notion', projects).map((p) => p.id),
    ['a'],
  )
})

test('what is missing: needed minus used here, against what is left', () => {
  assert.equal(shortage(2.5, 0, 1.8), 0.7)
  assert.equal(shortage(2.5, 1, 1.8), 0)
  assert.equal(shortage(2.5, 1, 1), 0.5)
  assert.equal(shortage(null, 0, 1), null)
  assert.equal(shortage(2, 0, null), null)
})

test('materials cost: used × price per unit bought, plus other materials; options do not count', () => {
  const fabrics = [
    { id: 'lino', meters: 3, price: 30000 },
    { id: 'sinprecio', meters: 2, price: null },
  ]
  const notions = [
    {
      id: 'btn',
      category: 'button' as const,
      format: null,
      quantity: 10,
      length: null,
      meters: null,
      width: null,
      fullness: null,
      price: 5000,
    },
  ]
  const project = {
    fabrics: [
      fabricRow({ fabricId: 'lino', usedMeters: 1.5 }),
      fabricRow({ fabricId: 'lino', usedMeters: 1, option: true }),
      fabricRow({ fabricId: 'sinprecio', usedMeters: 1 }),
      fabricRow({ fabricId: null, wanted: 'Forro', neededMeters: 2 }),
    ],
    notions: [notionRow({ notionId: 'btn', usedAmount: 4 })],
    others: [
      { name: 'Guata', amount: '1 m', price: 3500 },
      { name: 'Relleno', amount: '', price: null },
    ],
  }
  assert.deepEqual(materialsCost(project, fabrics, notions), {
    total: 15000 + 2000 + 3500,
    missing: 2,
  })
})
