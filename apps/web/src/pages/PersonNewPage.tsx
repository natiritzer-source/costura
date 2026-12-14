import { useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../components/classes.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import MeasureFields from '../features/people/MeasureFields.tsx'
import SizeFields, { type SizeDraft } from '../features/people/SizeFields.tsx'
import { createPerson } from '../features/people/api.ts'
import { buildTake, emptyDraft } from '../features/people/takeDraft.ts'

export default function PersonNewPage() {
  const id = useId()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [isMe, setIsMe] = useState(false)
  const [notes, setNotes] = useState('')
  const [size, setSize] = useState<SizeDraft>({ size: '', sizeTable: null })
  const [draft, setDraft] = useState(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!name.trim()) return setError('Escribe el nombre.')
    const built = buildTake(draft)
    if ('error' in built) return setError(built.error)
    setSaving(true)
    try {
      const person = await createPerson({
        name: name.trim(),
        isMe,
        notes,
        ...size,
        takes: built.take ? [built.take] : [],
      })
      navigate(`/medidas/${person.id}`)
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Agregar persona</h1>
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
              placeholder="Por ejemplo «Mamá»"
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

        <h2 className="text-2xl font-bold tracking-tight">Medidas</h2>
        <MeasureFields draft={draft} onChange={setDraft} />

        {error && <ErrorMessage>{error}</ErrorMessage>}
        <div className="flex gap-2">
          <button type="submit" className={buttonPrimary} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar persona'}
          </button>
          <Link to="/medidas" className={buttonSecondary}>
            Cancelar
          </Link>
        </div>
      </form>
    </Page>
  )
}
