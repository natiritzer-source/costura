// A notion (mercería): zipper, button, thread… The web app keeps a copy in
// apps/web/src/features/notions/types.ts: change both together.
import { COMMON_DEFAULTS, type Common } from '../shared/model.ts'

export const CATEGORIES = [
  'button',
  'zipper',
  'elastic',
  'hardware',
  'thread',
  'trim',
  'boning',
  'support',
  'label',
] as const
export type NotionCategory = (typeof CATEGORIES)[number]

// Categories that come in more than one format, and their formats.
export const FORMATS = {
  zipper: ['finished', 'continuous'],
  thread: ['one', 'many'],
  boning: ['pieces', 'continuous'],
} as const satisfies Partial<Record<NotionCategory, readonly string[]>>
export type NotionFormat = (typeof FORMATS)[keyof typeof FORMATS][number]

export const FULLNESS = ['full', 'most', 'half', 'little', 'empty'] as const
export type Fullness = (typeof FULLNESS)[number]

export type Notion = Common & {
  id: string
  category: NotionCategory
  format: NotionFormat | null
  quantity: number | null // units, spools or pairs
  length: number | null // length of one piece (cm, or mm for labels)
  meters: number | null // continuous length
  width: number | null // width, diameter or size in mm
  fullness: Fullness | null // one spool of thread
  details: Record<string, string> // type, material, colorNumber…
  createdAt: string
  updatedAt: string
}

export type NotionInput = Omit<Notion, 'id' | 'createdAt' | 'updatedAt'>

export const NOTION_DEFAULTS = COMMON_DEFAULTS satisfies Partial<Notion>
