// A fabric in the user's stash. The web app keeps a copy of these types in
// apps/web/src/features/fabrics/types.ts: change both together.
export type Source = 'suggested' | 'mine'
export type Ease = 'easy' | 'medium' | 'hard'
export type Suggestable<T> = { value: T; source: Source }

export type Fabric = {
  id: string
  type: string
  composition: { fiber: string; percent: number }[]
  color: string
  store: string
  storeUrl: string
  meters: number | null
  widthCm: number | null
  notes: string
  ease: Suggestable<Ease> | null
  care: Suggestable<string> | null
  shrinkage: Suggestable<string> | null
  measuredShrinkage: number | null
  createdAt: string
  updatedAt: string
}

export type FabricInput = Omit<Fabric, 'id' | 'createdAt' | 'updatedAt'>
