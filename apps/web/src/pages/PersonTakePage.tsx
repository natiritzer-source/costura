import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { buttonPrimary, buttonSecondary } from '../components/classes.ts'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import MeasureFields from '../features/people/MeasureFields.tsx'
import { updatePerson, usePerson } from '../features/people/api.ts'
import { buildTake, draftFrom } from '../features/people/takeDraft.ts'
import { currentTake } from '../features/people/takes.ts'
import type { Person } from '../features/people/types.ts'

function TakeForm({ person }: { person: Person }) {
  const navigate = useNavigate()
  const last = currentTake(person.takes)
  const [draft, setDraft] = useState(() => draftFrom(last))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const built = buildTake(draft)
    if ('error' in built) return setError(built.error)
    if (!built.take) return setError('Anota al menos una medida.')
    setSaving(true)
    try {
      await updatePerson(person.id, {
        ...toInput(person),
        takes: [...person.takes, built.take],
      })
      navigate(`/medidas/${person.id}`)
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <MeasureFields draft={draft} onChange={setDraft} fromLast={!!last} />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex gap-2">
        <button type="submit" className={buttonPrimary} disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar medidas'}
        </button>
        <Link to={`/medidas/${person.id}`} className={buttonSecondary}>
          Cancelar
        </Link>
      </div>
    </form>
  )
}

export default function PersonTakePage() {
  const { id } = useParams()
  const state = usePerson(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Esta persona no existe"
        to="/medidas"
        label="Ir a Medidas"
      />
    )
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <>
          <h1 className="text-3xl font-bold tracking-tight">
            Tomar medidas de {state.item.name}
          </h1>
          <TakeForm person={state.item} />
        </>
      )}
    </Page>
  )
}
