import { useEffect, useId, useState, type FormEvent } from 'react'
import { Plus, Ruler } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../components/classes.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import { createPerson, listPeople } from '../features/people/api.ts'
import { currentTake, longDay } from '../features/people/takes.ts'
import type { Person } from '../features/people/types.ts'
import { useProjects } from '../features/projects/api.ts'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; people: Person[] }

export default function PeopleListPage() {
  const id = useId()
  const navigate = useNavigate()
  const projects = useProjects()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [name, setName] = useState('')
  const [isMe, setIsMe] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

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
  const hasMe = people.some((p) => p.isMe)

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return setError('Escribe el nombre.')
    setSaving(true)
    setError(null)
    try {
      const person = await createPerson({
        name: name.trim(),
        isMe,
        notes: '',
        takes: [],
      })
      navigate(`/medidas/${person.id}`)
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Medidas</h1>
      <p className="text-muted">
        Tus medidas y las de quienes coses, con su historial. Cada persona
        aparece en «Para quién» de tus proyectos.
      </p>

      <form
        onSubmit={add}
        className={`${card} flex flex-wrap items-end gap-3 p-5`}
        noValidate
      >
        <div className="min-w-56 flex-1 space-y-1">
          <label htmlFor={`${id}-name`} className="font-medium">
            Nombre
          </label>
          <input
            id={`${id}-name`}
            className={input}
            value={name}
            maxLength={60}
            placeholder="Por ejemplo «Mamá»"
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        {!hasMe && (
          <label className="flex items-center gap-2 pb-2">
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={isMe}
              onChange={(e) => setIsMe(e.target.checked)}
            />
            Soy yo
          </label>
        )}
        <button type="submit" className={buttonPrimary} disabled={saving}>
          <Plus className="size-5" aria-hidden />
          Agregar persona
        </button>
        {error && (
          <div className="w-full">
            <ErrorMessage>{error}</ErrorMessage>
          </div>
        )}
      </form>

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
        <div className={`${card} p-10 text-center`}>
          <p className="text-lg font-medium">Todavía no hay nadie.</p>
          <p className="text-muted">
            Empieza por ti: marca «Soy yo» y toma tus medidas.
          </p>
        </div>
      )}
      {people.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {people.map((p) => {
            const take = currentTake(p.takes)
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
                    <Ruler className="size-5" aria-hidden />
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
