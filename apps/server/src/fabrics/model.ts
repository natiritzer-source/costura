// A fabric in the user's stash. The web app keeps a copy of these types in
// apps/web/src/features/fabrics/types.ts: change both together.
export type Source = 'suggested' | 'mine'
export type Ease = 'easy' | 'medium' | 'hard'
export type Suggestable<T> = { value: T; source: Source }
export type Weight = 'light' | 'medium' | 'heavy'
// Ids of two files in DATA_DIR/files: the photo and its small version for lists.
export type Photo = { full: string; thumb: string }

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
  name: string
  photos: Photo[]
  weight: Weight | null
  gsm: number | null
  archived: boolean
  createdAt: string
  updatedAt: string
}

export type FabricInput = Omit<Fabric, 'id' | 'createdAt' | 'updatedAt'>

// Fields added after the first version, for fabrics saved before them.
export const FABRIC_DEFAULTS = {
  name: '',
  photos: [],
  weight: null,
  gsm: null,
  archived: false,
} satisfies Partial<Fabric>
