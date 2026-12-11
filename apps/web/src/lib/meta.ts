import { useEffect, useState } from 'react'
import { getMeta, type Meta } from './api.ts'

// Places and tags already used, to suggest them in forms. Empty if it fails.
export function useMeta(): Meta {
  const [meta, setMeta] = useState<Meta>({ locations: [], tags: [] })
  useEffect(() => {
    let active = true
    getMeta()
      .then((m) => active && setMeta(m))
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])
  return meta
}
