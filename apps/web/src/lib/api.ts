// Calls to the server. Errors carry a message ready to show.
export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch {
    throw new Error(
      'No se pudo conectar con el server. Revisa que esté corriendo.',
    )
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: string
    } | null
    throw new Error(
      body?.error ?? `El server respondió con un error (${res.status}).`,
    )
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

type Stored = { id: string; createdAt: string; updatedAt: string }

// list/get/create/update/remove for one collection, e.g. /api/notions.
// `get` answers null when the item does not exist.
export function collectionApi<T extends Stored, I = Omit<T, keyof Stored>>(
  base: string,
) {
  return {
    list: () => request<T[]>(base),
    async get(id: string): Promise<T | null> {
      const res = await fetch(`${base}/${encodeURIComponent(id)}`).catch(
        () => null,
      )
      if (res?.status === 404) return null
      return request<T>(`${base}/${encodeURIComponent(id)}`)
    },
    create: (input: I) => request<T>(base, json('POST', input)),
    update: (id: string, input: I) =>
      request<T>(`${base}/${encodeURIComponent(id)}`, json('PUT', input)),
    remove: (id: string) =>
      request<void>(`${base}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  }
}

// The editable part of an item, to save it again with a change.
export function toInput<T extends Stored>(item: T): Omit<T, keyof Stored> {
  const input: Partial<T> = { ...item }
  delete input.id
  delete input.createdAt
  delete input.updatedAt
  return input as Omit<T, keyof Stored>
}

export const fileUrl = (id: string) => `/api/files/${encodeURIComponent(id)}`

export type Meta = { locations: string[]; tags: string[] }
export const getMeta = () => request<Meta>('/api/meta')
