// Calls to the server's /api/yarns.
import { collectionApi } from '../../lib/api.ts'
import { useItem } from '../../lib/useItem.ts'
import type { Yarn, YarnInput } from './types.ts'

const yarns = collectionApi<Yarn, YarnInput>('/api/yarns')
export const listYarns = yarns.list
export const getYarn = yarns.get
export const createYarn = yarns.create
export const updateYarn = yarns.update
export const deleteYarn = yarns.remove

export const useYarn = (id: string | undefined) => useItem(getYarn, id)
