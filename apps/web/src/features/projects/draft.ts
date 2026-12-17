// The copy of a project the screen works on (CO-87): what a new one starts
// with, what typing without «Agregar» adds, and whether it can be saved.
import { newPattern } from './patterns.ts'
import { newPurchase, newTask } from './lists.ts'
import { newPiece } from './print3d.ts'
import { otherRow } from './rows.ts'
import { DEFAULT_PRINTER, MAX_PATTERNS, type ProjectInput } from './types.ts'

// What is written in a list and not added yet: a pattern (name or link),
// another material, a piece, a task or a purchase.
export type Typed = {
  pattern: string
  other: string
  piece: string
  task: string
  purchase: string
}
export const NOTHING_TYPED: Typed = {
  pattern: '',
  other: '',
  piece: '',
  task: '',
  purchase: '',
}

export const emptyProject = (): ProjectInput => ({
  title: '',
  status: 'idea',
  url: '',
  description: '',
  photos: [],
  startedAt: '',
  deadline: '',
  finishedAt: '',
  tags: [],
  madeFor: [],
  patterns: [],
  fabrics: [],
  notions: [],
  others: [],
  tasks: [],
  purchases: [],
  collectionId: null,
  craft: 'sewing',
  models: [],
  pieces: [],
  filaments: [],
  printer: '',
  printSettings: '',
  printHours: null,
})

// Only what is typed for this kind of project counts.
const typedFor = (p: ProjectInput, typed: Typed) => {
  const is3d = p.craft === 'print3d'
  return {
    pattern: is3d ? '' : typed.pattern.trim(),
    piece: is3d ? typed.piece.trim() : '',
    other: typed.other.trim(),
    task: typed.task.trim(),
    purchase: typed.purchase.trim(),
  }
}

export function withTyped(p: ProjectInput, typed: Typed): ProjectInput {
  const t = typedFor(p, typed)
  const next = { ...p }
  if (t.pattern && next.patterns.length < MAX_PATTERNS)
    next.patterns = [...next.patterns, newPattern(t.pattern)]
  if (t.piece && next.pieces.length < 100)
    next.pieces = [...next.pieces, newPiece(t.piece)]
  if (t.other && next.others.length < 30)
    next.others = [...next.others, otherRow(t.other)]
  if (t.task && next.tasks.length < 100)
    next.tasks = [...next.tasks, newTask(t.task)]
  if (t.purchase && next.purchases.length < 100)
    next.purchases = [...next.purchases, newPurchase({ text: t.purchase })]
  return Object.values(t).some(Boolean) ? next : p
}

export function readyToSave(p: ProjectInput, uploading: boolean) {
  if (!p.title.trim()) return 'Ponle un título al proyecto.'
  if (uploading) return 'Espera a que terminen de subir los archivos.'
  return null
}

export const forSaving = (p: ProjectInput): ProjectInput => ({
  ...p,
  title: p.title.trim(),
  printer:
    p.craft === 'print3d' && !p.printer.trim() ? DEFAULT_PRINTER : p.printer,
})

export const isDirty = (
  saved: ProjectInput,
  draft: ProjectInput,
  typed: Typed,
) =>
  Object.values(typedFor(draft, typed)).some(Boolean) ||
  JSON.stringify(saved) !== JSON.stringify(draft)
