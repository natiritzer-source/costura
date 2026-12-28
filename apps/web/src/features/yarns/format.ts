// How a yarn reads on cards and pages, what is left, and the −/+ buttons.
import { toInput } from '../../lib/api.ts'
import { fiberLabel, findThickness } from './catalog.ts'
import type { Yarn, YarnInput } from './types.ts'

export const num = (n: number) =>
  n.toLocaleString('es', { maximumFractionDigits: 2 })

export const yarnTitle = (y: Pick<Yarn, 'name' | 'brand' | 'color'>) =>
  y.name.trim() || [y.brand || 'Lana', y.color].filter(Boolean).join(' · ')

type Stock = Pick<Yarn, 'balls' | 'looseGrams' | 'ballGrams' | 'ballMeters'>

// A started ball that cannot be turned into meters: grams per ball is missing.
export const looseUncounted = (y: Stock) =>
  Boolean(y.looseGrams && y.ballMeters && !y.ballGrams)

// Grams left: whole balls plus the started one. Null when it cannot be known.
export function gramsLeft(
  y: Pick<Yarn, 'balls' | 'looseGrams' | 'ballGrams'>,
): number | null {
  if (y.balls && !y.ballGrams) return null
  if (y.balls === null && y.looseGrams === null) return null
  return (y.balls ?? 0) * (y.ballGrams ?? 0) + (y.looseGrams ?? 0)
}

// Meters left, or null when the label data or the amount is missing.
export function metersLeft(y: Stock): number | null {
  if (!y.ballMeters) return null
  const loose =
    y.looseGrams !== null && y.ballGrams ? y.looseGrams / y.ballGrams : null
  if (y.balls === null && loose === null) return null
  return Math.round(((y.balls ?? 0) + (loose ?? 0)) * y.ballMeters)
}

// «3 ovillos + 20 g».
export function stockText(y: Pick<Yarn, 'balls' | 'looseGrams'>): string {
  const loose = y.looseGrams ? `${num(y.looseGrams)} g` : ''
  const balls =
    y.balls === null || (y.balls === 0 && loose)
      ? ''
      : `${num(y.balls)} ${y.balls === 1 ? 'ovillo' : 'ovillos'}`
  return [balls, loose].filter(Boolean).join(' + ')
}

export const thicknessText = (value: number | null) => {
  const t = findThickness(value)
  return t ? `${t.value} · ${t.label}` : ''
}

export const compositionText = (composition: Yarn['composition']) =>
  composition
    .map((c) => `${num(c.percent)} % ${fiberLabel(c.fiber).toLowerCase()}`)
    .join(' · ')

// «22 puntos × 30 vueltas».
export const gaugeText = (stitches: number | null, rows: number | null) =>
  [
    stitches === null ? '' : `${num(stitches)} puntos`,
    rows === null ? '' : `${num(rows)} vueltas`,
  ]
    .filter(Boolean)
    .join(' × ')

// One whole ball more (+1) or less (-1); null when it cannot move.
export function stepBalls(y: Yarn, dir: 1 | -1): YarnInput | null {
  const next = (y.balls ?? 0) + dir
  return next < 0 ? null : { ...toInput(y), balls: next }
}
