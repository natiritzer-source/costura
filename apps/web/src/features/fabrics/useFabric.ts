import { useEffect, useState } from 'react'
import { getFabric } from './api.ts'
import type { Fabric } from './types.ts'

export type FabricState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; fabric: Fabric }

// Loads one fabric for the detail and edit screens.
export function useFabric(id: string | undefined): FabricState {
  const [state, setState] = useState<FabricState>({ kind: 'loading' })
  useEffect(() => {
    let active = true
    getFabric(id ?? '')
      .then(
        (fabric) =>
          active &&
          setState(fabric ? { kind: 'ok', fabric } : { kind: 'missing' }),
      )
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [id])
  return state
}
