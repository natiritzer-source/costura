import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileTitle, isPdf, newPattern, renamed, siteOf } from './patterns.ts'

test('a new pattern from a name, a link or a document', () => {
  assert.deepEqual(newPattern('Wiksten Shift'), {
    name: 'Wiksten Shift',
    url: '',
    cover: null,
    size: '',
    notes: '',
    files: [],
  })
  const link = newPattern('https://example.com/bata-corta/')
  assert.equal(link.name, 'Bata corta')
  assert.equal(link.url, 'https://example.com/bata-corta/')
  const file = { id: 'a.pdf', name: 'Moldes_bata.pdf' }
  assert.equal(newPattern('', file).name, 'Moldes bata')
  assert.equal(newPattern('Bata', file).name, 'Bata')
  assert.deepEqual(newPattern('', file).files, [file])
})

test('a link typed over the name moves to the link, unless there is one', () => {
  const p = newPattern('Bata')
  const seen = { ...p, url: 'https://example.com/a', cover: 'a.webp' }
  assert.equal(renamed(seen, 'Bata larga').cover, 'a.webp')
  assert.equal(renamed(seen, 'https://example.com/b').cover, null)
  assert.equal(siteOf('https://www.example.com/a'), 'example.com')
  assert.equal(
    renamed(p, 'https://example.com/otra').url,
    'https://example.com/otra',
  )
  assert.equal(renamed(p, 'https://example.com/otra').name, 'Otra')
  const linked = { ...p, url: 'https://example.com/bata' }
  assert.equal(renamed(linked, 'Bata larga').url, 'https://example.com/bata')
  assert.equal(
    renamed(linked, 'https://example.com/nueva').url,
    'https://example.com/nueva',
  )
})

test('documents: PDF or photo, and a readable title', () => {
  assert.equal(isPdf({ id: 'a.pdf', name: 'x' }), true)
  assert.equal(isPdf({ id: 'a.webp', name: 'x.pdf' }), false)
  assert.equal(fileTitle('.pdf'), 'Documento')
})
