// What any product page gives, read once for yarns and notions (CO-101). Pure
// functions: no network here (see read-page.ts).
import {
  clean,
  colorOf,
  find,
  imageOf,
  jsonLdProduct,
  labelled,
  metaContent,
  priceOf,
  storeOf,
  textLines,
} from './fabric-page.ts'
import { brandOf } from './filament-page.ts'

export type ImportedProduct = {
  name: string
  color: string
  store: string
  storeUrl: string
  price: number | null
  imageUrl: string
}

const COLOR_LABELS = [
  'color',
  'colour',
  'farbe',
  'farbton',
  'couleur',
  'color/superficie',
  'farbe/oberfläche',
  'colour/surface',
]

export function readProduct(html: string, pageUrl: string) {
  const ld = jsonLdProduct(html)
  const about = clean(ld?.description).replace(/<[^>]+>/g, ' ')
  const lines = textLines(html, about)
  const map = labelled(lines)
  const h1 = clean(
    /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]?.replace(/<[^>]+>/g, ' '),
  )
  const title = clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1])
  const shared = metaContent(html, 'og:title')
  const product: ImportedProduct = {
    name: (clean(ld?.name) || shared || h1 || title).slice(0, 80),
    // Without the shop's number: «0082 plateado».
    color: colorOf(
      (clean(ld?.color) || find(map, COLOR_LABELS)).replace(/^\d+\s+/, ''),
    ).slice(0, 60),
    store: storeOf(html, pageUrl).slice(0, 120),
    storeUrl: pageUrl,
    // Shops that ask to sign in show 0.
    price: priceOf(ld, html) || null,
    imageUrl: imageOf(ld, html, pageUrl),
  }
  return {
    product,
    brand: brandOf(ld, html),
    description: about || metaContent(html, 'og:description'),
    // Where a shop writes the size and the amount: «…, 15mm, negro, 1m».
    titles: [clean(ld?.name), shared, h1].filter(Boolean),
    lines,
    map,
  }
}

// The value of the first label that matches, e.g. «Empfohlene Nadeln».
export function valueOf(
  map: Map<string, string>,
  label: RegExp,
  value: RegExp = /./,
): string {
  for (const [k, v] of map) if (label.test(k) && value.test(v)) return v
  return ''
}

export const toNumber = (s: string) => Number(s.replace(',', '.'))
