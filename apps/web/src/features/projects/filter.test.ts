import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterProjects, NO_FILTERS, sortProjects } from './filter.ts'
import type { Project } from './types.ts'

const project = (id: string, extra: Partial<Project> = {}): Project => ({
  id,
  title: id,
  status: 'idea',
  url: '',
  description: '',
  photos: [],
  startedAt: '',
  deadline: '',
  finishedAt: '',
  tags: [],
  madeFor: [],
  patterns: [],
  fabrics: [],
  notions: [],
  others: [],
  craft: 'sewing',
  models: [],
  pieces: [],
  filaments: [],
  printer: '',
  printSettings: '',
  printHours: null,
  tasks: [],
  purchases: [],
  journal: [],
  collectionId: null,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
  ...extra,
})

const list = [
  project('Camisa de lino', {
    status: 'inProgress',
    tags: ['verano'],
    madeFor: ['ana'],
    deadline: '2026-12-24',
    createdAt: '2026-03',
    updatedAt: '2026-05',
  }),
  project('Vestido', {
    status: 'done',
    patterns: [
      {
        name: 'Wiksten Shift',
        url: '',
        cover: null,
        size: 'M',
        notes: '',
        files: [],
      },
    ],
    createdAt: '2026-01',
    updatedAt: '2026-09',
  }),
  project('Saco', {
    status: 'idea',
    madeFor: ['mama'],
    deadline: '2026-06-01',
    description: 'De lana',
    createdAt: '2026-07',
    updatedAt: '2026-02',
  }),
]
const ids = (ps: Project[]) => ps.map((p) => p.id)

test('filters by status, tag, person and words in title, description or pattern', () => {
  assert.deepEqual(
    ids(filterProjects(list, { ...NO_FILTERS, status: 'done' })),
    ['Vestido'],
  )
  assert.deepEqual(
    ids(filterProjects(list, { ...NO_FILTERS, tag: 'verano' })),
    ['Camisa de lino'],
  )
  assert.deepEqual(
    ids(filterProjects(list, { ...NO_FILTERS, person: 'mama' })),
    ['Saco'],
  )
  assert.deepEqual(
    ids(filterProjects(list, { ...NO_FILTERS, query: 'wiksten' })),
    ['Vestido'],
  )
  assert.deepEqual(
    ids(filterProjects(list, { ...NO_FILTERS, query: 'lana' })),
    ['Saco'],
  )
  assert.equal(filterProjects(list, NO_FILTERS).length, 3)
})

test('sorts by updated, created, deadline (empty last) and status', () => {
  assert.deepEqual(ids(sortProjects(list, 'updated')), [
    'Vestido',
    'Camisa de lino',
    'Saco',
  ])
  assert.deepEqual(ids(sortProjects(list, 'created')), [
    'Saco',
    'Camisa de lino',
    'Vestido',
  ])
  assert.deepEqual(ids(sortProjects(list, 'deadline')), [
    'Saco',
    'Camisa de lino',
    'Vestido',
  ])
  assert.deepEqual(ids(sortProjects(list, 'status')), [
    'Saco',
    'Camisa de lino',
    'Vestido',
  ])
})
