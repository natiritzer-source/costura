import { useEffect, useState } from 'react'
import { getHealth, type Health } from '../api/client.ts'

type State =
  { kind: 'loading' } | { kind: 'ok'; health: Health } | { kind: 'error' }

export default function HomePage() {
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    getHealth(controller.signal)
      .then((health) => setState({ kind: 'ok', health }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error)
          setState({ kind: 'error' })
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <main className="mx-auto max-w-xl space-y-6 px-6 py-16">
      <h1 className="text-4xl font-semibold text-brand">Costura</h1>
      <p className="text-stone-600">
        El espacio de trabajo está listo. Las pantallas de la plataforma van en
        apps/web/src/pages.
      </p>
      {state.kind === 'loading' && <p>Conectando con el server…</p>}
      {state.kind === 'ok' && (
        <p
          role="status"
          data-testid="server-status"
          className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-green-800"
        >
          Server conectado · versión {state.health.version}
        </p>
      )}
      {state.kind === 'error' && (
        <p
          role="alert"
          data-testid="server-status"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-800"
        >
          No se pudo conectar con el server. Revisá que esté corriendo con npm
          run dev.
        </p>
      )}
    </main>
  )
}
