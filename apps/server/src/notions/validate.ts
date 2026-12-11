// Checks a notion sent by the browser.
import {
  common,
  fail,
  number,
  oneOf,
  text,
  validator,
} from '../shared/validate.ts'
import {
  CATEGORIES,
  FORMATS,
  FULLNESS,
  type NotionCategory,
  type NotionFormat,
  type NotionInput,
} from './model.ts'

function details(value: unknown): Record<string, string> {
  if (value === undefined || value === null) return {}
  if (typeof value !== 'object' || Array.isArray(value))
    return fail('Detalles: formato inválido.')
  const entries = Object.entries(value as Record<string, unknown>)
  if (entries.length > 12) fail('Detalles: demasiados datos.')
  const clean: Record<string, string> = {}
  for (const [key, v] of entries) {
    if (!/^[a-z][a-zA-Z]{0,19}$/.test(key)) fail('Detalles: dato inválido.')
    const t = text(v, 'Detalle', 80)
    if (t) clean[key] = t
  }
  return clean
}

export const validateNotionInput = validator<NotionInput>((b) => {
  const category =
    oneOf(b.category, CATEGORIES, 'Categoría') ??
    fail('Categoría: es obligatoria.')
  const formats = (
    FORMATS as Partial<Record<NotionCategory, readonly NotionFormat[]>>
  )[category]
  const format = formats
    ? (oneOf(b.format, formats, 'Formato') ?? fail('Formato: elige uno.'))
    : b.format === undefined || b.format === null || b.format === ''
      ? null
      : fail('Formato: esta categoría no tiene formatos.')
  return {
    ...common(b),
    category,
    format,
    quantity: number(b.quantity, 'Cantidad', 0, 100_000, false),
    length: number(b.length, 'Largo', 0, 1000, false),
    meters: number(b.meters, 'Metros', 0, 1000, false),
    width: number(b.width, 'Ancho', 0, 1000, false),
    fullness: oneOf(b.fullness, FULLNESS, 'Cuánto queda'),
    details: details(b.details),
  }
}, 'la mercería')
