// «Para quién»: pick people with checkboxes, or add a new one by name.
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { buttonSecondary, input } from '../../components/classes.ts'
import type { Person } from './types.ts'

type Props = {
  people: Person[]
  value: string[]
  onChange: (ids: string[]) => void
  onAdd: (name: string) => Promise<Person>
}

export default function PeoplePicker({
  people,
  value,
  onChange,
  onAdd,
}: Props) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id],
    )

  async function add() {
    const clean = name.trim()
    if (!clean) return
    const existing = people.find(
      (p) => p.name.toLowerCase() === clean.toLowerCase(),
    )
    if (existing) {
      if (!value.includes(existing.id)) onChange([...value, existing.id])
      setName('')
      return
    }
    setBusy(true)
    setError('')
    try {
      const person = await onAdd(clean)
      onChange([...value, person.id])
      setName('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 font-medium">Para quién</legend>
      {people.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {people.map((p) => (
            <label
              key={p.id}
              className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-sm ${
                value.includes(p.id)
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-line bg-card'
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={value.includes(p.id)}
                onChange={() => toggle(p.id)}
              />
              {p.name}
              {p.isMe && ' (yo)'}
            </label>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <label htmlFor="new-person" className="sr-only">
          Nombre de la persona
        </label>
        <input
          id="new-person"
          className={input}
          value={name}
          maxLength={60}
          placeholder="Agregar persona, por ejemplo «Mamá»"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void add()
            }
          }}
        />
        <button
          type="button"
          className={buttonSecondary}
          disabled={busy || !name.trim()}
          onClick={() => void add()}
        >
          <Plus className="size-5" aria-hidden />
          Agregar
        </button>
      </div>
      {error && (
        <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
      )}
    </fieldset>
  )
}
