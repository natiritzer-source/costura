// Yarns live in the lanas table of DATA_DIR/costura.sqlite (once lanas.json).
import { createCollectionStore } from '../store/collection.ts'
import { YARN_DEFAULTS, type Yarn } from './model.ts'

export const createYarnStore = (dir: string) =>
  createCollectionStore<Yarn>(dir, 'lanas.json', 'yarns', YARN_DEFAULTS)

export type YarnStore = ReturnType<typeof createYarnStore>
