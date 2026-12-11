import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonPrimary, buttonSecondary, input } from '../components/classes.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import { listFabrics } from '../features/fabrics/api.ts'
import { normalize } from '../features/fabrics/catalog.ts'
import {
  compositionText,
  fabricTitle,
  sizeText,
  typeLabel,
} from '../features/fabrics/format.ts'
import type { Fabric } from '../features/fabrics/types.ts'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; fabrics: Fabric[] }

const haystack = (f: Fabric) =>
  normalize(
    [
      typeLabel(f.type),
      f.type,
      f.color,
      compositionText(f.composition),
      f.store,
      f.notes,
    ].join(' '),
  )

export default function FabricsListPage() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [query, setQuery] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    listFabrics()
      .then((fabrics) => active && setState({ kind: 'ok', fabrics }))
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [attempt])

  const words = normalize(query).split(/\s+/).filter(Boolean)
  const fabrics = state.kind === 'ok' ? state.fabrics : []
  const shown = fabrics.filter((f) =>
    words.every((w) => haystack(f).includes(w)),
  )

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Mis telas</h1>
        <Link to="/telas/nueva" className={buttonPrimary}>
          Agregar tela
        </Link>
      </div>

      {state.kind === 'loading' && (
        <p className="text-stone-600">Cargando tus telas…</p>
      )}
      {state.kind === 'error' && (
        <div className="space-y-3">
          <ErrorMessage>{state.message}</ErrorMessage>
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setAttempt((n) => n + 1)}
          >
            Reintentar
          </button>
        </div>
      )}

      {state.kind === 'ok' && fabrics.length === 0 && (
        <div className="space-y-3 rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-lg">Todavía no has cargado telas.</p>
          <p className="text-stone-600">
            Cárgalas para saber qué tienes antes de comprar más.
          </p>
          <Link to="/telas/nueva" className={buttonPrimary}>
            Agregar tu primera tela
          </Link>
        </div>
      )}

      {state.kind === 'ok' && fabrics.length > 0 && (
        <>
          <div className="space-y-1">
            <label htmlFor="search" className="font-medium text-stone-800">
              Buscar
            </label>
            <input
              id="search"
              type="search"
              className={input}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="lino azul, algodón, nombre de la tienda…"
            />
            <p className="text-sm text-stone-500" aria-live="polite">
              {shown.length === fabrics.length
                ? `${fabrics.length} telas`
                : `${shown.length} de ${fabrics.length} telas`}
            </p>
          </div>

          {shown.length === 0 ? (
            <div className="space-y-3 rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center">
              <p>Ninguna tela coincide con «{query}».</p>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => setQuery('')}
              >
                Limpiar búsqueda
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white">
              {shown.map((f) => (
                <li key={f.id}>
                  <Link
                    to={`/telas/${f.id}`}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 hover:bg-stone-50"
                  >
                    <span>
                      <span className="font-medium">{fabricTitle(f)}</span>
                      {f.composition.length > 0 && (
                        <span className="text-stone-600">
                          {' '}
                          · {compositionText(f.composition)}
                        </span>
                      )}
                    </span>
                    <span className="text-sm text-stone-600">
                      {[sizeText(f), f.store].filter(Boolean).join(' · ')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Page>
  )
}
