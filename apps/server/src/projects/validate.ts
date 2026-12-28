// Checks a project sent by the browser. Whether the people in `madeFor` exist is
// checked by the API, which can read them.
import {
  DOCUMENT_ID,
  FILE_ID,
  date,
  fail,
  link,
  list,
  number,
  oneOf,
  photos,
  tags,
  text,
  validator,
} from '../shared/validate.ts'
import {
  CRAFTS,
  MAX_PATTERN_FILES,
  MAX_JOURNAL,
  MAX_TASKS,
  PIECE_STATES,
  PURCHASE_KINDS,
  STATUSES,
  type JournalEntry,
  type Purchase,
  type Task,
  type Linked,
  type ProjectInput,
} from './model.ts'

const id = (value: unknown, field: string) => text(value, field, 60, true)
const bool = (value: unknown, field: string) =>
  value === undefined
    ? false
    : typeof value === 'boolean'
      ? value
      : fail(`${field}: valor inválido.`)

export const linked = (r: Record<string, unknown>, field: string): Linked => ({
  url: link(r.url, field),
  cover:
    r.cover === undefined || r.cover === null || r.cover === ''
      ? (r.cover ?? null)
      : typeof r.cover === 'string' && FILE_ID.test(r.cover)
        ? r.cover
        : fail('Miniatura: archivo inválido.'),
})

const optionalId = (value: unknown, field: string) =>
  value === null || value === undefined || value === ''
    ? null
    : id(value, field)

// A row is an item of the stash, a wish of the wishlist (CO-93), or something
// to buy described in words.
function stashOrWanted(
  rawId: unknown,
  rawWish: unknown,
  rawWanted: unknown,
  field: string,
) {
  const wanted = text(rawWanted, `${field} por comprar`, 120)
  const stashId = optionalId(rawId, field)
  const wishId = stashId ? null : optionalId(rawWish, `${field} deseada`)
  if (!stashId && !wishId && !wanted)
    fail(
      `${field}: elige una de tu inventario o describe la que vas a comprar.`,
    )
  return { id: stashId, wishId, wanted }
}

export const task = (r: Record<string, unknown>): Task => ({
  id: id(r.id, 'Tarea'),
  text: text(r.text, 'Tarea', 200, true),
  done: bool(r.done, 'Tarea'),
})

export const purchase = (r: Record<string, unknown>): Purchase => ({
  id: id(r.id, 'Compra'),
  text: text(r.text, 'Compra', 200, true),
  done: bool(r.done, 'Compra'),
  price: number(r.price, 'Precio de la compra', 0, 1_000_000, false),
  kind: oneOf(r.kind, PURCHASE_KINDS, 'Tipo de compra') ?? 'other',
  itemId:
    r.itemId === undefined || r.itemId === null || r.itemId === ''
      ? null
      : id(r.itemId, 'Compra'),
  meters: number(r.meters, 'Metros a comprar', 0, 1000, false),
  url: link(r.url, 'Link de la compra'),
})

const journalEntry = (r: Record<string, unknown>): JournalEntry => {
  const entry = {
    id: id(r.id, 'Diario'),
    date: date(r.date, 'Fecha del diario') || fail('Diario: falta la fecha.'),
    text: text(r.text, 'Diario', 5000),
    photos: photos(r.photos),
  }
  return entry.text || entry.photos.length
    ? entry
    : fail('Diario: escribe algo o agrega una foto.')
}

const documents = (value: unknown) =>
  list(value, 'Documentos', MAX_PATTERN_FILES, (f) => ({
    id:
      typeof f.id === 'string' && DOCUMENT_ID.test(f.id)
        ? f.id
        : fail('Documento: archivo inválido.'),
    name: text(f.name, 'Nombre del documento', 200, true),
  }))

