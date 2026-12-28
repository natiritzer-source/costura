// Reads a store's product page and fills what it can of a filament spool
// (CO-75). Pure functions: no network here (see read-page.ts). Uses the same
// sources as fabric-page.ts. Material ids match
// apps/server/src/filaments/model.ts.
import {
  clean,
  find,
  imageOf,
  jsonLdProduct,
  labelled,
  metaContent,
  priceOf,
  storeOf,
  textLines,
  type Json,
} from './fabric-page.ts'
import type { Material } from '../filaments/model.ts'

export type ImportedFilament = {
  name: string
  brand: string
  store: string
  storeUrl: string
  price: number | null
  imageUrl: string
  material: Material | null
  color: string
  diameter: number | null
  netGrams: number | null
}

// The most particular first: «PLA Silk» is silk, not plain PLA.
const MATERIALS: [Material, RegExp][] = [
  ['carbon', /\b(?:cf|carbon(?:o)?|fibra de carbono|carbon fiber)\b/i],
  ['wood', /\b(?:wood|madera|holz)\b/i],
  ['silk', /\b(?:silk|seda|seide)\b/i],
  ['plaPlus', /\bpla\s*(?:\+|plus\b|pro\b)/i],
  ['tpu', /\b(?:tpu|tpe|flex(?:ible)?)\b/i],
  ['petg', /\bpet-?g\b/i],
  ['asa', /\basa\b/i],
  ['abs', /\babs\b/i],
  ['nylon', /\b(?:nylon|pa6|pa12|pa-cf|polyamid[ea]?|poliamida)\b/i],
  ['pc', /\b(?:pc|polycarbonate|policarbonato)\b/i],
  ['pla', /\bpla\b/i],
]

const LABELS = {
  color: ['color', 'colour', 'farbe', 'couleur', 'color del filamento'],
  material: ['material', 'tipo de filamento', 'filament type', 'type'],
  weight: [
    'peso neto',
    'net weight',
    'peso',
    'weight',
    'gewicht',
    'nettogewicht',
  ],
  diameter: ['diámetro', 'diametro', 'diameter', 'durchmesser'],
}

function materialOf(texts: string[]): Material | null {
  for (const text of texts)
    for (const [id, re] of MATERIALS) if (re.test(text)) return id
  return null
}

function diameterOf(texts: string[]): number | null {
  for (const text of texts) {
    const m = /\b(1[.,]75|2[.,]85|3[.,]00?)\s*mm\b/i.exec(text)
    if (m) {
      const n = Number(m[1].replace(',', '.'))
      return n === 3 ? 2.85 : n
    }
  }
  return null
}

// «1 kg», «1kg», «750 g», «0,5 kg»: grams of filament, 100 g to 10 kg.
function gramsOf(texts: string[]): number | null {
  for (const text of texts) {
    for (const m of text.matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr)\b/gi)) {
      const n = Number(m[1].replace(',', '.'))
      const g = m[2].toLowerCase() === 'kg' ? n * 1000 : n
      if (g >= 100 && g <= 10_000) return Math.round(g)
    }
  }
  return null
}

export function brandOf(product: Json | null, html: string): string {
  const b = product?.brand
  const name =
    typeof b === 'string'
      ? b
      : Array.isArray(b)
        ? (b[0] as Json)?.name
        : (b as Json | undefined)?.name
  return (
    clean(name) ||
    metaContent(html, 'product:brand') ||
    metaContent(html, 'og:brand')
  ).slice(0, 60)
}

export function extractFilament(
  html: string,
  pageUrl: string,
): ImportedFilament {
  const product = jsonLdProduct(html)
  const description =
    clean(product?.description) || metaContent(html, 'og:description')
  const lines = textLines(
    html,
    clean(product?.description).replace(/<[^>]+>/g, ' '),
  )
  const map = labelled(lines)
  const h1 = clean(
    /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]?.replace(/<[^>]+>/g, ' '),
  )
  const title = clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1])
  const name =
    clean(product?.name) || metaContent(html, 'og:title') || h1 || title
  const color = clean(product?.color) || find(map, LABELS.color)
  return {
    name: name.slice(0, 80),
    brand: brandOf(product, html),
    store: storeOf(html, pageUrl).slice(0, 120),
    storeUrl: pageUrl,
    price: priceOf(product, html),
    imageUrl: imageOf(product, html, pageUrl),
    material: materialOf([find(map, LABELS.material), name, description]),
    color: color.slice(0, 60),
    diameter: diameterOf([
      find(map, LABELS.diameter),
      name,
      description,
      ...lines,
    ]),
    netGrams: gramsOf([find(map, LABELS.weight), name, description]),
  }
}
