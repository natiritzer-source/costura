import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractProject } from '../src/import/project-page.ts'

test('a pattern shop page: its product name, picture and description', () => {
  const html = `<html><head>
    <title>Bata Rubí | Tienda de patrones</title>
    <meta property="og:title" content="Bata Rubí - Tienda">
    <meta property="og:image" content="/img/bata.jpg">
    <script type="application/ld+json">${JSON.stringify({
      '@type': 'Product',
      name: 'Bata Rubí',
      description:
        '<p>Bata cruzada con cinturón.</p><p>Talles 34 a 54.<br>Incluye instrucciones &amp; PDF.</p>',
    })}</script>
  </head><body><h1>Otra cosa</h1></body></html>`
  assert.deepEqual(extractProject(html, 'https://patrones.com/bata'), {
    title: 'Bata Rubí',
    description:
      'Bata cruzada con cinturón.\nTalles 34 a 54.\nIncluye instrucciones & PDF.',
    imageUrl: 'https://patrones.com/img/bata.jpg',
  })
})

test('without a product it falls back to the page: og:, then h1 and title', () => {
  const og = `<meta property="og:title" content="Short playero"><meta property="og:description" content="Un short fácil.">`
  assert.deepEqual(extractProject(og, 'https://a.com/'), {
    title: 'Short playero',
    description: 'Un short fácil.',
    imageUrl: '',
  })
  assert.equal(
    extractProject('<h1> Falda  <b>midi</b></h1>', 'https://a.com/').title,
    'Falda midi',
  )
  assert.equal(
    extractProject('<title>Solo título</title>', 'https://a.com/').title,
    'Solo título',
  )
})

test('what comes back fits the project: title and description are cut', () => {
  const long = `<meta property="og:title" content="${'a'.repeat(300)}"><meta property="og:description" content="${'b'.repeat(6000)}">`
  const p = extractProject(long, 'https://a.com/')
  assert.equal(p.title.length, 120)
  assert.equal(p.description.length, 5000)
})
