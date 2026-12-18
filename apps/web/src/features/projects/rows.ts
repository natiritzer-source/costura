// New workspace rows with every field filled in.
import {
  splitLink,
  type ProjectFabric,
  type ProjectNotion,
  type ProjectOther,
} from './types.ts'

export const fabricRow = (
  change: Partial<ProjectFabric> = {},
): ProjectFabric => ({
  fabricId: null,
  wishId: null,
  wanted: '',
  use: '',
  neededMeters: null,
  usedMeters: null,
  url: '',
  cover: null,
  ...change,
})

export const notionRow = (
  change: Partial<ProjectNotion> = {},
): ProjectNotion => ({
  notionId: null,
  wishId: null,
  wanted: '',
  neededAmount: null,
  usedAmount: null,
  url: '',
  cover: null,
  ...change,
})

export const otherRow = (typed: string): ProjectOther => ({
  ...splitLink(typed),
  cover: null,
  amount: '',
  price: null,
})

// Something to buy, from its name or the link of the shop.
export const wantedFrom = (typed: string) => {
  const { name, url } = splitLink(typed)
  return { wanted: name, url }
}
