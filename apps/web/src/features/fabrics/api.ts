// Calls to the server's /api/fabrics. Errors carry a message ready to show.
import type { Fabric, FabricInput } from './types.ts'

async function request<T>(url: string, init?: RequestInit): Promise<T> {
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

export const listFabrics = () => request<Fabric[]>('/api/fabrics')

export async function getFabric(id: string): Promise<Fabric | null> {
  try {
    return await request<Fabric>(`/api/fabrics/${encodeURIComponent(id)}`)
  } catch (error) {
    if (error instanceof Error && error.message === 'Esta tela no existe.')
      return null
    throw error
  }
}

export const createFabric = (input: FabricInput) =>
  request<Fabric>('/api/fabrics', json('POST', input))
export const updateFabric = (id: string, input: FabricInput) =>
  request<Fabric>(`/api/fabrics/${encodeURIComponent(id)}`, json('PUT', input))
export const deleteFabric = (id: string) =>
  request<void>(`/api/fabrics/${encodeURIComponent(id)}`, { method: 'DELETE' })

export const fileUrl = (id: string) => `/api/files/${encodeURIComponent(id)}`

// The editable part of a fabric, to save it again with a change.
export function toInput(fabric: Fabric): FabricInput {
  const input: Partial<Fabric> = { ...fabric }
  delete input.id
  delete input.createdAt
  delete input.updatedAt
  return input as FabricInput
}
