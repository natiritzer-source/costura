import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractNotion } from '../src/import/notion-page.ts'
import { validateNotionInput } from '../src/notions/validate.ts'

const named = (name: string, body = '') =>
  extractNotion(
    `<html><head><title>${name}</title></head><body><h1>${name}</h1>${body}</body></html>`,
    'https://www.tienda.com/producto',
  )

test('the first word that says what it is decides the category', () => {
  const category = (name: string) => named(name).category
  assert.equal(category('Cremallera invisible 40 cm'), 'zipper')
  assert.equal(category('Reißverschluss teilbar 60 cm mit Band'), 'zipper')
  assert.equal(category('Cinta elástica con ojetes, 15mm'), 'elastic')
  assert.equal(category('Cinta de raso con botones'), 'trim')
  assert.equal(category('Botones a presión 10 mm'), 'hardware')
  assert.equal(category('Cierre a presión metálico'), 'hardware')
  assert.equal(category('Druckknöpfe 8 mm'), 'hardware')
  assert.equal(category('Holzknopf 20 mm'), 'button')
  assert.equal(category('Hilo elástico negro'), 'thread')
  assert.equal(category('Ballena de acero 25 cm'), 'boning')
  assert.equal(category('Hombreras blancas'), 'support')
  assert.equal(category('Parche termoadhesivo gato'), 'label')
  assert.equal(category('Tijera de sastre'), null)
})

test('a button: size, pieces, holes, material and colour', () => {
  const n = named(
    'Botones de madera 4 agujeros, 15 mm',
    '<dl><dt>Cantidad</dt><dd>3 unidades</dd><dt>Color/superficie</dt><dd>plateado</dd><dt>Diámetro (mm):</dt><dd>15</dd></dl>',
  )
  assert.equal(n.quantity, 3)
  assert.equal(n.width, 15)
  assert.equal(n.color, 'Plateado')
  assert.deepEqual(n.details, { type: '4 agujeros', material: 'madera' })
})

test('elastic by its labels: metres and millimetres', () => {
  const n = named(
    'Cinta elástica con ojetes, 15mm, negro, 1m',
    '<dl><dt>Cantidad</dt><dd>1 m</dd><dt>Ancho (mm):</dt><dd>15</dd><dt>Longitud (m):</dt><dd>1</dd></dl>',
  )
  assert.equal(n.meters, 1)
  assert.equal(n.width, 15)
  assert.equal(n.quantity, null)
})

test('zippers: closed ones by length, by the metre without pieces', () => {
  const z = named('Reißverschluss teilbar 60 cm')
  assert.equal(z.format, 'finished')
  assert.equal(z.length, 60)
  assert.equal(z.details.type, 'separable')
  assert.equal(
    named('Reißverschluss nicht teilbar 20 cm').details.type,
    undefined,
  )
  const m = named('Cierre por metro, 5 m')
  assert.equal(m.format, 'continuous')
  assert.equal(m.meters, 5)
})

test('thread keeps the metres of the spool, and a price of 0 is no price', () => {
  const t = extractNotion(
    '<meta property="product:price:amount" content="0"><h1>Hilo de coser poliéster 200 m</h1>',
    'https://www.tienda.com/hilo',
  )
  assert.equal(t.format, 'one')
  assert.deepEqual(t.details, { type: 'poliéster', spoolMeters: '200' })
  assert.equal(t.price, null)
})

test('what is read can be saved as it is', () => {
  for (const name of [
    'Cremallera invisible 40 cm',
    'Botón 15 mm',
    'Ballena por metro 7 mm',
    'Hilo 500 m',
    'Bies 20 mm 25 m',
    'Etiqueta de cuero',
  ]) {
    const saved = validateNotionInput(named(name))
    assert.ok(saved.ok, `${name}: ${saved.ok ? '' : saved.error}`)
  }
})
