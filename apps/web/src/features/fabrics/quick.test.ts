import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quickFabric } from './quick.ts'
import { filterFabrics, NO_FILTERS } from './filter.ts'
import type { Fabric } from './types.ts'

test('a quick fabric keeps name, type and size, with the ease suggested', () => {
  const f = quickFabric({
    name: ' Lino crudo ',
    type: 'lino',
    meters: 2,
    widthCm: 150,
    wish: false,
  })
  assert.equal(f.name, 'Lino crudo')
  assert.equal(f.type, 'lino')
  assert.equal(f.meters, 2)
  assert.equal(f.widthCm, 150)
  assert.equal(f.ease?.source, 'suggested')
  assert.deepEqual(f.log, [])
  assert.equal(f.wish, false)
})

test('a wish has no meters and only shows in the wish list', () => {
  const input = quickFabric({
    name: 'Seda verde',
    type: '',
    meters: 3,
    widthCm: null,
    wish: true,
  })
  assert.equal(input.meters, null)
  assert.equal(input.ease, null)
  const wish: Fabric = {
    ...input,
    id: 'w',
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z',
  }
  const owned: Fabric = { ...wish, id: 'o', wish: false }
  assert.deepEqual(
    filterFabrics([wish, owned], NO_FILTERS).map((f) => f.id),
    ['o'],
  )
  assert.deepEqual(
    filterFabrics([wish, owned], { ...NO_FILTERS, wish: true }).map(
      (f) => f.id,
    ),
    ['w'],
  )
})
