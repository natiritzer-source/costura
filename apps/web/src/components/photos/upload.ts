// Photos are made smaller in the browser before they are uploaded, so a phone
// photo never slows the list down: 1600 px for the photo, 400 px for lists.
import { fileUrl } from '../../lib/api.ts'
import type { Photo } from '../common.ts'
import { angleOf, scaleOf, type Placement } from './crop.ts'

export const MAX_PHOTOS = 8

async function encode(canvas: HTMLCanvasElement): Promise<Blob> {
  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.8))
  const webp = await toBlob('image/webp')
  // Some browsers silently fall back to PNG when they cannot write WebP.
  if (webp?.type === 'image/webp') return webp
  const jpeg = await toBlob('image/jpeg')
  if (!jpeg) throw new Error('No se pudo preparar la foto.')
  return jpeg
}

export async function resizeImage(file: Blob, maxSide: number): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('No se pudo leer la foto. Prueba con una JPG o PNG.')
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return encode(canvas)
}

// What the frame shows, never bigger than it is in the photo.
export async function cropImage(
  photo: HTMLImageElement,
  place: Placement,
  ratio: number,
  maxSide: number,
): Promise<Blob> {
  const size = { width: photo.naturalWidth, height: photo.naturalHeight }
  const scale = scaleOf(place, size, ratio)
  const longest = Math.max(1, 1 / ratio)
  const unit = Math.min(maxSide / longest, 1 / scale) // pixels per frame width
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(unit))
  canvas.height = Math.max(1, Math.round(unit / ratio))
  const ctx = canvas.getContext('2d')!
  ctx.translate(
    canvas.width / 2 + place.x * unit,
    canvas.height / 2 + place.y * unit,
  )
  ctx.rotate((angleOf(place) * Math.PI) / 180)
  ctx.scale(scale * unit, scale * unit)
  ctx.drawImage(photo, -size.width / 2, -size.height / 2)
  return encode(canvas)
}

// `what` names it in the messages.
export async function upload(blob: Blob, what = 'la foto'): Promise<string> {
  let res: Response
  try {
    res = await fetch('/api/files', {
      method: 'POST',
      headers: { 'Content-Type': blob.type },
      body: blob,
    })
  } catch {
    throw new Error(`No se pudo subir ${what}: no hay conexión con el server.`)
  }
  const body = (await res.json().catch(() => null)) as {
    id?: string
    error?: string
  } | null
  if (!res.ok || !body?.id)
    throw new Error(body?.error ?? `No se pudo subir ${what}.`)
  return body.id
}

export async function uploadPhoto(file: File): Promise<Photo> {
  const [full, thumb] = await Promise.all([
    resizeImage(file, 1600),
    resizeImage(file, 400),
  ])
  const [fullId, thumbId] = await Promise.all([upload(full), upload(thumb)])
  return { full: fullId, thumb: thumbId }
}

// A cropped photo keeps the whole one, to start over from it.
export async function replacePhoto(old: Photo, cropped: Blob): Promise<Photo> {
  const small = await resizeImage(cropped, 400)
  const [full, thumb] = await Promise.all([upload(cropped), upload(small)])
  return { full, thumb, original: old.original ?? old.full }
}

export async function originalPhoto(original: string): Promise<Photo> {
  const res = await fetch(fileUrl(original)).catch(() => null)
  if (!res?.ok) throw new Error('No se pudo abrir la foto original.')
  const thumb = await upload(await resizeImage(await res.blob(), 400))
  return { full: original, thumb }
}
