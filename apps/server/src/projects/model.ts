// A sewing project. The web app keeps a copy in apps/web/src/features/projects/types.ts:
// change both together.
import type { Photo } from '../shared/model.ts'

export const STATUSES = [
  'idea',
  'queued',
  'ready',
  'inProgress',
  'paused',
  'abandoned',
  'done',
] as const
export type ProjectStatus = (typeof STATUSES)[number]

// A pattern as text until the pattern library exists.
export type ProjectPattern = { name: string; size: string; notes: string }
// A fabric from the stash; `use` says what it is for («delantero», «forro»).
export type ProjectFabric = {
  fabricId: string
  use: string
  usedMeters: number | null
}
// A notion from the stash; the amount is in its own unit (units or meters).
export type ProjectNotion = { notionId: string; usedAmount: number | null }

export type Project = {
  id: string
  title: string
  status: ProjectStatus
  description: string
  photos: Photo[]
  startedAt: string // AAAA-MM-DD or ''
  deadline: string
  finishedAt: string
  tags: string[]
  madeFor: string[] // ids of people
  patterns: ProjectPattern[]
  fabrics: ProjectFabric[]
  notions: ProjectNotion[]
  createdAt: string
  updatedAt: string
}

export type ProjectInput = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>

export const PROJECT_DEFAULTS = {} satisfies Partial<Project>
