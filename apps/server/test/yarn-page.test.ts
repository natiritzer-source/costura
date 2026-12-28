import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractYarn } from '../src/import/yarn-page.ts'

const row = (label: string, value: string) =>
  `<tr><th>${label}</th><td>${value}</td></tr>`
const page = (name: string, rows: string, extra = '') =>
  `<html><head><meta property="og:title" content="${name}"></head><body><h1>${name}</h1>${extra}<table>${rows}</table></body></html>`

test('an English table gives the whole label', () => {
  const y = extractYarn(
    page(
      'Paintbox Yarns Simply DK',
      row('Brand', 'Paintbox Yarns') +
        row('Blend', '100% Acrylic') +
        row('Yarn Weight', 'DK') +
        row('Net Weight', '100g (3.53oz)') +
        row('Tension', '22 stitches, 30 rows to 10cm/4"') +
        row('Recommended Crochet Hook', '4.00mm (F)') +
        row('Care Instructions', 'Do Not Bleach, Machine Wash 30°C') +
        row('Recommended Needles', '4.00mm (US 6)'),
    ),
    'https://www.lovecrafts.com/en-gb/products/simply-dk',
  )
  assert.equal(y.name, 'Paintbox Yarns Simply DK')
  assert.equal(y.brand, 'Paintbox Yarns')
  assert.equal(y.store, 'Lovecrafts')
  assert.deepEqual(y.composition, [{ fiber: 'acrílico', percent: 100 }])
  assert.equal(y.thickness, 3)
  assert.equal(y.ballGrams, 100)
  assert.equal(y.needles, '4')
  assert.equal(y.hook, '4')
  assert.equal(y.gaugeStitches, 22)
  assert.equal(y.gaugeRows, 30)
  assert.equal(y.wash, 'machine')
  assert.equal(y.care, 'Lavar a 30 °C. No usar lejía.')
})

test('a German table with doubled colons, as Hobbii writes it', () => {
  const y = extractYarn(
    page(
      'Friends Cotton 8/4',
      row('Hersteller:', 'Friends') +
        row('Zusammensetzung:', '100% Baumwolle') +
        row('Gewicht:', '50 g') +
        row('Garnstärke:', 'Super Fine') +
        row('Empfohlene Nadeln:', '2.5 - 3 mm') +
        row('Empfohlene Häkelnadel:', '3 - 3.5 mm') +
        row('Pflegehinweise:', 'Maschinenwaschbar bei 40ºC'),
    ),
    'https://hobbii.de/products/friends-cotton',
  )
  assert.equal(y.brand, 'Friends')
  assert.deepEqual(y.composition, [{ fiber: 'algodón', percent: 100 }])
  assert.equal(y.ballGrams, 50)
  assert.equal(y.thickness, 1)
  assert.equal(y.needles, '2,5–3')
  assert.equal(y.hook, '3–3,5')
  assert.equal(y.care, 'Lavar a 40 °C.')
  assert.equal(y.wash, 'machine')
})

test('one fibre a line is one composition, and merino is not plain wool', () => {
  const y = extractYarn(
    '<h1>Merino Seta, 50 g</h1><p>90% Extrafine Merino Wool</p><p>10% Silk</p><p>30% descuento en seda</p><p>Knitting needles: 4–4.5 mm | US 6–7</p>',
    'https://www.ottobredesign.com/es/products/merino-seta-50-g',
  )
  assert.deepEqual(y.composition, [
    { fiber: 'merino', percent: 90 },
    { fiber: 'seda', percent: 10 },
  ])
  assert.equal(y.ballGrams, 50)
  assert.equal(y.needles, '4–4,5')
})

test('what is not clear stays empty', () => {
  const y = extractYarn(
    page(
      'Lana Sport suave',
      row('Tension', '18-22 stitches to 4"') +
        row('Recommended Needles', 'US 7 (4.5mm) - US 9 (5.5mm)'),
    ),
    'https://tienda.com.ar/lana',
  )
  assert.equal(y.gaugeStitches, null)
  assert.equal(y.gaugeRows, null)
  assert.equal(y.thickness, null)
  assert.equal(y.wash, null)
  assert.equal(y.ballGrams, null)
  assert.equal(y.price, null)
  assert.deepEqual(y.composition, [])
  assert.equal(y.needles, '4,5–5,5')
})
