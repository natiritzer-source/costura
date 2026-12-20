// Projects live in the proyectos table of DATA_DIR/costura.sqlite (once proyectos.json).
import { createCollectionStore } from '../store/collection.ts'
import { PROJECT_DEFAULTS, upgradeProject, type Project } from './model.ts'

export const createProjectStore = (dir: string) =>
  createCollectionStore<Project>(
    dir,
    'proyectos.json',
    'projects',
    PROJECT_DEFAULTS,
    upgradeProject,
  )

export type ProjectStore = ReturnType<typeof createProjectStore>
