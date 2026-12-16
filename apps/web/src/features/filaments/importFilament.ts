// Fill a spool from its product link (CO-75): the server reads the page (see
// apps/server/src/import/filament-page.ts, where `ImportedFilament` comes
// from: change both together).
import { request } from '../../lib/api.ts'
import type { Material } from './types.ts'

export type ImportedFilament = {
  name: string
  brand: string
  store: string
  storeUrl: string
  price: number | null
  imageUrl: string
  material: Material | null
  color: string
  diameter: number | null
  netGrams: number | null
}

export const importFilament = (url: string) =>
  request<{ site: string; filament: ImportedFilament }>(
    '/api/import/filament',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    },
  )

// What was found, in words, to say what the button filled.
export function foundText(f: ImportedFilament): string {
  const found = [
    f.name && 'nombre',
    f.brand && 'marca',
    f.material && 'material',
    f.color && 'color',
    f.diameter !== null && 'diámetro',
    f.netGrams !== null && 'peso',
    f.price !== null && 'precio',
  ].filter(Boolean)
  return found.join(', ')
}
