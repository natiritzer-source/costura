// Wishes live in the deseos table of DATA_DIR/costura.sqlite (once deseos.json).
import { createCollectionStore } from '../store/collection.ts'
import type { Wish } from './model.ts'

export const createWishStore = (dir: string) =>
  createCollectionStore<Wish>(dir, 'deseos.json', 'wishes', {})

export type WishStore = ReturnType<typeof createWishStore>
