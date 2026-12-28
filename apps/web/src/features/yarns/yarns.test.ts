import { test } from 'node:test'
import assert from 'node:assert/strict'
import { suggestedCare, THICKNESSES } from './catalog.ts'
import { filterYarns, NO_FILTERS, sortYarns } from './filter.ts'
import {
  gramsLeft,
  metersLeft,
  stockText,
  stepBalls,
  yarnTitle,
} from './format.ts'
import { YARN_DEFAULTS, type Yarn } from './types.ts'

const yarn = (over: Partial<Yarn> = {}): Yarn => ({
  ...YARN_DEFAULTS,
  id: 'a',
  createdAt: '2026-12-01',
  updatedAt: '2026-12-01',
  ...over,
})

test('meters left: whole balls plus the started one', () => {
  const ball = { ballGrams: 50, ballMeters: 120 }
  assert.equal(metersLeft(yarn({ ...ball, balls: 3, looseGrams: 20 })), 408)
  assert.equal(metersLeft(yarn({ ...ball, balls: 3 })), 360)
  assert.equal(metersLeft(yarn({ ...ball, looseGrams: 25 })), 60)
  assert.equal(metersLeft(yarn({ ...ball, balls: 0 })), 0)
})

test('grams left: balls by their weight, or unknown without it', () => {
  assert.equal(gramsLeft(yarn({ ballGrams: 50, balls: 3 })), 150)
  assert.equal(
    gramsLeft(yarn({ ballGrams: 50, balls: 3, looseGrams: 20 })),
    170,
  )
  assert.equal(gramsLeft(yarn({ looseGrams: 20 })), 20)
  assert.equal(gramsLeft(yarn({ ballGrams: 50, balls: 0 })), 0)
  assert.equal(gramsLeft(yarn({ balls: 3 })), null)
  assert.equal(gramsLeft(yarn({ ballGrams: 50 })), null)
})

test('meters left is unknown without the data, and never invents the started ball', () => {
  assert.equal(metersLeft(yarn({ balls: 3 })), null)
  assert.equal(metersLeft(yarn({ ballMeters: 120 })), null)
  assert.equal(metersLeft(yarn({ ballMeters: 120, looseGrams: 20 })), null)
  assert.equal(
    metersLeft(yarn({ ballMeters: 120, balls: 2, looseGrams: 20 })),
    240,
  )
})

test('stock reads in balls and grams', () => {
  assert.equal(
    stockText(yarn({ balls: 3, looseGrams: 20 })),
    '3 ovillos + 20 g',
  )
  assert.equal(stockText(yarn({ balls: 1 })), '1 ovillo')
  assert.equal(stockText(yarn({ balls: 0, looseGrams: 12.5 })), '12,5 g')
  assert.equal(stockText(yarn({ balls: 0 })), '0 ovillos')
  assert.equal(stockText(yarn()), '')
})

test('−/+ move whole balls and stop at zero', () => {
  assert.equal(stepBalls(yarn({ balls: 2 }), -1)?.balls, 1)
  assert.equal(stepBalls(yarn({ balls: 0 }), -1), null)
  assert.equal(stepBalls(yarn(), -1), null)
  assert.equal(stepBalls(yarn(), 1)?.balls, 1)
})

test('the title uses the name, or brand and color', () => {
  assert.equal(yarnTitle(yarn({ name: 'Merino', brand: 'X' })), 'Merino')
  assert.equal(yarnTitle(yarn({ brand: 'X', color: 'rojo' })), 'X · rojo')
  assert.equal(yarnTitle(yarn({ color: 'rojo' })), 'Lana · rojo')
})

test('filters by thickness (lace is 0), fiber, color and words; sorts by grams', () => {
  const list = [
    yarn({
      id: 'lace',
      name: 'Encaje',
      thickness: 0,
      color: 'Rojo',
      composition: [{ fiber: 'mohair', percent: 100 }],
      ballGrams: 100,
      balls: 1,
    }),
    yarn({
      id: 'dk',
      name: 'DK',
      thickness: 3,
      color: 'verde',
      dyeLot: '4512',
    }),
    yarn({ id: 'old', name: 'Vieja', archived: true }),
  ]
  const ids = (f: Partial<typeof NO_FILTERS>) =>
    filterYarns(list, { ...NO_FILTERS, ...f }).map((y) => y.id)
  assert.deepEqual(ids({}), ['lace', 'dk'])
  assert.deepEqual(ids({ thickness: '0' }), ['lace'])
  assert.deepEqual(ids({ fiber: 'Mohair' }), ['lace'])
  assert.deepEqual(ids({ color: 'rojo' }), ['lace'])
  assert.deepEqual(ids({ query: '4512' }), ['dk'])
  assert.deepEqual(ids({ archived: true }), ['old'])
  assert.deepEqual(
    sortYarns(list, 'grams').map((y) => y.id),
    ['lace', 'dk', 'old'],
  )
})

test('care comes from the main fiber; there are eight thicknesses', () => {
  const care = suggestedCare([
    { fiber: 'nylon', percent: 25 },
    { fiber: 'merino', percent: 75 },
  ])
  assert.match(care ?? '', /plana/)
  assert.equal(suggestedCare([{ fiber: 'ortiga', percent: 100 }]), null)
  assert.equal(suggestedCare([]), null)
  assert.deepEqual(
    THICKNESSES.map((t) => t.value),
    [0, 1, 2, 3, 4, 5, 6, 7],
  )
})
