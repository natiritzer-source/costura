// A sewing project. The web app keeps a copy in apps/web/src/features/projects/types.ts:
// change both together.
import type { Photo } from '../shared/model.ts'

export const STATUSES = [
  'idea',
  'queued',
  'ready',
  'inProgress',
  'paused',
  'abandoned',
  'done',
] as const
export type ProjectStatus = (typeof STATUSES)[number]

// A document of a pattern: a PDF or a photo in DATA_DIR/files, and the name it
// had when it was uploaded.
export type PatternFile = { id: string; name: string }
export const MAX_PATTERN_FILES = 5
// Where something comes from, and how it looks.
export type Linked = {
  url: string // its page, or ''
  // Small picture of the link's page or a chosen one, a photo in
  // DATA_DIR/files. Null when it was not looked for yet, '' when the page has
  // none or cannot be read.
  cover: string | null
}
// A pattern of this project, until the pattern library exists.
export type ProjectPattern = Linked & {
  name: string
  size: string
  notes: string
  files: PatternFile[]
}

// A link typed where the name goes: the link, and a name read from it.
export function splitLink(typed: string): { name: string; url: string } {
  const text = typed.trim()
  if (!/^https?:\/\/\S+$/i.test(text) || !URL.canParse(text))
    return { name: text.slice(0, 120), url: '' }
  const { pathname, hostname } = new URL(text)
  const last = pathname.split('/').filter(Boolean).at(-1) ?? ''
  let words = last
  try {
    words = decodeURIComponent(last)
  } catch {
    // Not valid encoding: as it is.
  }
  words = words
    .replace(/\.(pdf|html?|php)$/i, '')
    .replace(/[-_+\s]+/g, ' ')
    .trim()
  const name = words
    ? words[0].toUpperCase() + words.slice(1)
    : hostname.replace(/^www\./, '')
  return { name: name.slice(0, 120), url: text }
}
// A fabric from the stash, one of the wishlist (`wishId`, CO-93), or one to buy
// described in `wanted`. `use` says what it is for («delantero», «forro»).
export type ProjectFabric = Linked & {
  fabricId: string | null
  wishId: string | null
  wanted: string
  use: string
  neededMeters: number | null
  usedMeters: number | null
}
// A notion from the stash or one to buy; amounts are in its own unit.
export type ProjectNotion = Linked & {
  notionId: string | null
  wishId: string | null
  wanted: string
  neededAmount: number | null
  usedAmount: number | null
}
// Anything else: wadding, stuffing, hand-made bias… `amount` is free text.
export type ProjectOther = Linked & {
  name: string
  amount: string
  price: number | null
}

// Something to do for the project (CO-33).
export type Task = { id: string; text: string; done: boolean }
export const PURCHASE_KINDS = ['fabric', 'notion', 'other'] as const
export type PurchaseKind = (typeof PURCHASE_KINDS)[number]
// Something to buy. `itemId` is a fabric or notion of the stash (to buy more of
// it); `meters` is how much, for a fabric.
export type Purchase = {
  id: string
  text: string
  done: boolean
  price: number | null
  kind: PurchaseKind
  itemId: string | null
  meters: number | null
  url: string // where to buy it (CO-93), or ''
}
export const MAX_TASKS = 100

// A page of the project's diary (CO-108, CO-115): a day, what was written and
// its pictures. It has at least one of the two.
export type JournalEntry = {
  id: string
  date: string // AAAA-MM-DD
  text: string
  photos: Photo[]
}
export const MAX_JOURNAL = 500

// What kind of project it is (CO-74). Saved before: sewing.
export const CRAFTS = ['sewing', 'knitting', 'print3d'] as const
export type Craft = (typeof CRAFTS)[number]
// A 3D model to print: its page and its files (STL, 3MF or PDF).
export type PrintModel = Linked & {
  name: string
  files: PatternFile[]
}
export const PIECE_STATES = ['todo', 'printed', 'failed'] as const
export type PieceState = (typeof PIECE_STATES)[number]
// A part to print, and how many.
export type Piece = {
  id: string
  name: string
  quantity: number
  state: PieceState
}
// A filament spool from the stash or one to buy, in grams.
export type ProjectFilament = Linked & {
  filamentId: string | null
  wishId: string | null
  wanted: string
  use: string
  neededGrams: number | null
  usedGrams: number | null
}
export const DEFAULT_PRINTER = 'Bambu Lab X1'

export type Project = {
  id: string
  title: string
  status: ProjectStatus
  url: string // the project's own link (CO-87)
  description: string
  photos: Photo[]
  startedAt: string // AAAA-MM-DD or ''
  deadline: string
  finishedAt: string
  tags: string[]
  madeFor: string[] // ids of people
  patterns: ProjectPattern[]
  fabrics: ProjectFabric[]
  notions: ProjectNotion[]
  others: ProjectOther[]
  tasks: Task[]
  purchases: Purchase[]
  journal: JournalEntry[]
  collectionId: string | null // CO-44
  craft: Craft
  // Only for 3D printing (CO-74); empty in the others.
  models: PrintModel[]
  pieces: Piece[]
  filaments: ProjectFilament[]
  printer: string
  printSettings: string // layer, infill, supports… as the user writes it
  printHours: number | null
  createdAt: string
  updatedAt: string
}

export type ProjectInput = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>

export const PROJECT_DEFAULTS = {
  url: '',
  others: [],
  tasks: [],
  purchases: [],
  journal: [],
  collectionId: null,
  craft: 'sewing',
  models: [],
  pieces: [],
  filaments: [],
  printer: '',
  printSettings: '',
  printHours: null,
} satisfies Partial<Project>

const linkOf = (old: Partial<Linked>): Linked => ({
  url: old.url ?? '',
  cover: old.cover ?? null,
})
export function upgradeProject(p: Project): Project {
  return {
    ...p,
    patterns: p.patterns.map((old) => {
      // Saved before patterns had a link, its picture and documents.
      const row = { ...old, ...linkOf(old), files: old.files ?? [] }
      return row.url ? row : { ...row, ...splitLink(row.name) }
    }),
    // Saved before «necesito» and «por comprar», or with the «opción» mark that
    // no longer exists: only today's fields are kept.
    fabrics: p.fabrics.map((f) => ({
      fabricId: f.fabricId,
      wishId: f.wishId ?? null,
      wanted: f.wanted ?? '',
      use: f.use,
      neededMeters: f.neededMeters ?? null,
      usedMeters: f.usedMeters,
      ...linkOf(f),
    })),
    notions: p.notions.map((n) => ({
      notionId: n.notionId,
      wishId: n.wishId ?? null,
      wanted: n.wanted ?? '',
      neededAmount: n.neededAmount ?? null,
      usedAmount: n.usedAmount,
      ...linkOf(n),
    })),
    others: p.others.map((o) => ({ ...o, ...linkOf(o) })),
    // Saved before the wishlist (CO-93).
    filaments: p.filaments.map((f) => ({ ...f, wishId: f.wishId ?? null })),
    purchases: p.purchases.map((x) => ({ ...x, url: x.url ?? '' })),
    // Saved with a kind, before pictures (CO-115).
    journal: p.journal.map(({ id, date, text, photos }) => ({
      id,
      date,
      text,
      photos: photos ?? [],
    })),
  }
}
