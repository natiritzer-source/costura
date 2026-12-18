// 3D printing in a project (CO-74): new rows, model files, how the pieces go
// and what the filament cost. Pure functions, tested; uploading aside.
import { upload } from '../../components/photos/upload.ts'
import type { Filament } from '../filaments/types.ts'
import {
  splitLink,
  type PatternFile,
  type Piece,
  type PrintModel,
  type Project,
  type ProjectFilament,
} from './types.ts'

const MAX_MODEL = 50 * 1024 * 1024

export const PIECE_LABELS: Record<Piece['state'], string> = {
  todo: 'Por imprimir',
  printed: 'Impresa',
  failed: 'Fallida',
}

export const newModel = (typed: string, file?: PatternFile): PrintModel => {
  const { name, url } = splitLink(typed)
  return {
    name: name || (file ? file.name.replace(/\.[a-z0-9]{2,4}$/i, '') : ''),
    url,
    cover: null,
    files: file ? [file] : [],
  }
}

export const newPiece = (name: string): Piece => ({
  id: crypto.randomUUID(),
  name: name.trim().slice(0, 120),
  quantity: 1,
  state: 'todo',
})

export const filamentRow = (
  change: Partial<ProjectFilament> = {},
): ProjectFilament => ({
  filamentId: null,
  wishId: null,
  wanted: '',
  use: '',
  neededGrams: null,
  usedGrams: null,
  url: '',
  cover: null,
  ...change,
})

// The type the server takes for a model file, from its name; null if it is
// not one.
export function modelType(name: string): string | null {
  if (/\.stl$/i.test(name)) return 'model/stl'
  if (/\.3mf$/i.test(name)) return 'model/3mf'
  if (/\.pdf$/i.test(name)) return 'application/pdf'
  return null
}

export async function uploadModelFile(file: File): Promise<PatternFile> {
  const type = modelType(file.name)
  if (!type) throw new Error('El archivo tiene que ser STL, 3MF o PDF.')
  if (file.size > MAX_MODEL) throw new Error('El archivo pesa más de 50 MB.')
  const id = await upload(new Blob([file], { type }), 'el archivo')
  return { id, name: file.name.slice(-200) }
}

// «3 de 5 impresas · 1 fallida», counting how many of each piece.
export function piecesText(pieces: Piece[]): string {
  const count = (state: Piece['state']) =>
    pieces
      .filter((p) => p.state === state)
      .reduce((sum, p) => sum + p.quantity, 0)
  const total = pieces.reduce((sum, p) => sum + p.quantity, 0)
  if (!total) return ''
  const failed = count('failed')
  return [
    `${count('printed')} de ${total} impresas`,
    failed ? `${failed} ${failed === 1 ? 'fallida' : 'fallidas'}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

// What the filament cost: grams used × the spool's price ÷ its net grams.
// `missing` counts what was used from a spool without price or net weight.
export function filamentCost(
  project: Pick<Project, 'filaments'>,
  filaments: Pick<Filament, 'id' | 'price' | 'netGrams'>[],
) {
  let total = 0
  let missing = 0
  for (const row of project.filaments) {
    if (!row.filamentId || !row.usedGrams) continue
    const f = filaments.find((x) => x.id === row.filamentId)
    if (!f || f.price === null || !f.netGrams) missing++
    else total += (row.usedGrams * f.price) / f.netGrams
  }
  return { total: Math.round(total), missing }
}
