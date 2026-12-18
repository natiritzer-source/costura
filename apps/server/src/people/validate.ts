import {
  date,
  fail,
  list,
  number,
  oneOf,
  text,
  validator,
} from '../shared/validate.ts'
import {
  KINDS,
  MEASURE_KEYS,
  SIZE_TABLES,
  type MeasureKey,
  type PersonInput,
} from './model.ts'

// A measurement in cm: required, more than 0 and up to 300.
const cm = (value: unknown, field: string) =>
  number(value, field, 0, 300, true) ?? fail(`${field}: falta el valor.`)

function values(value: unknown): Partial<Record<MeasureKey, number>> {
  if (value === undefined || value === null) return {}
  if (typeof value !== 'object' || Array.isArray(value))
    return fail('Medidas: formato inválido.')
  const out: Partial<Record<MeasureKey, number>> = {}
  for (const [key, v] of Object.entries(value)) {
    if (!(MEASURE_KEYS as readonly string[]).includes(key))
      fail(`Medidas: «${key}» no es una medida conocida.`)
    out[key as MeasureKey] = cm(v, 'Medida')
  }
  return out
}

export const validatePersonInput = validator<PersonInput>(
  (b) => ({
    name: text(b.name, 'Nombre', 60, true),
    kind: oneOf(b.kind, KINDS, 'Quién es') ?? 'person',
    // A cat or a dog is never «yo».
    isMe:
      b.isMe === undefined || (b.kind !== undefined && b.kind !== 'person')
        ? false
        : typeof b.isMe === 'boolean'
          ? b.isMe
          : fail('«Soy yo»: valor inválido.'),
    notes: text(b.notes, 'Notas', 5000),
    size: text(b.size, 'Talle', 20),
    sizeTable: oneOf(b.sizeTable, SIZE_TABLES, 'Tabla de talles') ?? null,
    takes: list(b.takes, 'Tomas de medidas', 200, (t) => {
      const day = date(t.date, 'Fecha de la toma')
      if (!day) fail('Fecha de la toma: falta.')
      return {
        id: text(t.id, 'Toma', 60, true),
        date: day,
        values: values(t.values),
        custom: list(t.custom, 'Medidas propias', 30, (c) => ({
          name: text(c.name, 'Medida propia', 40, true),
          value: cm(c.value, 'Medida propia'),
        })),
      }
    }),
  }),
  'la persona',
)
