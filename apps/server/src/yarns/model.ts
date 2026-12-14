// A yarn (lana) in the stash; each dye lot is its own yarn. The web app keeps a
// copy in apps/web/src/features/yarns/types.ts: change both together.
import { COMMON_DEFAULTS, type Common } from '../shared/model.ts'

export const WASHES = ['machine', 'hand'] as const
export type Wash = (typeof WASHES)[number]

// `price` is per ball.
export type Yarn = Common & {
  id: string
  brand: string
  colorNumber: string
  dyeLot: string
  thickness: number | null // 0 (lace) to 7 (jumbo), Craft Yarn Council
  composition: { fiber: string; percent: number }[]
  ballGrams: number | null
  ballMeters: number | null
  balls: number | null // whole balls
  looseGrams: number | null // what is left of a started ball
  needles: string // as on the label, in mm: «4–4,5»
  hook: string
  gaugeStitches: number | null // in 10 cm, from the label
  gaugeRows: number | null
  myStitches: number | null // in 10 cm, your own swatch
  myRows: number | null
  myNeedles: string
  care: string
  wash: Wash | null
  createdAt: string
  updatedAt: string
}

export type YarnInput = Omit<Yarn, 'id' | 'createdAt' | 'updatedAt'>

export const YARN_DEFAULTS = COMMON_DEFAULTS satisfies Partial<Yarn>
