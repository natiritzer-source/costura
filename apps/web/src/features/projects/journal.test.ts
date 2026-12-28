import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyProject } from './draft.ts'
import {
  addMonths,
  byMonth,
  emptyEntry,
  hasEntry,
  newestFirst,
  weeksOf,
  withEntry,
} from './journal.ts'
import type { JournalEntry } from './types.ts'

const entry = (id: string, date: string) =>
  ({ id, date, text: id, photos: [] }) satisfies JournalEntry

test('the newest first and, in a day, the last one written', () => {
  assert.deepEqual(
    newestFirst([
      entry('a', '2026-12-10'),
      entry('b', '2026-12-12'),
      entry('c', '2026-12-12'),
      entry('d', '2026-12-01'),
    ]).map((e) => e.id),
    ['c', 'b', 'a', 'd'],
  )
})

test('what was written and not added is saved with the project', () => {
  const p = emptyProject()
  assert.equal(withEntry(p, { ...emptyEntry(), text: '  ' }), p)
  const { journal } = withEntry(p, {
    date: '',
    text: ' Corté al revés ',
    photos: [],
  })
  assert.equal(journal.length, 1)
  assert.equal(journal[0].text, 'Corté al revés')
  assert.match(journal[0].date, /^\d{4}-\d{2}-\d{2}$/)
})

test('the pages: months, their days and what was written each day', () => {
  assert.deepEqual(
    byMonth([
      entry('a', '2025-12-10'),
      entry('b', '2026-12-10'),
      entry('c', '2026-12-10'),
      entry('d', '2026-12-28'),
    ]).map((m) => [
      m.month,
      m.days.map((d) => [d.date, d.entries.map((e) => e.id)]),
    ]),
    [
      [
        '2026-12',
        [
          ['2026-12-28', ['d']],
          ['2026-12-10', ['c', 'b']],
        ],
      ],
      ['2025-12', [['2025-12-10', ['a']]]],
    ],
  )
  assert.deepEqual(byMonth([]), [])
})

test('a month in weeks from Monday to Sunday', () => {
  const december = weeksOf('2026-12') // starts on a Tuesday
  assert.equal(december.length, 5)
  assert.deepEqual(december[0].slice(0, 2), [null, '2026-12-01'])
  assert.deepEqual(december[4].slice(3, 6), ['2026-12-31', null, null])
  assert.equal(weeksOf('2027-02').length, 4) // from Monday 1 to Sunday 28
  assert.equal(weeksOf('2026-11')[0][6], '2026-11-01') // a Sunday
  assert.equal(weeksOf('2028-02').flat().filter(Boolean).length, 29)
})

test('the month before and after, across the year', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01')
  assert.equal(addMonths('2026-01', -1), '2025-12')
})

test('a picture alone is an entry too', () => {
  const draft = { ...emptyEntry(), photos: [{ full: 'a', thumb: 'b' }] }
  assert.equal(hasEntry(draft), true)
  assert.equal(withEntry(emptyProject(), draft).journal.length, 1)
  assert.equal(hasEntry({ ...emptyEntry(), text: ' ' }), false)
})
