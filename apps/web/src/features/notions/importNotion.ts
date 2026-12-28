// Import a notion from a store link (CO-101): the server reads the page (see
// apps/server/src/import/notion-page.ts, where `ImportedNotion` comes from:
// change both together).
import { given, readStore } from '../../components/importLink.ts'
import type { NotionCategory, NotionFormat, NotionInput } from './types.ts'

export type ImportedNotion = {
  name: string
  color: string
  store: string
  storeUrl: string
  price: number | null
  imageUrl: string
  category: NotionCategory | null
  format: NotionFormat | null
  quantity: number | null
  length: number | null
  meters: number | null
  width: number | null
  details: Record<string, string>
}

export async function importNotion(url: string) {
  const { site, notion } = await readStore<{ notion: ImportedNotion }>(
    'notion',
    url,
  )
  const { imageUrl, ...values } = notion
  const prefill: Partial<NotionInput> = given(values)
  return { site, imageUrl, prefill }
}
