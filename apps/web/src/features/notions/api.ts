// Calls to the server's /api/notions.
import { collectionApi } from '../../lib/api.ts'
import { useItem } from '../../lib/useItem.ts'
import type { Notion, NotionInput } from './types.ts'

const notions = collectionApi<Notion, NotionInput>('/api/notions')
export const listNotions = notions.list
export const getNotion = notions.get
export const createNotion = notions.create
export const updateNotion = notions.update
export const deleteNotion = notions.remove

export const useNotion = (id: string | undefined) => useItem(getNotion, id)
