// Everything about a person on one page: name, notes, size and measurements.
import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../../components/classes.ts'
import { ErrorMessage } from '../../components/ui.tsx'
import MeasureFields from './MeasureFields.tsx'
import SizeFields, { type SizeDraft } from './SizeFields.tsx'
import { draftFrom, saveTake } from './takeDraft.ts'
import { currentTake } from './takes.ts'
import { groupsFor, KIND_LABELS } from './measures.ts'
import { KINDS, type Kind, type Person, type PersonInput } from './types.ts'

export default function PersonForm({
  person,
  submitLabel,
  cancelTo,
  onSave,
}: {
  person?: Person // without it, a new one
  submitLabel: string
  cancelTo: string
  onSave: (input: PersonInput) => Promise<void>
}) {
  const id = useId()
  const last = currentTake(person?.takes ?? [])
  const [name, setName] = useState(person?.name ?? '')
  const [kind, setKind] = useState<Kind>(person?.kind ?? 'person')
  const pet = kind !== 'person'
  const [isMe, setIsMe] = useState(person?.isMe ?? false)
  const [notes, setNotes] = useState(person?.notes ?? '')
  const [size, setSize] = useState<SizeDraft>({
    size: person?.size ?? '',
    sizeTable: person?.sizeTable ?? null,
  })
  const [initial] = useState(() => draftFrom(last))
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!name.trim()) return setError('Escribe el nombre.')
    // Only the measures of what it is: switching to «Gato» drops a bust.
    const keys = new Set<string>(
      groupsFor(kind).flatMap((g) => g.measures.map((m) => m.key)),
    )
    const own = {
      ...draft,
      values: Object.fromEntries(
        Object.entries(draft.values).filter(([k]) => keys.has(k)),
      ),
    }
    const saved = saveTake(person?.takes ?? [], initial, own)
    if ('error' in saved) return setError(saved.error)
    setSaving(true)
    try {
      await onSave({
        name: name.trim(),
        kind,
        isMe: pet ? false : isMe,
        notes,
        ...(pet ? { size: size.size, sizeTable: null } : size),
        ...saved,
      })
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <section className={`${card} space-y-4 p-5`}>
        <fieldset className="space-y-2">
          <legend className="font-medium">Quién es</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {KINDS.map((k) => (
              <label key={k} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`${id}-kind`}
                  className="accent-brand"
                  checked={kind === k}
                  onChange={() => setKind(k)}
                />
                {KIND_LABELS[k]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-1">
          <label htmlFor={`${id}-name`} className="font-medium">
            Nombre
          </label>
          <input
            id={`${id}-name`}
            className={input}
            value={name}
            maxLength={60}
            placeholder={pet ? 'Por ejemplo «Michi»' : 'Por ejemplo «Mamá»'}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        {!pet && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={isMe}
              onChange={(e) => setIsMe(e.target.checked)}
            />
            Soy yo
          </label>
        )}
        {person && !pet && (
          <p className="text-sm text-muted">
            Solo una persona puede ser «yo»: si marcas esta, la otra deja de
            serlo.
          </p>
        )}
        <div className="space-y-1">
          <label htmlFor={`${id}-notes`} className="font-medium">
            Notas
          </label>
          <textarea
            id={`${id}-notes`}
            className={`${input} min-h-28`}
            value={notes}
            maxLength={5000}
            placeholder={
              pet
                ? 'Qué ropa tolera, alergias, talle que le queda bien…'
                : 'Ajustes que siempre haces, cómo le gusta la ropa, talles que le quedan bien…'
            }
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </section>

      <h2 className="text-2xl font-bold tracking-tight">
        {pet ? 'Medidas' : 'Medidas y talle'}
      </h2>
      {!pet && (
        <section className={`${card} p-5`} aria-label="Talle">
          <SizeFields value={size} measures={draft.values} onChange={setSize} />
        </section>
      )}
      <MeasureFields
        kind={kind}
        draft={draft}
        onChange={setDraft}
        lastDate={last?.date}
      />

      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex gap-2">
        <button type="submit" className={buttonPrimary} disabled={saving}>
          {saving ? 'Guardando…' : submitLabel}
        </button>
        <Link to={cancelTo} className={buttonSecondary}>
          Cancelar
        </Link>
      </div>
    </form>
  )
}
