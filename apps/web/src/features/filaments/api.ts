// Calls to the server's /api/filaments.
import { collectionApi } from '../../lib/api.ts'
import { useItem } from '../../lib/useItem.ts'
import type { Filament, FilamentInput } from './types.ts'

const filaments = collectionApi<Filament, FilamentInput>('/api/filaments')
export const listFilaments = filaments.list
export const getFilament = filaments.get
export const createFilament = filaments.create
export const updateFilament = filaments.update
export const deleteFilament = filaments.remove

export const useFilament = (id: string | undefined) => useItem(getFilament, id)
