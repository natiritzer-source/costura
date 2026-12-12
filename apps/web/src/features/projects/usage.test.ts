import { test } from 'node:test'
import assert from 'node:assert/strict'
import { projectsUsing, remaining, usedAmount, usedMeters } from './usage.ts'

type P = Parameters<typeof usedMeters>[1][number]
const project = (
  id: string,
  fabrics: P['fabrics'],
  notions: P['notions'] = [],
): P => ({ id, title: id, fabrics, notions })

const projects = [
  project(
    'a',
    [{ fabricId: 'lino', use: 'delantero', usedMeters: 1.2 }],
    [{ notionId: 'btn', usedAmount: 4 }],
  ),
  project('b', [
    { fabricId: 'lino', use: '', usedMeters: 1 },
    { fabricId: 'denim', use: '', usedMeters: null },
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
