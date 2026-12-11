import { test } from 'node:test'
import assert from 'node:assert/strict'
import { suggest } from './suggest.ts'
import { compositionText, fabricTitle, sizeText } from './format.ts'

test('popelina 100% algodón is easy and shrinks 3–5%', () => {
  const s = suggest({
    type: 'popelina',
    composition: [{ fiber: 'algodón', percent: 100 }],
  })
  assert.equal(s.ease?.value, 'easy')
  assert.equal(s.shrinkage, '3–5%')
  assert.ok(s.ideas.length >= 3)
})

test('gasa de poliéster is hard', () => {
  const s = suggest({
    type: 'gasa',
    composition: [{ fiber: 'poliéster', percent: 100 }],
  })
  assert.equal(s.ease?.value, 'hard')
  assert.ok(s.ease?.reason)
})

test('elastano from 3% makes it one level harder', () => {
  const s = suggest({
    type: 'jersey',
    composition: [
      { fiber: 'algodón', percent: 95 },
      { fiber: 'elastano', percent: 5 },
    ],
  })
  assert.equal(s.ease?.value, 'hard')
})

test('lino: care at 30 °C and project ideas', () => {
  const s = suggest({
    type: 'lino',
    composition: [{ fiber: 'lino', percent: 100 }],
  })
  assert.match(s.care ?? '', /30/)
  assert.ok(s.ideas.length > 0)
})

test('the dominant fiber decides care and shrinkage', () => {
  const s = suggest({
    type: 'lino',
    composition: [
      { fiber: 'algodón', percent: 30 },
      { fiber: 'poliéster', percent: 70 },
    ],
  })
  assert.equal(s.shrinkage, '0–1%')
})

test('unknown type and empty composition give partial suggestions without failing', () => {
  const s = suggest({ type: 'Toalla rara', composition: [] })
  assert.equal(s.ease, null)
  assert.equal(s.care, null)
  assert.equal(s.shrinkage, null)
  assert.deepEqual(s.ideas, [])
})

test('format helpers', () => {
  assert.equal(
    fabricTitle({ type: 'lino', color: 'azul marino' }),
    'Lino · azul marino',
  )
  assert.equal(fabricTitle({ type: 'Toalla rara', color: '' }), 'Toalla rara')
  assert.equal(
    compositionText([
      { fiber: 'lino', percent: 55 },
      { fiber: 'algodón', percent: 45 },
    ]),
    '55% lino, 45% algodón',
  )
  assert.equal(sizeText({ meters: 2.5, widthCm: 140 }), '2,5 m × 140 cm')
  assert.equal(sizeText({ meters: 1, widthCm: null }), '1 m')
  assert.equal(sizeText({ meters: null, widthCm: null }), '')
})

test('with elastano, care avoids high heat', () => {
  const s = suggest({
    type: 'jersey',
    composition: [
      { fiber: 'algodón', percent: 95 },
      { fiber: 'elastano', percent: 5 },
    ],
  })
  assert.doesNotMatch(s.care ?? '', /plancha alta/)
  assert.match(s.care ?? '', /elastano/)
})
