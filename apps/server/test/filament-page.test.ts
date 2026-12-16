import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractFilament } from '../src/import/filament-page.ts'

test('a store page with JSON-LD gives the whole spool', () => {
  const html = `<html><head>
    <meta property="og:site_name" content="Bambu Lab">
    <script type="application/ld+json">${JSON.stringify({
      '@type': 'Product',
      name: 'PLA Basic Filament',
      brand: { '@type': 'Brand', name: 'Bambu Lab' },
      color: 'Azul cielo',
      image: ['https://cdn.example.com/pla.jpg'],
      description: 'Diámetro 1.75 mm, peso neto 1 kg por bobina.',
      offers: { price: '19.99' },
    })}</script></head><body><h1>PLA Basic</h1></body></html>`
  assert.deepEqual(
    extractFilament(html, 'https://us.store.bambulab.com/products/pla-basic'),
    {
      name: 'PLA Basic Filament',
      brand: 'Bambu Lab',
      store: 'Bambu Lab',
      storeUrl: 'https://us.store.bambulab.com/products/pla-basic',
      price: 19.99,
      imageUrl: 'https://cdn.example.com/pla.jpg',
      material: 'pla',
      color: 'Azul cielo',
      diameter: 1.75,
      netGrams: 1000,
    },
  )
})

test('only a title still gives material, weight and diameter', () => {
  const f = extractFilament(
    '<html><head><title>SUNLU PETG Filament 1.75mm, 1KG Spool, Black</title></head><body></body></html>',
    'https://www.amazon.com/dp/B0000',
  )
  assert.equal(f.material, 'petg')
  assert.equal(f.netGrams, 1000)
  assert.equal(f.diameter, 1.75)
  assert.equal(f.store, 'Amazon')
  assert.equal(f.price, null)
})

test('the most particular material wins', () => {
  const material = (title: string) =>
    extractFilament(`<title>${title}</title>`, 'https://x.com/a').material
  assert.equal(material('PLA Silk dorado'), 'silk')
  assert.equal(material('PLA+ 1kg'), 'plaPlus')
  assert.equal(material('PLA-CF negro'), 'carbon')
  assert.equal(material('TPU 95A'), 'tpu')
  assert.equal(material('Filamento madera'), 'wood')
  assert.equal(material('Caja de herramientas'), null)
})

test('a table on the page counts too', () => {
  const f = extractFilament(
    '<html><body><h1>Filamento eSun</h1><table><tr><th>Material</th><td>ABS</td></tr><tr><th>Peso neto</th><td>750 g</td></tr><tr><th>Diámetro</th><td>2,85 mm</td></tr><tr><th>Color</th><td>Rojo</td></tr></table></body></html>',
    'https://tienda.com.ar/filamento',
  )
  assert.equal(f.material, 'abs')
  assert.equal(f.netGrams, 750)
  assert.equal(f.diameter, 2.85)
  assert.equal(f.color, 'Rojo')
  assert.equal(f.store, 'Tienda')
})
