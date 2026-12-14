// A yarn (lana) in the stash; each dye lot is its own yarn. Copy of
// apps/server/src/yarns/model.ts: change both together.
import { COMMON_DEFAULTS, type Common } from '../../components/common.ts'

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

// An empty yarn, to start a form.
export const YARN_DEFAULTS: YarnInput = {
  ...COMMON_DEFAULTS,
  color: '',
  store: '',
  storeUrl: '',
  notes: '',
  brand: '',
  colorNumber: '',
  dyeLot: '',
  thickness: null,
  composition: [],
  ballGrams: null,
  ballMeters: null,
  balls: null,
  looseGrams: null,
  needles: '',
  hook: '',
  gaugeStitches: null,
  gaugeRows: null,
  myStitches: null,
  myRows: null,
  myNeedles: '',
  care: '',
  wash: null,
}
