// How a filament reads on cards and pages.
import { materialLabel } from './catalog.ts'
import type { Filament } from './types.ts'

export const num = (n: number) =>
  n.toLocaleString('es', { maximumFractionDigits: 1 })

// «820 g», or «1,2 kg» from a kilo up.
export const weightText = (grams: number) =>
  grams >= 1000 ? `${num(grams / 1000)} kg` : `${num(grams)} g`

export const filamentTitle = (
  f: Pick<Filament, 'name' | 'brand' | 'material' | 'color'>,
) =>
  f.name.trim() ||
  [materialLabel(f.material) || f.brand || 'Filamento', f.color]
    .filter(Boolean)
    .join(' · ')

export const diameterText = (d: number | null) =>
  d === null ? '' : `${d.toLocaleString('es')} mm`
