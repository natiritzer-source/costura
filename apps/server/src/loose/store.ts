// Loose tasks and purchases live in the sueltas table of DATA_DIR/costura.sqlite (once sueltas.json).
import { createCollectionStore } from '../store/collection.ts'
import type { LooseItem } from './model.ts'

export const createLooseStore = (dir: string) =>
  createCollectionStore<LooseItem>(dir, 'sueltas.json', 'items', { url: '' })

export type LooseStore = ReturnType<typeof createLooseStore>
