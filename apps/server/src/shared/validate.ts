// Checks shared by every collection. Errors are messages the web app shows as is.
import type { Common, Photo } from './model.ts'

export class Invalid extends Error {}
export const fail = (message: string): never => {
  throw new Invalid(message)
}

// A photo in DATA_DIR/files.
export const FILE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/

// Any file in DATA_DIR/files: a photo, a PDF or a 3D model (STL, 3MF).
export const DOCUMENT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf|stl|3mf)$/

export function text(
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

export function number(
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

export function oneOf<T extends string>(
  value: unknown,
  options: readonly T[],
  field: string,
): T | null {
  if (value === undefined || value === null || value === '') return null
  return options.includes(value as T)
    ? (value as T)
    : fail(`${field}: valor inválido.`)
}

export function photos(value: unknown): Photo[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) return fail('Fotos: formato inválido.')
  if (value.length > 8) return fail('Fotos: máximo 8.')
  return value.map((p) => {
    const { full, thumb, original } = (p ?? {}) as Record<string, unknown>
    if (
      typeof full !== 'string' ||
      typeof thumb !== 'string' ||
      !FILE_ID.test(full) ||
      !FILE_ID.test(thumb) ||
      (original !== undefined &&
        (typeof original !== 'string' || !FILE_ID.test(original)))
    ) {
      return fail('Fotos: archivo inválido.')
    }
    return original === undefined ? { full, thumb } : { full, thumb, original }
  })
}

export function tags(value: unknown): string[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) return fail('Etiquetas: formato inválido.')
  const clean = [
    ...new Set(value.map((t) => text(t, 'Etiqueta', 30)).filter(Boolean)),
  ]
  return clean.length > 20 ? fail('Etiquetas: máximo 20.') : clean
}

export function date(value: unknown, field: string): string {
  const d = text(value, field, 10)
  if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) fail(`${field}: formato inválido.`)
  return d
}

// A list of rows, each checked by `row`, at most `max`.
export function list<T>(
  value: unknown,
  field: string,
  max: number,
  row: (r: Record<string, unknown>) => T,
): T[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) return fail(`${field}: formato inválido.`)
  if (value.length > max) return fail(`${field}: máximo ${max}.`)
  return value.map((r) =>
    r && typeof r === 'object' && !Array.isArray(r)
      ? row(r as Record<string, unknown>)
      : fail(`${field}: formato inválido.`),
  )
}

// What a fabric or yarn is made of.
export function composition(
  value: unknown,
): { fiber: string; percent: number }[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) return fail('Composición: formato inválido.')
  if (value.length > 8) return fail('Composición: máximo 8 fibras.')
  return value.map((row) => {
    const r = (row ?? {}) as Record<string, unknown>
    return {
      fiber: text(r.fiber, 'Fibra', 40, true),
      percent:
        number(r.percent, 'Porcentaje', 0, 100, false) ??
        fail('Porcentaje: es obligatorio.'),
    }
  })
}

export function link(value: unknown, field: string): string {
  const url = text(value, field, 500)
  if (url && !/^https?:\/\/\S+$/i.test(url))
    fail(`${field}: tiene que empezar con http:// o https://.`)
  return url
}

export function common(b: Record<string, unknown>): Common {
  const purchasedAt = text(b.purchasedAt, 'Fecha de compra', 10)
  if (purchasedAt && !/^\d{4}-\d{2}-\d{2}$/.test(purchasedAt))
    fail('Fecha de compra: formato inválido.')
  return {
    name: text(b.name, 'Nombre', 80),
    color: text(b.color, 'Color', 60),
    store: text(b.store, 'Tienda', 120),
    storeUrl: link(b.storeUrl, 'Link de la tienda'),
    notes: text(b.notes, 'Notas', 2000),
    photos: photos(b.photos),
    archived:
      b.archived === undefined
        ? false
        : typeof b.archived === 'boolean'
          ? b.archived
          : fail('Archivada: valor inválido.'),
    price: number(b.price, 'Precio', 0, 1_000_000, false),
    purchasedAt,
    location: text(b.location, 'Dónde lo guardas', 60),
    tags: tags(b.tags),
  }
}

// Turns a validator that throws Invalid into one that returns a result.
export function validator<T>(
  check: (b: Record<string, unknown>) => T,
  what: string,
) {
  return (
    body: unknown,
  ): { ok: true; value: T } | { ok: false; error: string } => {
    try {
      if (!body || typeof body !== 'object' || Array.isArray(body))
        fail(`Los datos de ${what} no son válidos.`)
      return { ok: true, value: check(body as Record<string, unknown>) }
    } catch (error) {
      if (error instanceof Invalid) return { ok: false, error: error.message }
      throw error
    }
  }
}
