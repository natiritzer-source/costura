// Checks a fabric sent by the browser. Returns a clean FabricInput or a message
// the web app can show as is (Spanish, like the interface).
import {
  common,
  fail,
  number,
  oneOf,
  text,
  validator,
} from '../shared/validate.ts'
import type { Ease, FabricInput, Source, Suggestable, Weight } from './model.ts'

export { FILE_ID } from '../shared/validate.ts'

const EASES: Ease[] = ['easy', 'medium', 'hard']
const SOURCES: Source[] = ['suggested', 'mine']
const WEIGHTS: Weight[] = ['light', 'medium', 'heavy']

function suggestable<T>(
  value: unknown,
  field: string,
  check: (v: unknown) => T,
): Suggestable<T> | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'object') return fail(`${field}: formato inválido.`)
  const v = value as { value?: unknown; source?: unknown }
  if (!SOURCES.includes(v.source as Source))
    return fail(`${field}: origen inválido.`)
  return { value: check(v.value), source: v.source as Source }
}

export const validateFabricInput = validator<FabricInput>((b) => {
  const rawComposition = b.composition ?? []
  if (!Array.isArray(rawComposition)) fail('Composición: formato inválido.')
  if ((rawComposition as unknown[]).length > 8)
    fail('Composición: máximo 8 fibras.')
  const composition = (rawComposition as unknown[]).map((row) => {
    const r = (row ?? {}) as Record<string, unknown>
    return {
      fiber: text(r.fiber, 'Fibra', 40, true),
      percent:
        number(r.percent, 'Porcentaje', 0, 100, false) ??
        fail('Porcentaje: es obligatorio.'),
    }
  })
  return {
    ...common(b),
    type: text(b.type, 'Tipo', 60, true),
    composition,
    meters: number(b.meters, 'Metros', 0, 1000, true),
    widthCm: number(b.widthCm, 'Ancho', 0, 1000, true),
    ease: suggestable(b.ease, 'Facilidad', (v) =>
      EASES.includes(v as Ease)
        ? (v as Ease)
        : fail('Facilidad: valor inválido.'),
    ),
    care: suggestable(b.care, 'Lavado', (v) => text(v, 'Lavado', 300)),
    shrinkage: suggestable(b.shrinkage, 'Encogimiento', (v) =>
      text(v, 'Encogimiento', 300),
    ),
    measuredShrinkage: number(
      b.measuredShrinkage,
      'Encogimiento medido',
      0,
      50,
      false,
    ),
    weight: oneOf(b.weight, WEIGHTS, 'Peso'),
    gsm: number(b.gsm, 'Gramos por m²', 0, 1000, true),
  }
}, 'la tela')
