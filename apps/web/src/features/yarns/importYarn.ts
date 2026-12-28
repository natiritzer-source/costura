// Import a yarn from a store link (CO-55): the server reads the page (see
// apps/server/src/import/yarn-page.ts, where `ImportedYarn` comes from: change
// both together).
import { given, readStore } from '../../components/importLink.ts'
import type { Wash, YarnInput } from './types.ts'

export type ImportedYarn = {
  name: string
  brand: string
  color: string
  store: string
  storeUrl: string
  price: number | null
  imageUrl: string
  thickness: number | null
  composition: { fiber: string; percent: number }[]
  ballGrams: number | null
  needles: string
  hook: string
  gaugeStitches: number | null
  gaugeRows: number | null
  care: string
  wash: Wash | null
}

export async function importYarn(url: string) {
  const { site, yarn } = await readStore<{ yarn: ImportedYarn }>('yarn', url)
  const { imageUrl, ...values } = yarn
  const prefill: Partial<YarnInput> = given(values)
  return { site, imageUrl, prefill }
}
