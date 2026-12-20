// Task templates live in the plantillas table of DATA_DIR/costura.sqlite (once plantillas.json).
import { createCollectionStore } from '../store/collection.ts'
import type { TaskTemplate } from './model.ts'

export const createTemplateStore = (dir: string) =>
  createCollectionStore<TaskTemplate>(dir, 'plantillas.json', 'templates', {})

export type TemplateStore = ReturnType<typeof createTemplateStore>
