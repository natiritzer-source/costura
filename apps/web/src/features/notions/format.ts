// How a notion reads on cards and pages, and the −/+ buttons.
import { toInput } from '../../lib/api.ts'
import { categoryLabel, fieldsFor, PAIRS, type MeasureKey } from './catalog.ts'
import {
  FULLNESS,
  type Fullness,
  type Notion,
  type NotionInput,
} from './types.ts'

export const FULLNESS_LABELS: Record<Fullness, string> = {
  full: 'Lleno',
  most: 'Más de la mitad',
  half: 'La mitad',
  little: 'Poco',
  empty: 'Vacío',
}

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 2 })

export function notionTitle(
  n: Pick<Notion, 'name' | 'category' | 'color' | 'details'>,
): string {
  if (n.name.trim()) return n.name.trim()
  const type = n.details.type ? ` ${n.details.type}` : ''
  return `${categoryLabel(n.category)}${type}${n.color ? ` · ${n.color}` : ''}`
}

function part(n: Notion, key: MeasureKey, unit: string): string | null {
  if (key === 'fullness') return n.fullness ? FULLNESS_LABELS[n.fullness] : null
  const value = n[key]
  if (value === null) return null
  if (key === 'quantity') {
    if (n.category === 'thread')
      return `${num(value)} ${value === 1 ? 'carretel' : 'carreteles'}`
    if (n.details.unit === PAIRS)
      return `${num(value)} ${value === 1 ? 'par' : 'pares'}`
  }
  return `${num(value)} ${unit}`
}

const parts = (n: Notion) =>
  fieldsFor(n.category, n.format).measures.map((m) => part(n, m.key, m.unit))

// «6 u · 15 mm», «2,5 m · 25 mm», «La mitad».
export const amountText = (n: Notion) => parts(n).filter(Boolean).join(' · ')

// The main amount only, for the card badge. Null when it is not known.
export const amountBadge = (n: Notion) => parts(n)[0]

const STEP: Partial<Record<MeasureKey, number>> = { quantity: 1, meters: 0.5 }

// The notion with its main amount one step up (+1) or down (-1); null when it
// cannot move (already at zero or empty, or nothing to count).
export function step(n: Notion, dir: 1 | -1): NotionInput | null {
  const input = toInput(n)
  const main = fieldsFor(n.category, n.format).measures[0].key
  if (main === 'fullness') {
    // FULLNESS goes from full to empty: «more» is one place to the left.
    // Unknown: «+» means just bought (full); «−» cannot go anywhere.
    if (!n.fullness) return dir > 0 ? { ...input, fullness: 'full' } : null
    const at = FULLNESS.indexOf(n.fullness)
    const next = at - dir
    if (next < 0 || next >= FULLNESS.length) return null
    return { ...input, fullness: FULLNESS[next] }
  }
  const size = STEP[main] ?? 1
  const current = n[main]
  if (current === null) return dir > 0 ? { ...input, [main]: size } : null
  const next = Math.round((current + dir * size) * 100) / 100
  return next < 0 ? null : { ...input, [main]: next }
}

// The notion as it is after projects used `used` of its main amount (units or
// meters); a spool tracked by fullness is not counted.
export function withUsed(n: Notion, used: number): Notion {
  const main = fieldsFor(n.category, n.format).measures[0].key
  if (!used || main === 'fullness' || n[main] === null) return n
  return { ...n, [main]: Math.max(0, Math.round((n[main] - used) * 100) / 100) }
}

export const mainUnit = (n: Notion) =>
  fieldsFor(n.category, n.format).measures[0]
