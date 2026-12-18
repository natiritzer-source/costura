import { test } from 'node:test'
import assert from 'node:assert/strict'
import { amountText, wishNeeds } from './units.ts'

test('each kind has its unit', () => {
  assert.equal(amountText('fabric', 2.5), '2,5 m')
  assert.equal(amountText('yarn', 3), '3 ovillos')
  assert.equal(amountText('notion', 6), '6 unidades')
  assert.equal(amountText('filament', 250), '250 g')
})

test('what each project needs of a wish', () => {
  const row = { url: '', cover: null, wanted: '', usedMeters: null }
  const projects = [
    {
      id: 'p1',
      title: 'Pantalón',
      fabrics: [
        { ...row, fabricId: null, wishId: 'w1', use: '', neededMeters: 2.5 },
        { ...row, fabricId: 'f1', wishId: null, use: '', neededMeters: 1 },
      ],
      notions: [],
    },
    {
      id: 'p2',
      title: 'Saco',
      fabrics: [
        { ...row, fabricId: null, wishId: 'w1', use: '', neededMeters: null },
      ],
      notions: [],
    },
  ]
  assert.deepEqual(wishNeeds({ id: 'w1' }, projects), [
    { id: 'p1', title: 'Pantalón', amount: 2.5 },
    { id: 'p2', title: 'Saco', amount: null },
  ])
  assert.deepEqual(wishNeeds({ id: 'w9' }, projects), [])
})
