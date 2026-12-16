// A task or a purchase that belongs to no project (CO-37). The same fields as in
// a project. The web app keeps a copy in apps/web/src/features/shopping/loose.ts:
// change both together.
import type { Purchase } from '../projects/model.ts'

export type LooseItem = Omit<Purchase, 'id'> & {
  id: string
  list: 'task' | 'purchase'
  createdAt: string
  updatedAt: string
}
export type LooseInput = Omit<LooseItem, 'id' | 'createdAt' | 'updatedAt'>
