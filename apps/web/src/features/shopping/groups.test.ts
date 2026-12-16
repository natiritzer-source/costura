import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Collection } from '../projects/collections.ts'
import { newPurchase, newTask } from '../projects/lists.ts'
import type { Project } from '../projects/types.ts'
import { groupProjects } from './groups.ts'

let n = 0
const p = (over: Partial<Project>) =>
  ({
    id: `p${++n}`,
    status: 'idea',
    collectionId: null,
    tasks: [],
    purchases: [],
    updatedAt: `2026-12-0${n}`,
    ...over,
  }) as Project
const col = (id: string, hidden = false): Collection => ({
  id,
  name: id,
  order: 0,
  hidden,
  createdAt: '',
  updatedAt: '',
})

const buying = p({
  status: 'inProgress',
  collectionId: 'verano',
  purchases: [newPurchase({ text: 'Cierre' })],
})
const doing = p({ status: 'idea', tasks: [newTask('Cortar')] })
const done = p({ status: 'idea', tasks: [{ ...newTask('Coser'), done: true }] })
const secret = p({ collectionId: 'oculta', tasks: [newTask('Regalo')] })
const empty = p({})
const all = [buying, doing, done, secret, empty]
const collections = [col('verano'), col('oculta', true)]
const shape = (g: ReturnType<typeof groupProjects>) =>
  g.map((x) => [x.label, x.projects.map((y) => y.id)])

test('by status: in the order of statuses, without empty or hidden ones', () => {
  assert.deepEqual(
    shape(groupProjects(all, collections, 'status', 'all', false)),
    [
      ['Idea', [done.id, doing.id]],
      ['En curso', [buying.id]],
    ],
  )
})

test('by collection, with «Sin colección» last', () => {
  assert.deepEqual(
    shape(groupProjects(all, collections, 'collection', 'all', true)),
    [
      ['verano', [buying.id]],
      ['Sin colección', [doing.id]],
    ],
  )
})

test('only purchases or only tasks', () => {
  assert.deepEqual(
    shape(groupProjects(all, collections, 'status', 'purchases', false)),
    [['En curso', [buying.id]]],
  )
  assert.deepEqual(
    shape(groupProjects(all, collections, 'status', 'tasks', true)),
    [['Idea', [doing.id]]],
  )
})
