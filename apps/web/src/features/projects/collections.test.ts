import { test } from 'node:test'
import assert from 'node:assert/strict'
import { moved, sortCollections, type Collection } from './collections.ts'
import { filterProjects, NO_FILTERS } from './filter.ts'
import type { Project } from './types.ts'

const c = (id: string, order: number, hidden = false): Collection => ({
  id,
  name: id,
  order,
  hidden,
  createdAt: '',
  updatedAt: '',
})

test('collections go by order, and moving one numbers them again', () => {
  const list = [c('b', 5), c('a', 1), c('c', 9)]
  assert.deepEqual(
    sortCollections(list).map((x) => x.id),
    ['a', 'b', 'c'],
  )
  assert.deepEqual(moved(list, 'c', -1), [
    { id: 'a', order: 0 },
    { id: 'c', order: 1 },
    { id: 'b', order: 2 },
  ])
  // The first cannot go up.
  assert.deepEqual(moved(list, 'a', -1), [])
})

test('projects of hidden collections only show when that collection is chosen', () => {
  const p = (id: string, collectionId: string | null) =>
    ({
      id,
      title: id,
      description: '',
      tags: [],
      madeFor: [],
      patterns: [],
      status: 'idea',
      collectionId,
    }) as unknown as Project
  const all = [p('free', null), p('summer', 's'), p('secret', 'h')]
  const ids = (f: Partial<typeof NO_FILTERS>) =>
    filterProjects(all, { ...NO_FILTERS, ...f }, new Set(['h'])).map(
      (x) => x.id,
    )
  assert.deepEqual(ids({}), ['free', 'summer'])
  assert.deepEqual(ids({ collection: 'none' }), ['free'])
  assert.deepEqual(ids({ collection: 's' }), ['summer'])
  assert.deepEqual(ids({ collection: 'h' }), ['secret'])
})
