// Calls to the server's /api/fabrics.
import { collectionApi } from '../../lib/api.ts'
import type { Fabric, FabricInput } from './types.ts'

export { fileUrl, toInput } from '../../lib/api.ts'

const fabrics = collectionApi<Fabric, FabricInput>('/api/fabrics')
export const listFabrics = fabrics.list
export const getFabric = fabrics.get
export const createFabric = fabrics.create
export const updateFabric = fabrics.update
export const deleteFabric = fabrics.remove
