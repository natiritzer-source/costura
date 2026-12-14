// Fields every stash item has (fabrics, notions, yarns). The web app keeps a copy in
// apps/web/src/components/common.ts: change both together.

// Ids of two files in DATA_DIR/files: the photo and its small version for lists.
// `original` is the whole photo, when `full` was cropped from it.
export type Photo = { full: string; thumb: string; original?: string }

export type Common = {
  name: string
  color: string
  store: string
  storeUrl: string
  notes: string
  photos: Photo[]
  archived: boolean
  price: number | null
  purchasedAt: string // AAAA-MM-DD or ''
  location: string // where it is kept, e.g. «Caja azul»
  tags: string[]
}

export const COMMON_DEFAULTS = {
  name: '',
  photos: [],
  archived: false,
  price: null,
  purchasedAt: '',
  location: '',
  tags: [],
} satisfies Partial<Common>
