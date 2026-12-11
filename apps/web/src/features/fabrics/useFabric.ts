import { useItem } from '../../lib/useItem.ts'
import { getFabric } from './api.ts'

export const useFabric = (id: string | undefined) => useItem(getFabric, id)
