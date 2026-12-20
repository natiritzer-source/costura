// Collections live in the colecciones table of DATA_DIR/costura.sqlite (once colecciones.json).
import { createCollectionStore } from '../store/collection.ts'
import type { Collection } from './model.ts'

export const createCollectionsStore = (dir: string) =>
  createCollectionStore<Collection>(dir, 'colecciones.json', 'collections', {
    hidden: false,
  })

export type CollectionsStore = ReturnType<typeof createCollectionsStore>
