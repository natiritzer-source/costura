// Collections of projects (CO-44) and calls to /api/collections. Copy of the type
// in apps/server/src/collections/model.ts: change both together.
import { useCallback, useEffect, useState } from 'react'
import { collectionApi } from '../../lib/api.ts'

export type Collection = {
  id: string
  name: string
  order: number // smaller first
  hidden: boolean
  createdAt: string
  updatedAt: string
}
export type CollectionInput = Pick<Collection, 'name' | 'order' | 'hidden'>

const api = collectionApi<Collection, CollectionInput>('/api/collections')
export const createCollection = api.create
export const updateCollection = api.update
export const deleteCollection = api.remove

export const sortCollections = (list: Collection[]) =>
  [...list].sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'),
  )

// The new orders after moving one collection up (-1) or down (+1): every
// collection whose order changes, numbered again from 0.
export function moved(
  list: Collection[],
  id: string,
  step: -1 | 1,
): { id: string; order: number }[] {
  const sorted = sortCollections(list)
  const i = sorted.findIndex((c) => c.id === id)
  const j = i + step
  if (i < 0 || j < 0 || j >= sorted.length) return []
  ;[sorted[i], sorted[j]] = [sorted[j], sorted[i]]
  return sorted
    .map((c, order) => ({ id: c.id, order, before: c.order }))
    .filter((c) => c.order !== c.before)
    .map(({ id, order }) => ({ id, order }))
}

export const toCollectionInput = (c: Collection): CollectionInput => ({
  name: c.name,
  order: c.order,
  hidden: c.hidden,
})

// Every collection in order, and a way to read them again after a change.
export function useCollections() {
  const [list, setList] = useState<Collection[]>([])
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(
    () =>
      api
        .list()
        .then((c) => {
          setList(sortCollections(c))
          setError(null)
        })
        .catch((e: Error) => setError(e.message)),
    [],
  )
  useEffect(() => {
    void reload()
  }, [reload])
  return { collections: list, error, reload }
}
