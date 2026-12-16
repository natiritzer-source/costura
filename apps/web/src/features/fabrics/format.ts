// How a fabric reads in the interface.
import { findType } from './catalog.ts'
import { SCRAP_LABELS, stockMeters } from './stock.ts'
import type { Fabric } from './types.ts'

const number = (n: number) =>
  n.toLocaleString('es', { maximumFractionDigits: 2 })

export function typeLabel(type: string): string {
  const label = findType(type)?.label ?? type.trim()
  return label.charAt(0).toUpperCase() + label.slice(1)
}

// The fabric's own name, or «Tipo · color» when it has none.
export function fabricTitle(
  f: Pick<Fabric, 'type' | 'color'> & { name?: string },
): string {
  if (f.name?.trim()) return f.name.trim()
  return [typeLabel(f.type), f.color.trim()].filter(Boolean).join(' · ')
}

export function compositionText(composition: Fabric['composition']): string {
  return composition.map((c) => `${number(c.percent)}% ${c.fiber}`).join(', ')
}

// What there is: meters with the log, or the size of the scrap; and the width.
export function sizeText(
  f: Pick<Fabric, 'meters' | 'widthCm'> &
    Partial<Pick<Fabric, 'log' | 'scrap'>>,
): string {
  const parts = []
  const meters = stockMeters({ meters: f.meters, log: f.log ?? [] })
  if (f.scrap) parts.push(SCRAP_LABELS[f.scrap])
  else if (meters !== null) parts.push(`${number(meters)} m`)
  if (f.widthCm !== null) parts.push(`${number(f.widthCm)} cm`)
  return parts.join(' × ')
}
