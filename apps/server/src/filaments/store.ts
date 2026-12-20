// Filaments live in the filamentos table of DATA_DIR/costura.sqlite (once filamentos.json).
import { createCollectionStore } from '../store/collection.ts'
import { FILAMENT_DEFAULTS, type Filament } from './model.ts'

export const createFilamentStore = (dir: string) =>
  createCollectionStore<Filament>(
    dir,
    'filamentos.json',
    'filaments',
    FILAMENT_DEFAULTS,
  )

export type FilamentStore = ReturnType<typeof createFilamentStore>
