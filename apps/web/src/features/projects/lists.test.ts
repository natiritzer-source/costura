import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  newPurchase,
  newTask,
  pendingTotal,
  toBuyMeters,
  withTemplate,
} from './lists.ts'

test('pending total counts what is not bought and has a price', () => {
  assert.equal(
    pendingTotal([
      newPurchase({ text: 'a', price: 100 }),
      newPurchase({ text: 'b', price: 50, done: true }),
      newPurchase({ text: 'c' }),
      // A fabric's price is per meter.
      newPurchase({ text: 'd', kind: 'fabric', price: 2000, meters: 1.5 }),
    ]),
    100 + 3000,
  )
})

test('a template adds its tasks without repeating', () => {
  const tasks = [newTask('Prelavar la tela')]
  assert.deepEqual(
    withTemplate(tasks, ['prelavar la tela', 'Cortar', 'Coser']).map(
      (t) => t.text,
    ),
    ['Prelavar la tela', 'Cortar', 'Coser'],
  )
})

test('toBuyMeters is what is needed and not used yet', () => {
  assert.equal(toBuyMeters({ neededMeters: null, usedMeters: 1 }), null)
  assert.equal(toBuyMeters({ neededMeters: 2.5, usedMeters: null }), 2.5)
  assert.equal(toBuyMeters({ neededMeters: 1, usedMeters: 3 }), 0)
})
