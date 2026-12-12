// New workspace rows with every field filled in.
import type { ProjectFabric, ProjectNotion } from './types.ts'

export const fabricRow = (
  change: Partial<ProjectFabric> = {},
): ProjectFabric => ({
  fabricId: null,
  wanted: '',
  use: '',
  neededMeters: null,
  usedMeters: null,
  option: false,
  ...change,
})

export const notionRow = (
  change: Partial<ProjectNotion> = {},
): ProjectNotion => ({
  notionId: null,
  wanted: '',
  neededAmount: null,
  usedAmount: null,
  option: false,
  ...change,
})
