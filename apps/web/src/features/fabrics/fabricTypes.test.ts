import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findType, normalize } from './catalog.ts'
import { FABRIC_TYPES } from './fabricTypes.ts'
import { filterFabrics, NO_FILTERS, typesIn } from './filter.ts'
import { FABRIC_DEFAULTS, type Fabric } from './types.ts'

test('every type is complete, and no name belongs to two fabrics', () => {
  const owner = new Map<string, string>()
  for (const t of FABRIC_TYPES) {
    assert.ok(t.reason && t.ideas.length >= 2, t.id)
    for (const name of new Set([t.id, t.label, ...t.aliases].map(normalize))) {
      assert.equal(owner.get(name), undefined, `${name}: ${t.id}`)
      owner.set(name, t.id)
    }
  }
})

test('a type is found by its other names, with or without accents', () => {
  assert.equal(findType('Franela')?.id, 'franela')
  assert.equal(findType('corderoy')?.id, 'pana')
  assert.equal(findType('Ecocuero')?.id, 'cuerina')
  assert.equal(findType('tafetan')?.id, 'tafeta')
  assert.equal(findType('Toalla rara'), undefined)
})

const fabric = (id: string, type: string): Fabric => ({
  ...FABRIC_DEFAULTS,
  id,
  type,
  composition: [],
  color: '',
  store: '',
  storeUrl: '',
  meters: null,
  widthCm: null,
  notes: '',
  ease: null,
  care: null,
  shrinkage: null,
  measuredShrinkage: null,
  createdAt: '',
  updatedAt: '',
})

test('the filter offers only the types there are, and joins names of the same one', () => {
  const all = [
    fabric('1', 'Franela'),
    fabric('2', 'franela'),
    fabric('3', 'Mixto'),
  ]
  assert.deepEqual(typesIn(all), [
    { key: 'franela', label: 'Franela' },
    { key: 'mixto', label: 'Mixto' },
  ])
  const ids = (type: string) =>
    filterFabrics(all, { ...NO_FILTERS, type }).map((f) => f.id)
  assert.deepEqual(ids('franela'), ['1', '2'])
  assert.deepEqual(ids('mixto'), ['3'])
})
