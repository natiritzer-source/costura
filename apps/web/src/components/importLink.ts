// Ask the server to read a store's page (see apps/server/src/import/).
import { request } from '../lib/api.ts'
import type { Photo } from './common.ts'
import { uploadPhoto } from './photos/upload.ts'

const post = (url: string) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url }),
})

export const readStore = <T>(what: string, url: string) =>
  request<{ site: string } & T>(`/api/import/${what}`, post(url))

// The store's photo, resized and uploaded like one picked by hand.
export async function importPhoto(url: string): Promise<Photo> {
  let res: Response
  try {
    res = await fetch('/api/import/image', post(url))
  } catch {
    throw new Error('No se pudo traer la foto.')
  }
  if (!res.ok) throw new Error('No se pudo traer la foto.')
  const blob = await res.blob()
  return uploadPhoto(new File([blob], 'foto', { type: blob.type }))
}

// Only what the page gave: an empty value never overwrites the form.
export function given<T extends object>(
  values: T,
): { [K in keyof T]?: Exclude<T[K], null> } {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([, v]) =>
        v !== null && v !== '' && !(Array.isArray(v) && v.length === 0),
    ),
  ) as { [K in keyof T]?: Exclude<T[K], null> }
}
