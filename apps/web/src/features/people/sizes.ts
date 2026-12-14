// Clothing sizes by body measurements, in cm: the European standard EN 13402-3
// (letter codes, and the waist and hip that go with each bust or chest). XXS and
// 5XL of waist and hip follow the same steps. The standard has no letters for
// children and no hip for men.
import { currentTake } from './takes.ts'
import type { Person, SizeTable, Take } from './types.ts'

export const LETTERS = [
  'XXS',
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  '3XL',
  '4XL',
  '5XL',
] as const
export type Letter = (typeof LETTERS)[number]
type Key = 'bust' | 'waist' | 'hip'

// Where each size starts; the last number is where 5XL ends.
const TABLES: Record<SizeTable, Partial<Record<Key, number[]>>> = {
  women: {
    bust: [66, 74, 82, 90, 98, 107, 119, 131, 143, 155, 167],
    waist: [50, 58, 66, 74, 82, 91, 103, 115, 127, 139, 151],
    hip: [74, 82, 90, 98, 106, 115, 125, 135, 145, 155, 165],
  },
  men: {
    bust: [70, 78, 86, 94, 102, 110, 118, 129, 141, 154, 166],
    waist: [58, 66, 74, 82, 90, 98, 106, 117, 129, 142, 154],
  },
}

export const TABLE_LABELS: Record<SizeTable, string> = {
  women: 'Mujer',
  men: 'Hombre',
}
const KEYS: Key[] = ['bust', 'waist', 'hip']
export const keyLabel = (key: Key, table: SizeTable) =>
  key === 'bust'
    ? table === 'men'
      ? 'Pecho'
      : 'Busto'
    : key === 'waist'
      ? 'Cintura'
      : 'Cadera'

// On the line between two sizes it is the bigger one: taking in is easier than
// letting out. Null when it is out of the table.
function sizeAt(limits: number[], cm: number): number | null {
  if (cm < limits[0] || cm > limits.at(-1)!) return null
  return Math.min(limits.filter((l) => l <= cm).length, LETTERS.length) - 1
}

export type SizeAdvice = {
  // By bust or chest, and by waist and hip. Null when it was not measured, or
  // is out of the table.
  top: Letter | null
  bottom: Letter | null
  parts: { key: Key; cm: number; size: Letter | null }[]
}

export function adviceFor(
  values: Take['values'],
  table: SizeTable,
): SizeAdvice {
  const parts = KEYS.flatMap((key) => {
    const limits = TABLES[table][key]
    const cm = values[key]
    return limits && cm !== undefined
      ? [{ key, cm, at: sizeAt(limits, cm) }]
      : []
  })
  const biggest = (keys: Key[]) => {
    const some = parts.filter((p) => keys.includes(p.key))
    // One out of the table would make the rest misleading.
    if (!some.length || some.some((p) => p.at === null)) return null
    return LETTERS[Math.max(...some.map((p) => p.at!))]
  }
  return {
    top: biggest(['bust']),
    bottom: biggest(['waist', 'hip']),
    parts: parts.map(({ key, cm, at }) => ({
      key,
      cm,
      size: at === null ? null : LETTERS[at],
    })),
  }
}

// «M», «M arriba, L abajo», «M arriba» or ''.
export function adviceText({ top, bottom }: SizeAdvice): string {
  if (top && top === bottom) return top
  return [top && `${top} arriba`, bottom && `${bottom} abajo`]
    .filter(Boolean)
    .join(', ')
}

// The size to show next to someone's name: by measurements, else by eye.
export function sizeOf(
  person: Person,
): { text: string; byEye: boolean } | null {
  const values = currentTake(person.takes)?.values
  const measured =
    values && person.sizeTable
      ? adviceText(adviceFor(values, person.sizeTable))
      : ''
  if (measured) return { text: measured, byEye: false }
  return person.size ? { text: person.size, byEye: true } : null
}

const ALIASES: Record<string, Letter> = {
  '2XS': 'XXS',
  '2XL': 'XXL',
  XXXL: '3XL',
}

// What a size typed by eye usually measures, if it is one of the letters.
export function usualMeasures(
  size: string,
  table: SizeTable,
): { key: Key; from: number; to: number }[] {
  const text = size.trim().toUpperCase()
  const at = LETTERS.indexOf(ALIASES[text] ?? (text as Letter))
  if (at < 0) return []
  return KEYS.flatMap((key) => {
    const limits = TABLES[table][key]
    return limits ? [{ key, from: limits[at], to: limits[at + 1] }] : []
  })
}
