// A fabric in the user's stash. The web app keeps a copy of these types in
// apps/web/src/features/fabrics/types.ts: change both together.
import { COMMON_DEFAULTS, type Common } from '../shared/model.ts'
export type { Photo } from '../shared/model.ts'

export type Source = 'suggested' | 'mine'
export type Ease = 'easy' | 'medium' | 'hard'
export type Suggestable<T> = { value: T; source: Source }
export type Weight = 'light' | 'medium' | 'heavy'

// How it is woven or knitted, apart from its commercial type (CO-41).
export const STRUCTURES = [
  'tafetan',
  'sarga',
  'raso',
  'punto',
  'punto-doble',
  'rib',
  'felpa',
  'jacquard',
  'red',
  'no-tejida',
] as const
export type Structure = (typeof STRUCTURES)[number]
export const PRINTS = [
  'liso',
  'rayas',
  'cuadros',
  'lunares',
  'flores',
  'geometrico',
  'animal',
  'abstracto',
  'infantil',
  'otro',
] as const
export type Print = (typeof PRINTS)[number]
export const DRAPES = ['stiff', 'medium', 'fluid'] as const
export type Drape = (typeof DRAPES)[number]
export const SHEERNESS = ['opaque', 'semi', 'sheer'] as const
export type Sheerness = (typeof SHEERNESS)[number]

// Meters added or used, apart from what projects used (CO-42).
export type MeterEntry = {
  id: string
  date: string // AAAA-MM-DD
  kind: 'added' | 'used'
  meters: number
  note: string
}
export const SCRAPS = ['small', 'medium', 'large'] as const
export type Scrap = (typeof SCRAPS)[number]

export type Fabric = Common & {
  id: string
  type: string
  composition: { fiber: string; percent: number }[]
  meters: number | null
  widthCm: number | null
  ease: Suggestable<Ease> | null
  care: Suggestable<string> | null
  shrinkage: Suggestable<string> | null
  measuredShrinkage: number | null
  weight: Weight | null
  gsm: number | null
  structure: Structure | null
  print: Print | null
  stretchPercent: number | null // 0 = it does not stretch
  drape: Drape | null
  sheerness: Sheerness | null
  log: MeterEntry[]
  // A piece too small to count in meters; `meters` is kept for «volver a metros».
  scrap: Scrap | null
  // In the wish list: not bought yet (CO-43).
  wish: boolean
  createdAt: string
  updatedAt: string
}

export type FabricInput = Omit<Fabric, 'id' | 'createdAt' | 'updatedAt'>

// Fields added after the first version, for fabrics saved before them.
export const FABRIC_DEFAULTS = {
  ...COMMON_DEFAULTS,
  weight: null,
  gsm: null,
  structure: null,
  print: null,
  stretchPercent: null,
  drape: null,
  sheerness: null,
  log: [],
  scrap: null,
  wish: false,
} satisfies Partial<Fabric>
