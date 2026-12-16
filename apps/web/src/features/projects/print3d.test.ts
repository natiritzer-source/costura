import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filamentCost, modelType, newModel, piecesText } from './print3d.ts'
import { projectsUsing, usedGrams } from './usage.ts'
import type { Piece, ProjectFilament } from './types.ts'

const piece = (state: Piece['state'], quantity = 1): Piece => ({
  id: state + quantity,
  name: 'x',
  quantity,
  state,
})
const row = (filamentId: string | null, usedGrams: number | null) =>
  ({ filamentId, usedGrams }) as ProjectFilament

test('pieces: printed of total, and failed ones', () => {
  assert.equal(piecesText([]), '')
  assert.equal(
    piecesText([piece('printed', 2), piece('todo', 2), piece('failed')]),
    '2 de 5 impresas · 1 fallida',
  )
})

test('model files and names', () => {
  assert.equal(modelType('Caja.STL'), 'model/stl')
  assert.equal(modelType('a.3mf'), 'model/3mf')
  assert.equal(modelType('guia.pdf'), 'application/pdf')
  assert.equal(modelType('a.zip'), null)
  assert.equal(
    newModel('', { id: 'x.stl', name: 'Tapa_v2.stl' }).name,
    'Tapa_v2',
  )
  assert.equal(
    newModel('https://makerworld.com/es/models/caja-organizadora').name,
    'Caja organizadora',
  )
})

test('filament cost and grams used in projects', () => {
  const spools = [
    { id: 'a', price: 20000, netGrams: 1000 },
    { id: 'b', price: null, netGrams: 1000 },
  ]
  assert.deepEqual(
    filamentCost(
      {
        filaments: [row('a', 150), row('b', 10), row(null, 5), row('a', null)],
      },
      spools,
    ),
    { total: 3000, missing: 1 },
  )
  const projects = [
    {
      id: 'p1',
      title: 'Uno',
      fabrics: [],
      notions: [],
      filaments: [row('a', 100)],
    },
    {
      id: 'p2',
      title: 'Dos',
      fabrics: [],
      notions: [],
      filaments: [row('a', 35.5)],
    },
    { id: 'p3', title: 'Tres', fabrics: [], notions: [] },
  ]
  assert.equal(usedGrams('a', projects), 135.5)
  assert.deepEqual(
    projectsUsing('a', 'filament', projects).map((p) => p.id),
    ['p1', 'p2'],
  )
})
