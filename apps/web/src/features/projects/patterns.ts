// New and renamed patterns, and their documents.
import { resizeImage, upload } from '../../components/photos/upload.ts'
import { request } from '../../lib/api.ts'
import {
  splitLink,
  type Linked,
  type PatternFile,
  type ProjectPattern,
} from './types.ts'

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
    cover: null,
    size: '',
    notes: '',
    files: file ? [file] : [],
  }
}

export function renamed<T extends Linked & { name: string }>(
  p: T,
  typed: string,
): T {
  const { name, url } = splitLink(typed)
  return withUrl({ ...p, name }, url || p.url)
}

// Another link has another picture.
export const withUrl = <T extends Linked>(p: T, url: string): T =>
  url === p.url ? p : { ...p, url, cover: null }

// «https://www.tienda.com/x» → «tienda.com».
export const siteOf = (url: string) =>
  URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : url

// Shown small, but big enough to be cropped later.
export const COVER_SIDE = 800
export const uploadCover = async (image: Blob) =>
  upload(await resizeImage(image, COVER_SIDE), 'la miniatura')

// The picture of the link's page as a small photo, or '' if there is none.
// Throws when it could not be checked.
export async function findCover(url: string): Promise<string> {
  const post = (body: object) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const { imageUrl } = await request<{ imageUrl: string }>(
    '/api/import/cover',
    post({ url }),
  )
  if (!imageUrl) return ''
  const res = await fetch('/api/import/image', post({ url: imageUrl }))
  if (!res.ok) return ''
  return uploadCover(await res.blob())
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
