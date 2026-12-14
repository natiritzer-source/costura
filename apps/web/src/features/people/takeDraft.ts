// What the measurement form holds while you type, and the take it makes.
import { MEASURE_LABELS } from './measures.ts'
import { currentTake, parseCm } from './takes.ts'
import type { MeasureKey, Take } from './types.ts'

export type TakeDraft = {
  date: string
  values: Partial<Record<MeasureKey, string>>
  custom: { name: string; value: string }[]
}

const text = (n: number) => String(n).replace('.', ',')
const today = () => new Date().toLocaleDateString('sv')

export const emptyDraft = (): TakeDraft => ({
  date: today(),
  values: {},
  custom: [],
})

// Starts from the last take: change only what changed.
export const draftFrom = (last: Take | undefined): TakeDraft => ({
  date: today(),
  values: Object.fromEntries(
    Object.entries(last?.values ?? {}).map(([k, v]) => [k, text(v)]),
  ),
  custom: (last?.custom ?? []).map((c) => ({
    name: c.name,
    value: text(c.value),
  })),
})

// No measures written: take is null.
export function buildTake(
  draft: TakeDraft,
): { take: Take | null } | { error: string } {
  if (!draft.date) return { error: 'Elige la fecha.' }
  const take: Take = {
    id: crypto.randomUUID(),
    date: draft.date,
    values: {},
    custom: [],
  }
  for (const [key, raw] of Object.entries(draft.values) as [
    MeasureKey,
    string,
  ][]) {
    const n = parseCm(raw)
    if (n === null) continue
    if (Number.isNaN(n))
      return {
        error: `${MEASURE_LABELS[key]}: escribe los centímetros, por ejemplo 72,5.`,
      }
    take.values[key] = n
  }
  for (const c of draft.custom) {
    const n = parseCm(c.value)
    if (!c.name.trim() && n === null) continue
    if (!c.name.trim()) return { error: 'Ponle nombre a cada medida propia.' }
    if (n === null || Number.isNaN(n))
      return { error: `${c.name}: escribe los centímetros, por ejemplo 60.` }
    take.custom.push({ name: c.name.trim(), value: n })
  }
  if (!Object.keys(take.values).length && !take.custom.length)
    return { take: null }
  return { take }
}

// The takes after saving the form. Untouched, nothing changes. With the date of
// the last take it corrects that one; with another, it is a new take.
export function saveTake(
  takes: Take[],
  initial: TakeDraft,
  draft: TakeDraft,
): { takes: Take[] } | { error: string } {
  if (JSON.stringify(initial) === JSON.stringify(draft)) return { takes }
  const built = buildTake(draft)
  if ('error' in built) return built
  const last = currentTake(takes)
  if (last?.date !== draft.date)
    return { takes: built.take ? [...takes, built.take] : takes }
  return {
    takes: takes.flatMap((t) =>
      t !== last ? [t] : built.take ? [{ ...built.take, id: t.id }] : [],
    ),
  }
}
