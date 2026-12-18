import { useEffect, useState } from 'react'
import { Cat, Dog, Plus, Ruler } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonPrimary, buttonSecondary, card } from '../components/classes.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import { listPeople } from '../features/people/api.ts'
import { sizeOf } from '../features/people/sizes.ts'
import { currentTake, longDay } from '../features/people/takes.ts'
import type { Person } from '../features/people/types.ts'
import { useProjects } from '../features/projects/api.ts'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; people: Person[] }

export default function PeopleListPage() {
  const projects = useProjects()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    listPeople()
      .then((people) => active && setState({ kind: 'ok', people }))
      .catch(
        (e: Error) => active && setState({ kind: 'error', message: e.message }),
      )
    return () => {
      active = false
    }
  }, [attempt])

  const people =
    state.kind === 'ok'
      ? [...state.people].sort(
          (a, b) =>
            Number(b.isMe) - Number(a.isMe) ||
            a.name.localeCompare(b.name, 'es'),
        )
      : []
  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Medidas</h1>
        <Link to="/medidas/nueva" className={buttonPrimary}>
          <Plus className="size-5" aria-hidden />
          Agregar
        </Link>
      </div>
      <p className="text-muted">
        Tus medidas, las de quienes coses y las de tus gatos y perros, con su
        historial. Cada uno aparece en «Para quién» de tus proyectos.
      </p>

      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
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
      {state.kind === 'ok' && people.length === 0 && (
        <div className={`${card} space-y-3 p-10 text-center`}>
          <p className="text-lg font-medium">Todavía no hay nadie.</p>
          <p className="text-muted">
            Empieza por ti: agrega una persona, marca «Soy yo» y anota tus
            medidas.
          </p>
          <Link to="/medidas/nueva" className={buttonPrimary}>
            Agregar la primera
          </Link>
        </div>
      )}
      {people.length > 0 && (
        <ul className="grid auto-rows-fr gap-3 md:grid-cols-2">
          {people.map((p) => {
            const take = currentTake(p.takes)
            const size = sizeOf(p)
            const count = projects.filter((x) =>
              x.madeFor.includes(p.id),
            ).length
            return (
              <li key={p.id} className="flex">
                <Link
                  to={`/medidas/${p.id}`}
                  className={`${card} flex w-full items-center gap-4 p-4 transition hover:border-brand`}
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    {p.kind === 'cat' ? (
                      <Cat className="size-5" aria-label="Gato" />
                    ) : p.kind === 'dog' ? (
                      <Dog className="size-5" aria-label="Perro" />
                    ) : (
                      <Ruler className="size-5" aria-hidden />
                    )}
                  </span>
                  <span>
                    <span className="block font-semibold">
                      {p.name}
                      {p.isMe && (
                        <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">
                          Yo
                        </span>
                      )}
                    </span>
                    {size && (
                      <span className="block text-sm">
                        Talle {size.text}
                        {size.byEye && ' (a ojo)'}
                      </span>
                    )}
                    <span className="block text-sm text-muted">
                      {take
                        ? `Medidas del ${longDay(take.date)}`
                        : 'Sin medidas'}
                      {count > 0 &&
                        ` · ${count} ${count === 1 ? 'proyecto' : 'proyectos'}`}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Page>
  )
}
