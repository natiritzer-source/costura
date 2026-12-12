// Projects live in DATA_DIR/proyectos.json.
import { createCollectionStore } from '../store/collection.ts'
import { PROJECT_DEFAULTS, type Project } from './model.ts'

export const createProjectStore = (dir: string) =>
  createCollectionStore<Project>(
    dir,
    'proyectos.json',
    'projects',
    PROJECT_DEFAULTS,
  )

export type ProjectStore = ReturnType<typeof createProjectStore>
