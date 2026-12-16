// Form state and detail rows for the fields every section shares.
import type { Common } from './common.ts'
import { formatPrice } from './format.ts'

export type CommonValues = Pick<
  Common,
  'price' | 'purchasedAt' | 'location' | 'tags'
>
// What the form keeps while typing: the price as text.
export type CommonDraft = {
  price: string
  purchasedAt: string
  location: string
  tags: string[]
}

export const toDraft = (c?: Partial<CommonValues>): CommonDraft => ({
  price: c?.price == null ? '' : String(c.price).replace('.', ','),
  purchasedAt: c?.purchasedAt ?? '',
  location: c?.location ?? '',
  tags: c?.tags ?? [],
})

// A price typed as «1.200,50»: null when empty, NaN when not a valid price.
export function parsePrice(text: string): number | null {
  const raw = text.trim().replace(/\./g, '').replace(',', '.')
  const price = raw === '' ? null : Number(raw)
  return price !== null && price < 0 ? NaN : price
}

// null when the price is not a number.
export function fromDraft(d: CommonDraft): CommonValues | null {
  const price = parsePrice(d.price)
  if (price !== null && Number.isNaN(price)) return null
  return {
    price,
    purchasedAt: d.purchasedAt,
    location: d.location.trim(),
    tags: d.tags,
  }
}

// Rows for the detail page; returns only the ones with data.
export function commonFacts(
  c: CommonValues,
  priceLabel = 'Precio',
): [string, string][] {
  const rows: [string, string][] = []
  if (c.price !== null) rows.push([priceLabel, formatPrice(c.price)])
  if (c.purchasedAt)
    rows.push([
      'Fecha de compra',
      new Date(`${c.purchasedAt}T12:00`).toLocaleDateString('es', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    ])
  if (c.location) rows.push(['Dónde lo guardas', c.location])
  if (c.tags.length) rows.push(['Etiquetas', c.tags.join(' · ')])
  return rows
}
