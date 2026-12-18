import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MEASURE_GROUPS, PET_GROUPS } from './measures.ts'
import {
  changes,
  currentTake,
  deltaText,
  parseCm,
  sortedTakes,
} from './takes.ts'
import { MEASURE_KEYS, type Take } from './types.ts'

const take = (
  id: string,
  date: string,
  values: Take['values'],
  custom: Take['custom'] = [],
): Take => ({ id, date, values, custom })

test('the catalog names every measurement the model knows, once', () => {
  const all = [...MEASURE_GROUPS, ...PET_GROUPS].flatMap((g) => g.measures)
  const keys = all.map((m) => m.key)
  assert.deepEqual([...keys].sort(), [...MEASURE_KEYS].sort())
  for (const m of all) assert.ok(m.label && m.guide, m.key)
})

test('current take is the latest date; same date, the one added last', () => {
  const takes = [
    take('b', '2026-06-01', {}),
    take('a', '2025-01-01', {}),
    take('c', '2026-06-01', {}),
  ]
  assert.deepEqual(
    sortedTakes(takes).map((t) => t.id),
    ['a', 'b', 'c'],
  )
  assert.equal(currentTake(takes)?.id, 'c')
  assert.equal(currentTake([]), undefined)
})

test('changes compare each measurement with the take before', () => {
  const takes = [
    take('old', '2026-01-01', { waist: 70, bust: 90 }, [
      { name: 'Largo de falda', value: 60 },
    ]),
    take('new', '2026-06-01', { waist: 72, hip: 98 }, [
      { name: 'Largo de falda', value: 58.5 },
    ]),
  ]
  const c = changes(takes)
  assert.deepEqual(c.values, {
    waist: { value: 72, delta: 2 },
    hip: { value: 98, delta: null },
  })
  assert.deepEqual(c.custom, [
    { name: 'Largo de falda', value: 58.5, delta: -1.5 },
  ])
  assert.deepEqual(changes([takes[0]]).values.waist, { value: 70, delta: null })
})

test('parse and show cm', () => {
  assert.equal(parseCm('72,5'), 72.5)
  assert.equal(parseCm(' 90 '), 90)
  assert.equal(parseCm(''), null)
  assert.ok(Number.isNaN(parseCm('mucho')))
  assert.ok(Number.isNaN(parseCm('0')))
  assert.equal(deltaText(2), '+2')
  assert.equal(deltaText(-1.5), '−1,5')
  assert.equal(deltaText(0), '=')
})
