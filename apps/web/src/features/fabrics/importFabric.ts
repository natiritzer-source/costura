// Import a fabric from a store link: the server reads the page (see
// apps/server/src/import/fabric-page.ts, where `Imported` comes from: change both together).
import { readStore } from '../../components/importLink.ts'
import type { FabricInput } from './types.ts'

export type Imported = {
  name: string
  color: string
  store: string
  storeUrl: string
  price: number | null
  imageUrl: string
  type: string
  composition: { fiber: string; percent: number }[]
  widthCm: number | null
  weight: 'light' | 'medium' | 'heavy' | null
  gsm: number | null
  care: string
}

export const importFabric = (url: string) =>
  readStore<{ fabric: Imported }>('fabric', url)

// Only what the page gave: an empty value never overwrites the form.
export function toPrefill(f: Imported): Partial<FabricInput> {
  const p: Partial<FabricInput> = {}
  if (f.name) p.name = f.name
  if (f.color) p.color = f.color
  if (f.store) p.store = f.store
  if (f.storeUrl) p.storeUrl = f.storeUrl
  if (f.price !== null) p.price = f.price
  if (f.type) p.type = f.type
  if (f.composition.length) p.composition = f.composition
  if (f.widthCm !== null) p.widthCm = f.widthCm
  if (f.weight) p.weight = f.weight
  if (f.gsm !== null) p.gsm = f.gsm
  if (f.care) p.care = { value: f.care, source: 'mine' }
  return p
}
