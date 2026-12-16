// Tasks and purchases of no project (CO-37), and calls to /api/loose. Copy of the
// type in apps/server/src/loose/model.ts: change both together.
import { collectionApi } from '../../lib/api.ts'
import type { Purchase } from '../projects/types.ts'

export type LooseItem = Omit<Purchase, 'id'> & {
  id: string
  list: 'task' | 'purchase'
  createdAt: string
  updatedAt: string
}
export type LooseInput = Omit<LooseItem, 'id' | 'createdAt' | 'updatedAt'>

const api = collectionApi<LooseItem, LooseInput>('/api/loose')
export const listLoose = api.list
export const createLoose = api.create
export const updateLoose = api.update
export const deleteLoose = api.remove
