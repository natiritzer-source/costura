// Something you want to buy (CO-93). Copy of apps/server/src/wishes/model.ts:
// change both together.
import type { Linked } from '../projects/types.ts'

export const WISH_KINDS = ['fabric', 'yarn', 'notion', 'filament'] as const
export type WishKind = (typeof WISH_KINDS)[number]

// `url` is where to buy it and `cover` its picture (from that page or uploaded).
// `quantity` is in the unit of its kind; a wish used by projects takes what
// their rows need instead.
export type Wish = Linked & {
  id: string
  kind: WishKind
  name: string
  bought: boolean
  quantity: number | null
  createdAt: string
  updatedAt: string
}

export type WishInput = Omit<Wish, 'id' | 'createdAt' | 'updatedAt'>
