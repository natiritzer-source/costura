import { useId, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../components/classes.ts'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import SizeFields, { type SizeDraft } from '../features/people/SizeFields.tsx'
import { updatePerson, usePerson } from '../features/people/api.ts'
import type { Person } from '../features/people/types.ts'

function EditForm({ person }: { person: Person }) {
  const id = useId()
  const navigate = useNavigate()
  const [name, setName] = useState(person.name)
  const [isMe, setIsMe] = useState(person.isMe)
  const [notes, setNotes] = useState(person.notes)
  const [size, setSize] = useState<SizeDraft>({
    size: person.size,
    sizeTable: person.sizeTable,
  })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return setError('Escribe el nombre.')
    setSaving(true)
    setError(null)
    try {
      await updatePerson(person.id, {
        ...toInput(person),
        name: name.trim(),
        isMe,
        notes,
        ...size,
      })
      navigate(`/medidas/${person.id}`)
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <section className={`${card} space-y-4 p-5`}>
        <div className="space-y-1">
          <label htmlFor={`${id}-name`} className="font-medium">
            Nombre
          </label>
          <input
            id={`${id}-name`}
            className={input}
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            checked={isMe}
            onChange={(e) => setIsMe(e.target.checked)}
          />
          Soy yo
        </label>
        <p className="text-sm text-muted">
          Solo una persona puede ser «yo»: si marcas esta, la otra deja de
          serlo.
        </p>
        <SizeFields value={size} onChange={setSize} />
        <div className="space-y-1">
          <label htmlFor={`${id}-notes`} className="font-medium">
            Notas
          </label>
          <textarea
            id={`${id}-notes`}
            className={`${input} min-h-28`}
            value={notes}
            maxLength={5000}
            placeholder="Ajustes que siempre haces, cómo le gusta la ropa, talles que le quedan bien…"
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </section>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex gap-2">
        <button type="submit" className={buttonPrimary} disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <Link to={`/medidas/${person.id}`} className={buttonSecondary}>
          Cancelar
        </Link>
      </div>
    </form>
  )
}

export default function PersonEditPage() {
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
            Editar {state.item.name}
          </h1>
          <EditForm person={state.item} />
        </>
      )}
    </Page>
  )
}
