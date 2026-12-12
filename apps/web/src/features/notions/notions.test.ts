import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toInput } from '../../lib/api.ts'
import { cleanInput, fieldsFor } from './catalog.ts'
import { NO_FILTERS, filterNotions, sortNotions } from './filter.ts'
import {
  amountBadge,
  amountText,
  notionTitle,
  step,
  withUsed,
} from './format.ts'
import { NOTION_DEFAULTS, type Notion } from './types.ts'

let n = 0
const notion = (over: Partial<Notion>): Notion => ({
  ...NOTION_DEFAULTS,
  id: String(++n),
  category: 'button',
  format: null,
  quantity: null,
  length: null,
  meters: null,
  width: null,
  fullness: null,
  details: {},
  color: '',
  store: '',
  storeUrl: '',
  notes: '',
  createdAt: `2026-12-0${n}T00:00:00.000Z`,
  updatedAt: `2026-12-0${n}T00:00:00.000Z`,
  ...over,
})
const keys = (category: Notion['category'], format: Notion['format'] = null) =>
  fieldsFor(category, format).measures.map((m) => m.key)

test('each category and format shows its own measures', () => {
  assert.deepEqual(keys('button'), ['quantity', 'width'])
  assert.deepEqual(keys('zipper', 'finished'), ['quantity', 'length'])
  assert.deepEqual(keys('zipper', 'continuous'), ['meters'])
  assert.deepEqual(keys('elastic'), ['meters', 'width'])
  assert.deepEqual(keys('thread', 'one'), ['fullness'])
  assert.deepEqual(keys('thread', 'many'), ['quantity'])
  assert.deepEqual(keys('boning', 'pieces'), ['quantity', 'length', 'width'])
  assert.deepEqual(keys('label'), ['quantity', 'length', 'width'])
  assert.equal(
    fieldsFor('label', null).measures.find((m) => m.key === 'length')?.unit,
    'mm',
  )
  assert.ok(fieldsFor('support', null).details.some((d) => d.key === 'unit'))
})

test('cleanInput drops what the category or format does not use', () => {
  const input = toInput(
    notion({
      category: 'zipper',
      format: 'continuous',
      quantity: 3,
      length: 20,
      meters: 5,
      details: { teethMaterial: 'metal', pull: 'gota' },
    }),
  )
  const clean = cleanInput(input)
  assert.equal(clean.quantity, null)
  assert.equal(clean.length, null)
  assert.equal(clean.meters, 5)
  assert.deepEqual(clean.details, { teethMaterial: 'metal' })
})

test('title and amount', () => {
  const zipper = notion({
    category: 'zipper',
    format: 'finished',
    quantity: 2,
    length: 20,
    color: 'negro',
    details: { type: 'invisible' },
  })
  assert.equal(notionTitle(zipper), 'Cierre invisible · negro')
  assert.equal(
    notionTitle({ ...zipper, name: 'Cierres de la campera' }),
    'Cierres de la campera',
  )
  assert.equal(amountText(notion({ quantity: 6, width: 15 })), '6 u · 15 mm')
  assert.equal(
    amountText(notion({ category: 'elastic', meters: 2.5, width: 25 })),
    '2,5 m · 25 mm',
  )
  assert.equal(
    amountText(notion({ category: 'thread', format: 'one', fullness: 'half' })),
    'La mitad',
  )
  assert.equal(
    amountText(notion({ category: 'thread', format: 'many', quantity: 1 })),
    '1 carretel',
  )
  assert.equal(
    amountText(
      notion({ category: 'support', quantity: 2, details: { unit: 'pares' } }),
    ),
    '2 pares',
  )
  assert.equal(amountBadge(notion({ quantity: 6, width: 15 })), '6 u')
  assert.equal(amountBadge(notion({})), null)
})

test('step changes the main amount and never goes below zero or empty', () => {
  const unknownSpool = notion({
    category: 'thread',
    format: 'one',
    fullness: null,
  })
  assert.equal(step(unknownSpool, 1)?.fullness, 'full')
  assert.equal(step(unknownSpool, -1), null)
  assert.equal(step(notion({ quantity: 6 }), 1)?.quantity, 7)
  assert.equal(step(notion({ quantity: 0 }), -1), null)
  assert.equal(step(notion({ quantity: null }), 1)?.quantity, 1)
  assert.equal(
    step(notion({ category: 'elastic', meters: 1 }), -1)?.meters,
    0.5,
  )
  assert.equal(
    step(notion({ category: 'thread', format: 'one', fullness: 'half' }), -1)
      ?.fullness,
    'little',
  )
  assert.equal(
    step(notion({ category: 'thread', format: 'one', fullness: 'full' }), 1),
    null,
  )
  assert.equal(
    step(notion({ category: 'thread', format: 'one', fullness: 'empty' }), -1),
    null,
  )
})

test('filters and sort', () => {
  const a = notion({
    category: 'button',
    color: 'rojo',
    location: 'Lata',
    tags: ['camisa'],
  })
  const b = notion({
    category: 'zipper',
    format: 'finished',
    name: 'Cierres de jean',
    details: { type: 'metálico' },
  })
  const c = notion({ category: 'button', archived: true })
  const all = [a, b, c]
  const ids = (ns: Notion[]) => ns.map((x) => x.id)
  assert.deepEqual(ids(filterNotions(all, NO_FILTERS)), [a.id, b.id])
  assert.deepEqual(
    ids(filterNotions(all, { ...NO_FILTERS, category: 'zipper' })),
    [b.id],
  )
  assert.deepEqual(
    ids(filterNotions(all, { ...NO_FILTERS, query: 'metalico' })),
    [b.id],
  )
  assert.deepEqual(
    ids(filterNotions(all, { ...NO_FILTERS, location: 'Lata' })),
    [a.id],
  )
  assert.deepEqual(ids(filterNotions(all, { ...NO_FILTERS, tag: 'camisa' })), [
    a.id,
  ])
  assert.deepEqual(ids(filterNotions(all, { ...NO_FILTERS, archived: true })), [
    c.id,
  ])
  assert.deepEqual(ids(sortNotions([a, b], 'name')), [a.id, b.id])
  assert.deepEqual(ids(sortNotions([a, b], 'recent')), [b.id, a.id])
})

test('withUsed takes what projects used from the main amount', () => {
  assert.equal(withUsed(notion({ quantity: 6, width: 15 }), 4).quantity, 2)
  assert.equal(withUsed(notion({ quantity: 2 }), 5).quantity, 0)
  assert.equal(
    withUsed(notion({ category: 'elastic', meters: 2 }), 0.5).meters,
    1.5,
  )
  const spool = notion({ category: 'thread', format: 'one', fullness: 'half' })
  assert.equal(withUsed(spool, 3), spool)
})
