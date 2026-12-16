import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sortedLog, stockMeters } from './stock.ts'
import { sizeText } from './format.ts'
import type { MeterEntry } from './types.ts'

const entry = (over: Partial<MeterEntry>): MeterEntry => ({
  id: crypto.randomUUID(),
  date: '2026-12-01',
  kind: 'added',
  meters: 1,
  note: '',
  ...over,
})

test('stock is the loaded meters plus added minus used', () => {
  assert.equal(stockMeters({ meters: null, log: [] }), null)
  assert.equal(stockMeters({ meters: 2, log: [] }), 2)
  assert.equal(
    stockMeters({
      meters: 2,
      log: [entry({ meters: 1.5 }), entry({ kind: 'used', meters: 0.7 })],
    }),
    2.8,
  )
  // A log without loaded meters starts from 0.
  assert.equal(stockMeters({ meters: null, log: [entry({ meters: 3 })] }), 3)
})

test('the log shows newest first, and the same day in the order written', () => {
  const a = entry({ date: '2026-12-01', note: 'a' })
  const b = entry({ date: '2026-12-05', note: 'b' })
  const c = entry({ date: '2026-12-01', note: 'c' })
  assert.deepEqual(
    sortedLog([a, b, c]).map((e) => e.note),
    ['b', 'c', 'a'],
  )
})

test('size text uses the log, and a scrap shows its size instead of meters', () => {
  assert.equal(
    sizeText({ meters: 2, widthCm: 140, log: [entry({ meters: 1 })] }),
    '3 m × 140 cm',
  )
  assert.equal(
    sizeText({ meters: 2, widthCm: 140, log: [], scrap: 'medium' }),
    'Retazo mediano × 140 cm',
  )
})
