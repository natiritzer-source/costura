// «Analizar» the project's link (CO-88): the server reads the page (see
// apps/server/src/import/project-page.ts, where `ImportedProject` comes from:
// change both together) and what it says fills what is still empty.
import { request } from '../../lib/api.ts'
import { newPattern } from './patterns.ts'
import { MAX_PATTERNS, type ProjectInput } from './types.ts'

export type ImportedProject = {
  title: string
  description: string
  imageUrl: string
}

export const importProject = (url: string) =>
  request<{ site: string; page: ImportedProject }>('/api/import/project', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })

// Only what is empty is filled. Sewing and knitting take the page as their
// pattern; a 3D project's models come from their files (CO-90).
export function withPage(
  p: ProjectInput,
  page: ImportedProject,
  url: string,
): ProjectInput {
  const next = { ...p }
  if (!next.title.trim() && page.title) next.title = page.title
  if (!next.description.trim() && page.description)
    next.description = page.description
  if (
    next.craft !== 'print3d' &&
    next.patterns.length < MAX_PATTERNS &&
    !next.patterns.some((x) => x.url === url)
  ) {
    const pattern = newPattern(url)
    if (page.title) pattern.name = page.title
    next.patterns = [...next.patterns, pattern]
  }
  return next
}
