import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  emptyProject,
  forSaving,
  isDirty,
  NOTHING_TYPED,
  readyToSave,
  withTyped,
} from './draft.ts'

const none = NOTHING_TYPED

test('typed and not added counts: a pattern in sewing, nothing in 3D', () => {
  const sewing = emptyProject()
  const typed = {
    ...none,
    pattern: 'https://example.com/bata-corta/',
  }
  const s = withTyped(sewing, typed)
  assert.equal(s.patterns.length, 1)
  assert.equal(s.patterns[0].url, 'https://example.com/bata-corta/')
  assert.equal(s.models.length, 0)

  const p = withTyped({ ...sewing, craft: 'print3d' }, typed)
  assert.equal(p.patterns.length, 0)
  // CO-90: STL takes no typed model; the link is the project's.
  assert.equal('model' in NOTHING_TYPED, false)

  assert.deepEqual(withTyped(sewing, none), sewing)
})

test('it says why it cannot be saved yet', () => {
  assert.equal(
    readyToSave(emptyProject(), false),
    'Ponle un título al proyecto.',
  )
  const titled = { ...emptyProject(), title: 'Bata' }
  assert.equal(
    readyToSave(titled, true),
    'Espera a que terminen de subir los archivos.',
  )
  assert.equal(readyToSave(titled, false), null)
})

test('a 3D project prints on the usual printer, if none was written', () => {
  const p = { ...emptyProject(), title: '  Caja  ', craft: 'print3d' as const }
  assert.equal(forSaving(p).printer, 'Bambu Lab X1')
  assert.equal(forSaving(p).title, 'Caja')
  assert.equal(forSaving({ ...p, printer: 'Prusa' }).printer, 'Prusa')
  assert.equal(forSaving({ ...p, craft: 'sewing' }).printer, '')
})

test('changes: what was saved, what changed and what was typed', () => {
  const saved = { ...emptyProject(), title: 'Bata' }
  assert.equal(isDirty(saved, saved, none), false)
  assert.equal(isDirty(saved, { ...saved }, none), false)
  assert.equal(isDirty(saved, { ...saved, title: 'Bata corta' }, none), true)
  assert.equal(isDirty(saved, saved, { ...none, pattern: 'Short' }), true)
})

test('typed and not added counts in the other lists too', () => {
  const typed = {
    ...none,
    other: 'Guata',
    piece: 'Tapa',
    task: 'Cortar',
    purchase: 'Cierre',
  }
  const s = withTyped(emptyProject(), typed)
  assert.deepEqual(
    [s.others[0].name, s.tasks[0].text, s.purchases[0].text, s.pieces.length],
    ['Guata', 'Cortar', 'Cierre', 0],
  )
  const p = withTyped({ ...emptyProject(), craft: 'print3d' }, typed)
  assert.equal(p.pieces[0].name, 'Tapa')
  const saved = emptyProject()
  assert.equal(isDirty(saved, saved, { ...none, task: 'Cortar' }), true)
  assert.equal(isDirty(saved, saved, { ...none, piece: 'Tapa' }), false)
})
