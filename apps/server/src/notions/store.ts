// Notions live in the merceria table of DATA_DIR/costura.sqlite (once merceria.json).
import { createCollectionStore } from '../store/collection.ts'
import { NOTION_DEFAULTS, type Notion } from './model.ts'

export const createNotionStore = (dir: string) =>
  createCollectionStore<Notion>(
    dir,
    'merceria.json',
    'notions',
    NOTION_DEFAULTS,
  )

export type NotionStore = ReturnType<typeof createNotionStore>
