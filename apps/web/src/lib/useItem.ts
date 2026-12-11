import { useEffect, useState } from 'react'

export type ItemState<T> =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; item: T }

// Loads one item (a fabric, a notion…) for the detail and edit screens.
export function useItem<T>(
  load: (id: string) => Promise<T | null>,
  id: string | undefined,
): ItemState<T> {
  const [state, setState] = useState<ItemState<T>>({ kind: 'loading' })
  useEffect(() => {
    let active = true
    load(id ?? '')
      .then(
        (item) =>
          active && setState(item ? { kind: 'ok', item } : { kind: 'missing' }),
      )
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [load, id])
  return state
}
