import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withPage } from './analyze.ts'
import { emptyProject } from './draft.ts'

const page = {
  title: 'Bata Rubí',
  description: 'Bata cruzada.',
  imageUrl: 'https://patrones.com/bata.jpg',
}
const url = 'https://patrones.com/bata'

test('it fills what is empty and adds the pattern with its link', () => {
  const p = withPage(emptyProject(), page, url)
  assert.equal(p.title, 'Bata Rubí')
  assert.equal(p.description, 'Bata cruzada.')
  assert.deepEqual(
    p.patterns.map((x) => [x.name, x.url]),
    [['Bata Rubí', url]],
  )
  // Analyzing again does not add it twice.
  assert.equal(withPage(p, page, url).patterns.length, 1)
})

test('what was written is not replaced', () => {
  const mine = { ...emptyProject(), title: 'Mi bata', description: 'Para Eden' }
  const p = withPage(mine, page, url)
  assert.equal(p.title, 'Mi bata')
  assert.equal(p.description, 'Para Eden')
})

test('a 3D project takes no pattern, and a page without a title names it by the link', () => {
  const p = withPage({ ...emptyProject(), craft: 'print3d' }, page, url)
  assert.equal(p.patterns.length, 0)
  assert.equal(p.title, 'Bata Rubí')
  const bare = withPage(emptyProject(), { ...page, title: '' }, url)
  assert.equal(bare.title, '')
  assert.equal(bare.patterns[0].name, 'Bata')
})
