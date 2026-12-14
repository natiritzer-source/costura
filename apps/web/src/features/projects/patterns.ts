// New and renamed patterns, and their documents.
import { resizeImage, upload } from '../../components/photos/upload.ts'
import { splitLink, type PatternFile, type ProjectPattern } from './types.ts'

const MAX_PDF = 50 * 1024 * 1024

export const isPdf = (f: PatternFile) => f.id.endsWith('.pdf')

// «Moldes_bata.pdf» → «Moldes bata».
export const fileTitle = (name: string) =>
  name
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_\s]+/g, ' ')
    .trim()
    .slice(0, 120) || 'Documento'

export function newPattern(typed: string, file?: PatternFile): ProjectPattern {
  const { name, url } = splitLink(typed)
  return {
    name: name || (file ? fileTitle(file.name) : ''),
    url,
    size: '',
    notes: '',
    files: file ? [file] : [],
  }
}

export function renamed(p: ProjectPattern, typed: string): ProjectPattern {
  const { name, url } = splitLink(typed)
  return { ...p, name, url: url || p.url }
}

// A PDF goes as it is; a photo is made smaller, but big enough to read.
export async function uploadDocument(file: File): Promise<PatternFile> {
  const name = file.name.slice(-200) || 'Documento'
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (file.size > MAX_PDF)
      throw new Error(
        'El PDF pesa más de 50 MB. Prueba con una versión liviana.',
      )
    const pdf = new Blob([file], { type: 'application/pdf' })
    return { id: await upload(pdf, 'el documento'), name }
  }
  if (!file.type.startsWith('image/'))
    throw new Error('El documento tiene que ser un PDF o una foto.')
  return {
    id: await upload(await resizeImage(file, 3000), 'el documento'),
    name,
  }
}
