// Import a fabric from a store link: the server reads the page (see
// apps/server/src/import/fabric-page.ts, where `Imported` comes from: change both together).
import { request } from '../../lib/api.ts'
import { uploadPhoto } from '../../components/photos/upload.ts'
import type { FabricInput, Photo } from './types.ts'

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

const post = (url: string) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url }),
})

export const importFabric = (url: string) =>
  request<{ site: string; fabric: Imported }>('/api/import/fabric', post(url))

// The store's photo, resized and uploaded like one picked by hand.
export async function importPhoto(url: string): Promise<Photo> {
  let res: Response
  try {
    res = await fetch('/api/import/image', post(url))
  } catch {
    throw new Error('No se pudo traer la foto.')
  }
  if (!res.ok) throw new Error('No se pudo traer la foto.')
  const blob = await res.blob()
  return uploadPhoto(new File([blob], 'tela', { type: blob.type }))
}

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
