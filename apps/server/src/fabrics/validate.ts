// Checks a fabric sent by the browser. Returns a clean FabricInput or a message
// the web app can show as is (Spanish, like the interface).
import type { Ease, FabricInput, Source, Suggestable } from './model.ts'

type Result = { ok: true; value: FabricInput } | { ok: false; error: string }

class Invalid extends Error {}
const fail = (message: string): never => {
  throw new Invalid(message)
}

const EASES: Ease[] = ['easy', 'medium', 'hard']
const SOURCES: Source[] = ['suggested', 'mine']

function text(
  value: unknown,
  field: string,
  max: number,
  required = false,
): string {
  if (value === undefined || value === null) value = ''
  if (typeof value !== 'string') return fail(`${field}: tiene que ser texto.`)
  const trimmed = value.trim()
  if (required && !trimmed) return fail(`${field}: es obligatorio.`)
  if (trimmed.length > max) return fail(`${field}: máximo ${max} caracteres.`)
  return trimmed
}

function number(
  value: unknown,
  field: string,
  min: number,
  max: number,
  minExclusive: boolean,
) {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'number' || !Number.isFinite(value))
    return fail(`${field}: tiene que ser un número.`)
  if (value > max || value < min || (minExclusive && value === min)) {
    return fail(`${field}: tiene que estar entre ${min} y ${max}.`)
  }
  return value
}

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

export function validateFabricInput(body: unknown): Result {
  try {
    if (!body || typeof body !== 'object' || Array.isArray(body))
      fail('Los datos de la tela no son válidos.')
    const b = body as Record<string, unknown>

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

    const storeUrl = text(b.storeUrl, 'Link de la tienda', 500)
    if (storeUrl && !/^https?:\/\/\S+$/i.test(storeUrl))
      fail('Link de la tienda: tiene que empezar con http:// o https://.')

    return {
      ok: true,
      value: {
        type: text(b.type, 'Tipo', 60, true),
        composition,
        color: text(b.color, 'Color', 60),
        store: text(b.store, 'Tienda', 120),
        storeUrl,
        meters: number(b.meters, 'Metros', 0, 1000, true),
        widthCm: number(b.widthCm, 'Ancho', 0, 1000, true),
        notes: text(b.notes, 'Notas', 2000),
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
      },
    }
  } catch (error) {
    if (error instanceof Invalid) return { ok: false, error: error.message }
    throw error
  }
}
