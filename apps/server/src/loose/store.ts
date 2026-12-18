// Loose tasks and purchases live in DATA_DIR/sueltas.json.
import { createCollectionStore } from '../store/collection.ts'
import type { LooseItem } from './model.ts'

export const createLooseStore = (dir: string) =>
  createCollectionStore<LooseItem>(dir, 'sueltas.json', 'items', { url: '' })

export type LooseStore = ReturnType<typeof createLooseStore>
