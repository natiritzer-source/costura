// What projects used from the stash, and what is left. Nothing is subtracted
// from the fabric itself: what is left is always «bought minus used», so fixing
// or deleting a project fixes it too.
import type { Project } from './types.ts'

type Using = Pick<Project, 'id' | 'title' | 'fabrics' | 'notions'>

const round = (n: number) => Math.round(n * 100) / 100

export const usedMeters = (fabricId: string, projects: Using[]) =>
  round(
    projects
      .flatMap((p) => p.fabrics)
      .filter((f) => f.fabricId === fabricId)
      .reduce((sum, f) => sum + (f.usedMeters ?? 0), 0),
  )

export const usedAmount = (notionId: string, projects: Using[]) =>
  round(
    projects
      .flatMap((p) => p.notions)
      .filter((n) => n.notionId === notionId)
      .reduce((sum, n) => sum + (n.usedAmount ?? 0), 0),
  )

// What is left of `total` after `used`; `over` is how much more than bought was used.
export function remaining(total: number | null, used: number) {
  if (total === null) return null
  return {
    left: round(Math.max(0, total - used)),
    over: round(Math.max(0, used - total)),
  }
}

export function projectsUsing<P extends Using>(
  id: string,
  kind: 'fabric' | 'notion',
  projects: P[],
): P[] {
  return projects.filter((p) =>
    kind === 'fabric'
      ? p.fabrics.some((f) => f.fabricId === id)
      : p.notions.some((n) => n.notionId === id),
  )
}
