import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  filterFabrics,
  isFiltered,
  mainFiber,
  sortFabrics,
  NO_FILTERS,
} from './filter.ts'
import { FABRIC_DEFAULTS, type Fabric } from './types.ts'

let n = 0
const fabric = (over: Partial<Fabric>): Fabric => ({
  ...FABRIC_DEFAULTS,
  id: String(++n),
  type: 'popelina',
  composition: [{ fiber: 'algodón', percent: 100 }],
  color: '',
  store: '',
  storeUrl: '',
  meters: null,
  widthCm: null,
  notes: '',
  ease: { value: 'easy', source: 'suggested' },
  care: null,
  shrinkage: null,
  measuredShrinkage: null,
  createdAt: `2026-12-0${n}T00:00:00.000Z`,
  updatedAt: `2026-12-0${n}T00:00:00.000Z`,
  ...over,
})

const lino = fabric({
  type: 'lino',
  color: 'Azul',
  composition: [{ fiber: 'lino', percent: 100 }],
  meters: 2,
  ease: { value: 'medium', source: 'mine' },
})
const viscosa = fabric({
  type: 'viscosa',
  name: 'Lunares',
  composition: [{ fiber: 'viscosa', percent: 100 }],
  meters: 4,
  store: 'Tienda Ñandú',
  location: 'Caja azul',
  tags: ['verano'],
})
const popelina = fabric({ type: 'popelina', color: 'blanca' })
const archived = fabric({ type: 'lino', name: 'Vieja', archived: true })
const all = [lino, viscosa, popelina, archived]
const ids = (fs: Fabric[]) => fs.map((f) => f.id)

test('search ignores accents and case, across name, color and store', () => {
  assert.deepEqual(ids(filterFabrics(all, { ...NO_FILTERS, query: 'nandu' })), [
    viscosa.id,
  ])
  assert.deepEqual(
    ids(filterFabrics(all, { ...NO_FILTERS, query: 'AZUL lino' })),
    [lino.id],
  )
})

test('each filter narrows the list', () => {
  assert.deepEqual(ids(filterFabrics(all, { ...NO_FILTERS, type: 'lino' })), [
    lino.id,
  ])
  assert.deepEqual(
    ids(filterFabrics(all, { ...NO_FILTERS, fiber: 'viscosa' })),
    [viscosa.id],
  )
  assert.deepEqual(ids(filterFabrics(all, { ...NO_FILTERS, ease: 'medium' })), [
    lino.id,
  ])
})

test('archived fabrics are hidden unless asked for, and then only they show', () => {
  assert.ok(!ids(filterFabrics(all, NO_FILTERS)).includes(archived.id))
  assert.deepEqual(ids(filterFabrics(all, { ...NO_FILTERS, archived: true })), [
    archived.id,
  ])
})

test('sort by name uses the shown title; by meters puts unknown last', () => {
  assert.deepEqual(ids(sortFabrics([popelina, viscosa, lino], 'name')), [
    lino.id,
    viscosa.id,
    popelina.id,
  ])
  assert.deepEqual(ids(sortFabrics([popelina, lino, viscosa], 'meters')), [
    viscosa.id,
    lino.id,
    popelina.id,
  ])
  assert.deepEqual(ids(sortFabrics([lino, popelina, viscosa], 'recent')), [
    popelina.id,
    viscosa.id,
    lino.id,
  ])
})

test('main fiber is the one with the highest percentage', () => {
  assert.equal(
    mainFiber(
      fabric({
        composition: [
          { fiber: 'elastano', percent: 5 },
          { fiber: 'algodón', percent: 95 },
        ],
      }),
    ),
    'algodón',
  )
  assert.equal(mainFiber(fabric({ composition: [] })), null)
})

test('location and tag filters, and tags are searchable', () => {
  assert.deepEqual(
    ids(filterFabrics(all, { ...NO_FILTERS, location: 'Caja azul' })),
    [viscosa.id],
  )
  assert.deepEqual(ids(filterFabrics(all, { ...NO_FILTERS, tag: 'verano' })), [
    viscosa.id,
  ])
  assert.deepEqual(
    ids(filterFabrics(all, { ...NO_FILTERS, query: 'verano' })),
    [viscosa.id],
  )
})

test('weave, print, stretch, drape and sheerness filters', () => {
  const knit = fabric({
    structure: 'punto',
    print: 'rayas',
    stretchPercent: 30,
    drape: 'fluid',
    sheerness: 'opaque',
  })
  const twill = fabric({ structure: 'sarga', stretchPercent: 0 })
  const list = [knit, twill, popelina]
  const only = (over: Partial<typeof NO_FILTERS>) =>
    ids(filterFabrics(list, { ...NO_FILTERS, ...over }))
  assert.deepEqual(only({ structure: 'punto' }), [knit.id])
  assert.deepEqual(only({ print: 'rayas' }), [knit.id])
  assert.deepEqual(only({ stretch: 'yes' }), [knit.id])
  // Unknown stretch is neither «estira» nor «no estira».
  assert.deepEqual(only({ stretch: 'no' }), [twill.id])
  assert.deepEqual(only({ drape: 'fluid' }), [knit.id])
  assert.deepEqual(only({ sheerness: 'opaque' }), [knit.id])
  assert.ok(isFiltered({ ...NO_FILTERS, drape: 'fluid' }))
})
