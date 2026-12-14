import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractFabric } from '../src/import/fabric-page.ts'

// Shaped like a Magento store page (Komolka): og/product meta, a data table, care symbols.
const magento = `<!doctype html><html><head>
<meta charset="utf-8"><title>SE Mousseline apricot</title>
<meta property="og:type" content="product">
<meta property="og:title" content="SE&#x20;Mousseline&#x20;apricot">
<meta property="og:image" content="/media/catalog/product/7/0/70537_3.jpg">
<meta property="og:description" content="Mousseline&#x20;aus&#x20;Seide">
<meta property="product:price:amount" content="32.8">
<meta property="product:price:currency" content="EUR">
</head><body>
<h1>SE Mousseline apricot</h1>
<table><tbody>
<tr><th class="col label" scope="row">Farbe</th><td class="col data">Orange</td></tr>
<tr><th>Material</th><td>Seide</td></tr>
<tr><th>Stoffart</th><td>Mousseline</td></tr>
<tr><th>Muster</th><td>Uni</td></tr>
<tr><th>Stoffbreite</th><td>140 cm</td></tr>
<tr><th>Gewicht</th><td>< 100g</td></tr>
</tbody></table>
<span class="price">€&nbsp;32,80</span> pro Meter
<div>Zusammensetzung:</div><div>100% Seide</div>
<ul>
<li><span title="Nicht Waschen"></span></li>
<li><span title="Nicht bleichen"></span></li>
<li><span title="Nicht heiß bügeln, bis 110°C"></span></li>
<li><span title="Nicht im Wäschetrockner trocknen"></span></li>
</ul>
<footer>Newsletter 20% Rabatt auf Baumwolle</footer>
</body></html>`

test('a Magento store page: name, price, photo, type, composition, width, weight, color, care', () => {
  const f = extractFabric(
    magento,
    'https://www.komolka.at/stoffe/basics/seide/70537',
  )
  assert.equal(f.name, 'SE Mousseline apricot')
  assert.equal(f.price, 32.8)
  assert.equal(
    f.imageUrl,
    'https://www.komolka.at/media/catalog/product/7/0/70537_3.jpg',
  )
  assert.equal(f.type, 'gasa')
  assert.deepEqual(f.composition, [{ fiber: 'seda', percent: 100 }])
  assert.equal(f.widthCm, 140)
  assert.equal(f.weight, 'light')
  assert.equal(f.gsm, null)
  assert.equal(f.color, 'Naranja')
  assert.equal(f.store, 'Komolka')
  assert.equal(f.storeUrl, 'https://www.komolka.at/stoffe/basics/seide/70537')
  assert.match(f.care, /No lavar/)
  assert.match(f.care, /No usar lejía/)
  assert.match(f.care, /110 °C/)
  assert.match(f.care, /No usar secadora/)
})

// Shaped like a Shopify page: JSON-LD Product, details written in Spanish in the description.
const shopify = `<html><head><title>Jersey algodón azul – Telas Lola</title>
<meta property="og:site_name" content="Telas Lola">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"BreadcrumbList"},{"@type":"Product","name":"Jersey algodón azul marino","image":["https://cdn.shop.com/a.jpg","https://cdn.shop.com/b.jpg"],"description":"Ancho: 1,50 m. Composición: 95% algodón 5% elastano. Peso 180 g/m². Lavar a 30°.","offers":{"@type":"Offer","price":"1.234,50","priceCurrency":"ARS"}}]}</script>
</head><body><p>Color: Azul marino</p></body></html>`

test('a JSON-LD product with the details in a Spanish description', () => {
  const f = extractFabric(shopify, 'https://telaslola.com/products/jersey')
  assert.equal(f.name, 'Jersey algodón azul marino')
  assert.equal(f.imageUrl, 'https://cdn.shop.com/a.jpg')
  assert.equal(f.price, 1234.5)
  assert.equal(f.widthCm, 150)
  assert.deepEqual(f.composition, [
    { fiber: 'algodón', percent: 95 },
    { fiber: 'elastano', percent: 5 },
  ])
  assert.equal(f.gsm, 180)
  assert.equal(f.weight, 'medium')
  assert.equal(f.type, 'jersey')
  assert.equal(f.color, 'Azul marino')
  assert.equal(f.store, 'Telas Lola')
  assert.match(f.care, /30 °C/)
})

test('English labels and a composition list in other words', () => {
  const html = `<html><head><title>Linen</title><meta property="og:title" content="Washed linen – sage">
  <meta itemprop="price" content="18"></head><body>
  <dl><dt>Width</dt><dd>145cm</dd><dt>Composition</dt><dd>55% Linen, 45% Viscose</dd><dt>Weight</dt><dd>280 gsm</dd><dt>Colour</dt><dd>Green</dd></dl>
  </body></html>`
  const f = extractFabric(html, 'https://shop.example.co.uk/linen')
  assert.equal(f.name, 'Washed linen – sage')
  assert.equal(f.price, 18)
  assert.equal(f.widthCm, 145)
  assert.deepEqual(f.composition, [
    { fiber: 'lino', percent: 55 },
    { fiber: 'viscosa', percent: 45 },
  ])
  assert.equal(f.gsm, 280)
  assert.equal(f.weight, 'heavy')
  assert.equal(f.color, 'Verde')
  assert.equal(f.store, 'Example')
})

test('a page with only a title still gives a name and nothing made up', () => {
  const f = extractFabric(
    '<html><head><title> Mi tela  </title></head><body>Hola</body></html>',
    'https://x.com/a',
  )
  assert.deepEqual(f, {
    name: 'Mi tela',
    color: '',
    store: 'X',
    storeUrl: 'https://x.com/a',
    price: null,
    imageUrl: '',
    type: '',
    composition: [],
    widthCm: null,
    weight: null,
    gsm: null,
    care: '',
  })
})

test('an unknown fiber keeps its own word; percents that do not add up stay as they are', () => {
  const f = extractFabric(
    '<p>Material: 60% Cupro 30% Baumwolle</p>',
    'https://x.com/a',
  )
  assert.deepEqual(f.composition, [
    { fiber: 'Cupro', percent: 60 },
    { fiber: 'algodón', percent: 30 },
  ])
})

test('the particular type wins over the general one', () => {
  const typeOf = (name: string) =>
    extractFabric(`<h1>${name}</h1>`, 'https://shop.com/x').type
  assert.equal(typeOf('Flanell weiß'), 'franela')
  assert.equal(typeOf('Franela blanca'), 'franela')
  assert.equal(typeOf('Tartan Rojo'), 'tartan')
  assert.equal(typeOf('Cotton sateen blue'), 'saten-algodon')
  assert.equal(typeOf('Cordstoff braun'), 'pana')
  assert.equal(typeOf('French Terry'), 'french-terry')
})
