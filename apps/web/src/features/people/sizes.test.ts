import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adviceFor, adviceText, sizeOf, usualMeasures } from './sizes.ts'
import type { Person } from './types.ts'

const text = (...args: Parameters<typeof adviceFor>) =>
  adviceText(adviceFor(...args))

test('a size from the measurements', () => {
  assert.equal(text({ bust: 92, waist: 76, hip: 100 }, 'women'), 'M')
  assert.equal(text({ bust: 96, waist: 84 }, 'men'), 'M')
  // The same body is another size in the other table.
  assert.equal(text({ bust: 92, waist: 76 }, 'men'), 'S')
  // Between two sizes, the bigger one.
  assert.equal(text({ bust: 90 }, 'women'), 'M arriba')
  assert.equal(text({ bust: 89.5 }, 'women'), 'S arriba')
})

test('top and bottom can be different; the bottom fits waist and hip', () => {
  const advice = adviceFor({ bust: 92, waist: 76, hip: 110 }, 'women')
  assert.equal(adviceText(advice), 'M arriba, L abajo')
  assert.deepEqual(
    advice.parts.map((p) => p.size),
    ['M', 'M', 'L'],
  )
})

test('nothing to say without measurements or out of the table', () => {
  assert.equal(text({ height: 165 }, 'women'), '')
  assert.equal(text({ bust: 55 }, 'women'), '')
  assert.equal(text({ bust: 167 }, 'women'), '5XL arriba')
  assert.equal(text({ bust: 170 }, 'women'), '')
  // Men's hips are not in the standard.
  assert.equal(text({ hip: 100 }, 'men'), '')
})

test('measured wins over the size by eye', () => {
  const person: Person = {
    id: 'p',
    name: 'Eden',
    kind: 'person',
    isMe: false,
    notes: '',
    size: 'L',
    sizeTable: 'women',
    takes: [],
    createdAt: '',
    updatedAt: '',
  }
  assert.deepEqual(sizeOf(person), { text: 'L', byEye: true })
  const takes = [
    { id: 't', date: '2026-01-01', values: { bust: 92 }, custom: [] },
  ]
  assert.deepEqual(sizeOf({ ...person, takes }), {
    text: 'M arriba',
    byEye: false,
  })
  assert.deepEqual(sizeOf({ ...person, takes, sizeTable: null }), {
    text: 'L',
    byEye: true,
  })
  assert.equal(sizeOf({ ...person, size: '' }), null)
})

test('what a size by eye usually measures', () => {
  assert.deepEqual(usualMeasures(' m ', 'women'), [
    { key: 'bust', from: 90, to: 98 },
    { key: 'waist', from: 74, to: 82 },
    { key: 'hip', from: 98, to: 106 },
  ])
  assert.deepEqual(usualMeasures('2xl', 'men')[0], {
    key: 'bust',
    from: 118,
    to: 129,
  })
  assert.deepEqual(usualMeasures('8 años', 'women'), [])
})
