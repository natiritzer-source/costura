// How many meters a fabric has: what it had when it was loaded, plus and minus
// its log (CO-42). What projects used is subtracted elsewhere (usage.ts), so
// fixing a project fixes what is left too. Pure functions, tested.
import type { Fabric, MeterEntry, Scrap } from './types.ts'

type Stocked = Pick<Fabric, 'meters' | 'log'>

const round = (n: number) => Math.round(n * 100) / 100

// Null when nothing is known: no meters and no log.
export function stockMeters(f: Stocked): number | null {
  if (f.meters === null && f.log.length === 0) return null
  return round(
    f.log.reduce(
      (sum, e) => sum + (e.kind === 'added' ? e.meters : -e.meters),
      f.meters ?? 0,
    ),
  )
}

export const SCRAP_LABELS: Record<Scrap, string> = {
  small: 'Retazo chico',
  medium: 'Retazo mediano',
  large: 'Retazo grande',
}

// Newest first; the same day keeps the order they were written.
export const sortedLog = (log: MeterEntry[]) =>
  log
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.date.localeCompare(a.e.date) || b.i - a.i)
    .map(({ e }) => e)
