// Looks once for the picture of each link that has none yet.
import { useEffect, useRef } from 'react'
import { findCover } from './patterns.ts'
import type { Linked } from './types.ts'
import { useEditing } from './editing.ts'

export function useCovers<T extends Linked>(
  items: T[],
  onChange: (change: (l: T[]) => T[]) => void,
) {
  const asked = useRef(new Set<string>())
  // While seeing a project it would change it without anyone editing.
  const editing = useEditing()
  useEffect(() => {
    if (!editing) return
    for (const { url, cover } of items) {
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
  }, [items, onChange, editing])
}
