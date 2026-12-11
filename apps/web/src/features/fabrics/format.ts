// How a fabric reads in the interface.
import { findType } from './catalog.ts'
import type { Fabric } from './types.ts'

const number = (n: number) =>
  n.toLocaleString('es', { maximumFractionDigits: 2 })

export function typeLabel(type: string): string {
  const label = findType(type)?.label ?? type.trim()
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function fabricTitle(f: Pick<Fabric, 'type' | 'color'>): string {
  return [typeLabel(f.type), f.color.trim()].filter(Boolean).join(' · ')
}

export function compositionText(composition: Fabric['composition']): string {
  return composition.map((c) => `${number(c.percent)}% ${c.fiber}`).join(', ')
}

export function sizeText(f: Pick<Fabric, 'meters' | 'widthCm'>): string {
  const parts = []
  if (f.meters !== null) parts.push(`${number(f.meters)} m`)
  if (f.widthCm !== null) parts.push(`${number(f.widthCm)} cm`)
  return parts.join(' × ')
}
