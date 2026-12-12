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
// A fabric from the stash, or one to buy (`fabricId` null, described in
// `wanted`). `use` says what it is for («delantero», «forro»). An `option` is a
// candidate while choosing: it does not count for what is missing or the cost.
export type ProjectFabric = {
  fabricId: string | null
  wanted: string
  use: string
  neededMeters: number | null
  usedMeters: number | null
  option: boolean
}
// A notion from the stash or one to buy; amounts are in its own unit.
export type ProjectNotion = {
  notionId: string | null
  wanted: string
  neededAmount: number | null
  usedAmount: number | null
  option: boolean
}
// Anything else: wadding, stuffing, hand-made bias… `amount` is free text.
export type ProjectOther = {
  name: string
  amount: string
  price: number | null
}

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
  others: ProjectOther[]
  createdAt: string
  updatedAt: string
}

export type ProjectInput = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>

export const PROJECT_DEFAULTS = { others: [] } satisfies Partial<Project>

// Rows saved before «necesito», «por comprar» and options existed.
const OLD_FABRIC_ROW = { wanted: '', neededMeters: null, option: false }
const OLD_NOTION_ROW = { wanted: '', neededAmount: null, option: false }
export function upgradeProject(p: Project): Project {
  return {
    ...p,
    fabrics: p.fabrics.map((f) => ({ ...OLD_FABRIC_ROW, ...f })),
    notions: p.notions.map((n) => ({ ...OLD_NOTION_ROW, ...n })),
  }
}
