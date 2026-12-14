// Looks once for the picture of each pattern's link that has none yet.
import { useEffect, useRef } from 'react'
import { findCover } from './patterns.ts'
import type { ProjectPattern } from './types.ts'

export function useCovers(
  patterns: ProjectPattern[],
  onChange: (change: (l: ProjectPattern[]) => ProjectPattern[]) => void,
) {
  const asked = useRef(new Set<string>())
  useEffect(() => {
    for (const { url, cover } of patterns) {
      if (!url || cover !== null || asked.current.has(url)) continue
      asked.current.add(url)
      findCover(url)
        .then((found) =>
          onChange((l) =>
            l.map((p) =>
              p.url === url && p.cover === null ? { ...p, cover: found } : p,
            ),
          ),
        )
        // No connection: it is tried again the next time the page opens.
        .catch(() => undefined)
    }
  }, [patterns, onChange])
}
