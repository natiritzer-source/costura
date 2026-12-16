// How much filament is left: what the spool had when it was loaded, plus and
// minus its log. Pure functions, tested.
import { materialLabel } from './catalog.ts'
import type { Filament, GramEntry } from './types.ts'

type Stocked = Pick<Filament, 'grams' | 'log'>

// Below this, the spool is about to run out.
export const LOW_GRAMS = 100

const round = (n: number) => Math.round(n * 10) / 10

// Null when nothing is known: no grams and no log.
export function gramsLeft(f: Stocked): number | null {
  if (f.grams === null && f.log.length === 0) return null
  return round(
    f.log.reduce(
      (sum, e) => sum + (e.kind === 'added' ? e.grams : -e.grams),
      f.grams ?? 0,
    ),
  )
}

export const isLow = (f: Stocked) => {
  const left = gramsLeft(f)
  return left !== null && left < LOW_GRAMS
}

// The share of a new spool that is left, 0 to 1, for the bar.
export function fullness(f: Stocked & Pick<Filament, 'netGrams'>) {
  const left = gramsLeft(f)
  if (left === null || !f.netGrams) return null
  return Math.min(1, Math.max(0, left / f.netGrams))
}

// The entry that brings the spool to what the scale says, with the empty spool
// taken off. Null when it cannot be worked out or nothing changed.
export function weighEntry(
  f: Stocked & Pick<Filament, 'spoolGrams'>,
  scaleGrams: number,
  date: string,
): Omit<GramEntry, 'id'> | null {
  const left = gramsLeft(f)
  if (f.spoolGrams === null || left === null) return null
  const now = round(Math.max(0, scaleGrams - f.spoolGrams))
  const diff = round(left - now)
  if (diff === 0) return null
  return {
    date,
    kind: diff > 0 ? 'used' : 'added',
    grams: Math.abs(diff),
    note: `Pesada: ${scaleGrams} g en la balanza`,
  }
}

// Newest first; the same day keeps the order they were written.
export const sortedLog = (log: GramEntry[]) =>
  log
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.date.localeCompare(a.e.date) || b.i - a.i)
    .map(({ e }) => e)

// Kilos left of each material, most first; archived spools left out.
export function totalsByMaterial(
  filaments: Pick<Filament, 'material' | 'grams' | 'log' | 'archived'>[],
): { label: string; grams: number; spools: number }[] {
  const totals = new Map<string, { grams: number; spools: number }>()
  for (const f of filaments) {
    if (f.archived) continue
    const label = materialLabel(f.material) || 'Sin material'
    const t = totals.get(label) ?? { grams: 0, spools: 0 }
    t.grams += gramsLeft(f) ?? 0
    t.spools += 1
    totals.set(label, t)
  }
  return [...totals]
    .map(([label, t]) => ({ label, grams: round(t.grams), spools: t.spools }))
    .sort((a, b) => b.grams - a.grams || a.label.localeCompare(b.label, 'es'))
}