export const validateProjectInput = validator<ProjectInput>((b) => {
  if (b.madeFor !== undefined && !Array.isArray(b.madeFor))
    fail('Para quién: formato inválido.')
  const madeFor = ((b.madeFor ?? []) as unknown[]).map((v) =>
    id(v, 'Para quién'),
  )
  if (madeFor.length > 10) fail('Para quién: máximo 10.')
  return {
    title: text(b.title, 'Título', 120, true),
    status: oneOf(b.status, STATUSES, 'Estado') ?? 'idea',
    description: text(b.description, 'Descripción', 5000),
    photos: photos(b.photos),
    startedAt: date(b.startedAt, 'Fecha de inicio'),
    deadline: date(b.deadline, 'Fecha límite'),
    finishedAt: date(b.finishedAt, 'Fecha de fin'),
    tags: tags(b.tags),
    madeFor: [...new Set(madeFor)],
    patterns: list(b.patterns, 'Patrones', 5, (r) => ({
      name: text(r.name, 'Patrón', 120, true),
      ...linked(r, 'Link del patrón'),
      size: text(r.size, 'Talle', 40),
      notes: text(r.notes, 'Ajustes', 1000),
      files: documents(r.files),
    })),
    fabrics: list(b.fabrics, 'Telas', 20, (r) => {
      const {
        id: fabricId,
        wishId,
        wanted,
      } = stashOrWanted(r.fabricId, r.wishId, r.wanted, 'Tela')
      return {
        fabricId,
        wishId,
        wanted,
        use: text(r.use, 'Uso', 200),
        neededMeters: number(
          r.neededMeters,
          'Metros que necesitas',
          0,
          1000,
          false,
        ),
        usedMeters: number(r.usedMeters, 'Metros usados', 0, 1000, false),
        ...linked(r, 'Link de la tela'),
      }
    }),
    notions: list(b.notions, 'Mercería', 40, (r) => {
      const {
        id: notionId,
        wishId,
        wanted,
      } = stashOrWanted(r.notionId, r.wishId, r.wanted, 'Mercería')
      return {
        notionId,
        wishId,
        wanted,
        neededAmount: number(
          r.neededAmount,
          'Cantidad que necesitas',
          0,
          100_000,
          false,
        ),
        usedAmount: number(r.usedAmount, 'Cantidad usada', 0, 100_000, false),
        ...linked(r, 'Link de la mercería'),
      }
    }),
    others: list(b.others, 'Otros materiales', 30, (r) => ({
      name: text(r.name, 'Material', 120, true),
      amount: text(r.amount, 'Cantidad', 40),
      price: number(r.price, 'Precio', 0, 1_000_000, false),
      ...linked(r, 'Link del material'),
    })),
    craft: oneOf(b.craft, CRAFTS, 'Tipo de proyecto') ?? 'sewing',
    models: list(b.models, 'Modelos', 10, (r) => ({
      name: text(r.name, 'Modelo', 120, true),
      ...linked(r, 'Link del modelo'),
      files: documents(r.files),
    })),
    pieces: list(b.pieces, 'Piezas', MAX_TASKS, (r) => ({
      id: id(r.id, 'Pieza'),
      name: text(r.name, 'Pieza', 120, true),
      quantity:
        number(r.quantity, 'Cantidad de piezas', 0, 1000, true) ??
        fail('Cantidad de piezas: es obligatoria.'),
      state: oneOf(r.state, PIECE_STATES, 'Estado de la pieza') ?? 'todo',
    })),
    filaments: list(b.filaments, 'Filamentos', 20, (r) => {
      const {
        id: filamentId,
        wishId,
        wanted,
      } = stashOrWanted(r.filamentId, r.wishId, r.wanted, 'Filamento')
      return {
        filamentId,
        wishId,
        wanted,
        use: text(r.use, 'Uso', 200),
        neededGrams: number(
          r.neededGrams,
          'Gramos que necesitas',
          0,
          100_000,
          false,
        ),
        usedGrams: number(r.usedGrams, 'Gramos usados', 0, 100_000, false),
        ...linked(r, 'Link del filamento'),
      }
    }),
    url: link(b.url, 'Link del proyecto'),
    printer: text(b.printer, 'Impresora', 80),
    printSettings: text(b.printSettings, 'Ajustes de impresión', 1000),
    printHours: number(b.printHours, 'Horas de impresión', 0, 10_000, false),
    tasks: list(b.tasks, 'Tareas', MAX_TASKS, task),
    purchases: list(b.purchases, 'Compras', MAX_TASKS, purchase),
    journal: list(b.journal, 'Diario', MAX_JOURNAL, journalEntry),
    collectionId:
      b.collectionId === undefined ||
      b.collectionId === null ||
      b.collectionId === ''
        ? null
        : id(b.collectionId, 'Colección'),
  }
}, 'el proyecto')
