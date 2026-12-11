// A fabric in the user's stash. The web app keeps a copy of these types in
// apps/web/src/features/fabrics/types.ts: change both together.
import { COMMON_DEFAULTS, type Common } from '../shared/model.ts'
export type { Photo } from '../shared/model.ts'

export type Source = 'suggested' | 'mine'
export type Ease = 'easy' | 'medium' | 'hard'
export type Suggestable<T> = { value: T; source: Source }
export type Weight = 'light' | 'medium' | 'heavy'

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
  createdAt: string
  updatedAt: string
}

export type FabricInput = Omit<Fabric, 'id' | 'createdAt' | 'updatedAt'>

// Fields added after the first version, for fabrics saved before them.
export const FABRIC_DEFAULTS = {
  ...COMMON_DEFAULTS,
  weight: null,
  gsm: null,
} satisfies Partial<Fabric>
