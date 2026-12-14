import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildTake, draftFrom, emptyDraft, saveTake } from './takeDraft.ts'

test('an empty draft builds no take', () => {
  assert.deepEqual(buildTake({ ...emptyDraft(), date: '2026-12-13' }), {
    take: null,
  })
})

test('a draft with measures builds the take with its date', () => {
  const r = buildTake({
    date: '2026-12-13',
    values: { bust: '92', waist: '72,5', hip: '' },
    custom: [
      { name: 'Largo de falda', value: '60' },
      { name: '', value: '' },
    ],
  })
  assert.ok('take' in r && r.take)
  assert.equal(r.take.date, '2026-12-13')
  assert.deepEqual(r.take.values, { bust: 92, waist: 72.5 })
  assert.deepEqual(r.take.custom, [{ name: 'Largo de falda', value: 60 }])
})

test('wrong numbers, nameless own measures and a missing date are errors', () => {
  assert.deepEqual(
    buildTake({ date: '2026-12-13', values: { hip: 'mucho' }, custom: [] }),
    { error: 'Cadera: escribe los centímetros, por ejemplo 72,5.' },
  )
  assert.deepEqual(
    buildTake({
      date: '2026-12-13',
      values: {},
      custom: [{ name: '', value: '3' }],
    }),
    { error: 'Ponle nombre a cada medida propia.' },
  )
  assert.deepEqual(buildTake({ date: '', values: {}, custom: [] }), {
    error: 'Elige la fecha.',
  })
})

test('a draft starts from the last take, written with a comma', () => {
  const d = draftFrom({
    id: 'a',
    date: '2026-01-10',
    values: { waist: 72.5 },
    custom: [{ name: 'Falda', value: 60 }],
  })
  assert.deepEqual(d.values, { waist: '72,5' })
  assert.deepEqual(d.custom, [{ name: 'Falda', value: '60' }])
})

test('saving: untouched, corrected, measured again, emptied', () => {
  const old = { id: 'a', date: '2026-01-10', values: { waist: 70 }, custom: [] }
  const last = {
    id: 'b',
    date: '2026-06-10',
    values: { waist: 72 },
    custom: [],
  }
  const takes = [old, last]
  const initial = draftFrom(last)
  const save = (change: Partial<typeof initial>) => {
    const r = saveTake(takes, initial, { ...initial, ...change })
    assert.ok('takes' in r)
    return r.takes
  }
  assert.equal(save({}), takes)
  assert.deepEqual(save({ date: '2026-06-10', values: { waist: '73' } }), [
    old,
    { ...last, values: { waist: 73 } },
  ])
  const again = save({ date: '2026-09-01', values: { waist: '74' } })
  assert.deepEqual(again.slice(0, 2), takes)
  assert.deepEqual(again[2].values, { waist: 74 })
  // Emptied on another day, the history stays; on its own day, it goes.
  assert.deepEqual(save({ date: '2026-09-01', values: {} }), takes)
  assert.deepEqual(save({ date: '2026-06-10', values: {} }), [old])
  assert.ok('error' in saveTake(takes, initial, { ...initial, date: '' }))
})
