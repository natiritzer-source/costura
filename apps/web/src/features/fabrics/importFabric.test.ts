import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toPrefill, type Imported } from './importFabric.ts'

const empty: Imported = {
  name: '',
  color: '',
  store: '',
  storeUrl: '',
  price: null,
  imageUrl: '',
  type: '',
  composition: [],
  widthCm: null,
  weight: null,
  gsm: null,
  care: '',
}

test('what the page gave fills the form; the care text counts as yours', () => {
  const p = toPrefill({
    ...empty,
    name: 'SE Mousseline apricot',
    store: 'Komolka',
    storeUrl: 'https://www.komolka.at/x',
    price: 32.8,
    type: 'gasa',
    composition: [{ fiber: 'seda', percent: 100 }],
    widthCm: 140,
    weight: 'light',
    care: 'No lavar.',
  })
  assert.deepEqual(p, {
    name: 'SE Mousseline apricot',
    store: 'Komolka',
    storeUrl: 'https://www.komolka.at/x',
    price: 32.8,
    type: 'gasa',
    composition: [{ fiber: 'seda', percent: 100 }],
    widthCm: 140,
    weight: 'light',
    care: { value: 'No lavar.', source: 'mine' },
  })
})

test('nothing found means nothing filled, not empty values over the form', () => {
  assert.deepEqual(toPrefill(empty), {})
})
