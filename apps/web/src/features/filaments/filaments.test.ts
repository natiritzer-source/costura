import { test } from 'node:test'
import assert from 'node:assert/strict'
import { colorFor } from './catalog.ts'
import { filterFilaments, NO_FILTERS, sortFilaments } from './filter.ts'
import { filamentTitle, weightText } from './format.ts'
import {
  fullness,
  gramsLeft,
  isLow,
  totalsByMaterial,
  weighEntry,
} from './stock.ts'
import { FILAMENT_DEFAULTS, type Filament, type GramEntry } from './types.ts'

const entry = (kind: GramEntry['kind'], grams: number): GramEntry => ({
  id: `${kind}${grams}`,
  kind,
  grams,
  date: '2026-12-16',
  note: '',
})
const spool = (over: Partial<Filament> = {}): Filament => ({
  ...FILAMENT_DEFAULTS,
  id: 'x',
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  ...over,
})

test('grams left: unknown with nothing, plus and minus the log', () => {
  assert.equal(gramsLeft({ grams: null, log: [] }), null)
  assert.equal(
    gramsLeft({ grams: 1000, log: [entry('used', 35.5), entry('added', 10)] }),
    974.5,
  )
  assert.equal(gramsLeft({ grams: null, log: [entry('added', 500)] }), 500)
})

test('warns below 100 g and gives the share of a new spool', () => {
  assert.equal(isLow({ grams: 99, log: [] }), true)
  assert.equal(isLow({ grams: 100, log: [] }), false)
  assert.equal(isLow({ grams: null, log: [] }), false)
  assert.equal(fullness({ grams: 250, log: [], netGrams: 1000 }), 0.25)
  assert.equal(fullness({ grams: 250, log: [], netGrams: null }), null)
})

test('weighing takes the empty spool off and notes the difference', () => {
  const f = { grams: 1000, log: [], spoolGrams: 200 }
  const used = weighEntry(f, 900, '2026-12-16')
  assert.equal(used?.kind, 'used')
  assert.equal(used?.grams, 300)
  const added = weighEntry(f, 1300, '2026-12-16')
  assert.equal(added?.kind, 'added')
  assert.equal(added?.grams, 100)
  assert.equal(weighEntry({ ...f, spoolGrams: null }, 900, 'd'), null)
  assert.equal(weighEntry(f, 1200, 'd'), null)
  assert.equal(weighEntry(f, 100, 'd')?.grams, 1000)
})

test('kilos per material, without archived spools', () => {
  assert.deepEqual(
    totalsByMaterial([
      spool({ material: 'pla', grams: 800 }),
      spool({ material: 'pla', grams: 300 }),
      spool({ material: 'petg', grams: 500 }),
      spool({ material: 'petg', grams: 900, archived: true }),
    ]),
    [
      { label: 'PLA', grams: 1100, spools: 2 },
      { label: 'PETG', grams: 500, spools: 1 },
    ],
  )
})

test('titles and weights read well', () => {
  assert.equal(
    filamentTitle({ name: '', brand: 'X', material: 'petg', color: 'rojo' }),
    'PETG · rojo',
  )
  assert.equal(weightText(1250), '1,3 kg')
  assert.equal(weightText(820), '820 g')
})

test('filters and sorts', () => {
  const list = [
    spool({ id: 'a', material: 'pla', color: 'Azul', grams: 100 }),
    spool({ id: 'b', material: 'petg', brand: 'Marca', grams: 900 }),
  ]
  const ids = (l: Filament[]) => l.map((f) => f.id)
  assert.deepEqual(
    ids(filterFilaments(list, { ...NO_FILTERS, material: 'pla' })),
    ['a'],
  )
  assert.deepEqual(
    ids(filterFilaments(list, { ...NO_FILTERS, query: 'marca' })),
    ['b'],
  )
  assert.deepEqual(
    ids(filterFilaments(list, { ...NO_FILTERS, color: 'azul' })),
    ['a'],
  )
  assert.deepEqual(ids(sortFilaments(list, 'grams')), ['b', 'a'])
})

test('what projects used is taken off, never below zero', () => {
  const f = { grams: 1000, log: [], spoolGrams: 200 }
  assert.equal(gramsLeft(f, 150), 850)
  assert.equal(gramsLeft(f, 5000), 0)
  assert.equal(isLow(f, 950), true)
  // On the scale: 1000 − 200 = 800; 150 were already used in projects.
  assert.equal(weighEntry(f, 1000, 'd', 150)?.grams, 50)
})

test('a known colour name gives its swatch', () => {
  assert.equal(colorFor('Azul cielo'), '#1e63c6')
  assert.equal(colorFor('marrón'), '#6d4c41')
  assert.equal(colorFor('Negros'), '#1a1a1a')
  assert.equal(colorFor('Galaxy'), null)
})

test('a spool with no grams written starts full: its net weight', () => {
  const f = { grams: null, netGrams: 1000, log: [] }
  assert.equal(gramsLeft(f), 1000)
  assert.equal(gramsLeft(f, 150), 850)
  assert.equal(gramsLeft({ grams: null, netGrams: null, log: [] }), null)
  assert.equal(gramsLeft({ grams: 400, netGrams: 1000, log: [] }), 400)
})
