// Measuring sessions: which is current and what changed since the one before.
import type { MeasureKey, Take } from './types.ts'

const round = (n: number) => Math.round(n * 10) / 10

// Oldest first; on the same date, in the order they were added.
export const sortedTakes = (takes: Take[]) =>
  takes
    .map((t, i) => [t, i] as const)
    .sort(([a, i], [b, j]) => a.date.localeCompare(b.date) || i - j)
    .map(([t]) => t)

export const currentTake = (takes: Take[]): Take | undefined =>
  sortedTakes(takes).at(-1)

type Change = { value: number; delta: number | null }

// The current values, each with how much it changed since the take before
// (null when there was nothing to compare with).
export function changes(takes: Take[]) {
  const [current, previous] = sortedTakes(takes).reverse()
  const values: Partial<Record<MeasureKey, Change>> = {}
  if (!current) return { values, custom: [] as (Change & { name: string })[] }
  const diff = (value: number, before: number | undefined) =>
    before === undefined ? null : round(value - before)
  for (const [key, value] of Object.entries(current.values) as [
    MeasureKey,
    number,
  ][]) {
    values[key] = { value, delta: diff(value, previous?.values[key]) }
  }
  const custom = current.custom.map((c) => ({
    name: c.name,
    value: c.value,
    delta: diff(
      c.value,
      previous?.custom.find(
        (p) => p.name.toLowerCase() === c.name.toLowerCase(),
      )?.value,
    ),
  }))
  return { values, custom }
}

// «72,5» → 72.5; empty → null; not a measurement → NaN.
export function parseCm(text: string): number | null {
  if (text.trim() === '') return null
  const n = Number(text.trim().replace(',', '.'))
  return n > 0 && n <= 300 ? n : NaN
}

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 1 })
export const cmText = (n: number) => `${num(n)} cm`
export const deltaText = (d: number) =>
  d === 0 ? '=' : d > 0 ? `+${num(d)}` : `−${num(-d)}`

export const longDay = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
