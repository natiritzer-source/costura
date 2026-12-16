// A fabric from the quick form (CO-43): name or type, length and width. The rest
// starts empty, or as a suggestion, and is filled in later.
import { suggest } from './suggest.ts'
import { FABRIC_DEFAULTS, type FabricInput } from './types.ts'

export type Quick = {
  name: string
  type: string
  meters: number | null
  widthCm: number | null
  wish: boolean
}

export function quickFabric(q: Quick): FabricInput {
  const s = suggest({ type: q.type, composition: [] })
  return {
    ...FABRIC_DEFAULTS,
    name: q.name.trim(),
    type: q.type,
    composition: [],
    color: '',
    store: '',
    storeUrl: '',
    notes: '',
    meters: q.wish ? null : q.meters,
    widthCm: q.widthCm,
    wish: q.wish,
    ease: s.ease ? { value: s.ease.value, source: 'suggested' } : null,
    care: null,
    shrinkage: null,
    measuredShrinkage: null,
  }
}
