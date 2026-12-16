// A folder of projects: a season, a person… (CO-44). The web app keeps a copy in
// apps/web/src/features/projects/collections.ts: change both together.
export type Collection = {
  id: string
  name: string
  order: number // smaller first
  hidden: boolean
  createdAt: string
  updatedAt: string
}
export type CollectionInput = Omit<Collection, 'id' | 'createdAt' | 'updatedAt'>
