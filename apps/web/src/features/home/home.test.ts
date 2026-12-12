import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fabricRow } from '../projects/rows.ts'
import { pick, recent, summary } from './home.ts'

const fabric = (
  id: string,
  updatedAt: string,
  meters: number | null,
  archived = false,
) => ({ id, updatedAt, meters, archived })
const notion = (id: string, updatedAt: string, archived = false) => ({
  id,
  updatedAt,
  archived,
})

test('summary counts what is not archived, meters left and projects in progress', () => {
  const s = summary(
    [fabric('a', '1', 2.5), fabric('b', '2', null), fabric('c', '3', 10, true)],
    [notion('x', '1'), notion('y', '2', true)],
    [
      {
        id: 'p',
        title: 'p',
        status: 'inProgress',
        fabrics: [fabricRow({ fabricId: 'a', usedMeters: 1 })],
        notions: [],
      },
      { id: 'q', title: 'q', status: 'idea', fabrics: [], notions: [] },
    ],
  )
  assert.deepEqual(s, { fabrics: 2, meters: 1.5, notions: 1, inProgress: 1 })
  assert.deepEqual(summary([], [], []), {
    fabrics: 0,
    meters: 0,
    notions: 0,
    inProgress: 0,
  })
})

test('recent mixes both, newest first, without archived', () => {
  const r = recent(
    [fabric('a', '2026-12-01', 1), fabric('c', '2026-12-05', 1, true)],
    [notion('x', '2026-12-03'), notion('y', '2026-12-02')],
    2,
  )
  assert.deepEqual(
    r.map((i) => [i.kind, i.item.id]),
    [
      ['notion', 'x'],
      ['notion', 'y'],
    ],
  )
})

test('pick chooses with the given random and never an archived one', () => {
  const items = [
    fabric('a', '1', 1),
    fabric('b', '2', 1, true),
    fabric('c', '3', 1),
  ]
  assert.equal(pick(items, () => 0)?.id, 'a')
  assert.equal(pick(items, () => 0.99)?.id, 'c')
  assert.equal(
    pick([fabric('b', '2', 1, true)], () => 0),
    null,
  )
  assert.equal(
    pick([], () => 0),
    null,
  )
})
