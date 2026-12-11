// Fabrics live in DATA_DIR/telas.json.
import { createCollectionStore } from '../store/collection.ts'
import { FABRIC_DEFAULTS, type Fabric } from './model.ts'

export const createFabricStore = (dir: string) =>
  createCollectionStore<Fabric>(dir, 'telas.json', 'fabrics', FABRIC_DEFAULTS)

export type FabricStore = ReturnType<typeof createFabricStore>
