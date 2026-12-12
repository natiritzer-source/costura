// «Agregar tela» / «Agregar mercería»: search your stash and pick one.
import { useId, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { buttonSecondary, card, input } from '../../components/classes.ts'
import { normalize } from '../fabrics/catalog.ts'

export type Choice = { id: string; title: string; detail: string }

type Props = {
  label: string
  empty: string
  choices: Choice[]
  onPick: (id: string) => void
  busy: boolean
}

export default function StashPicker({
  label,
  empty,
  choices,
  onPick,
  busy,
}: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const shown = choices
    .filter((c) =>
      words.every((w) => normalize(`${c.title} ${c.detail}`).includes(w)),
    )
    .slice(0, 8)

  if (!open)
    return (
      <button
        type="button"
        className={buttonSecondary}
        onClick={() => setOpen(true)}
        disabled={busy}
      >
        <Plus className="size-4" aria-hidden />
        {label}
      </button>
    )
  return (
    <div className={`${card} space-y-3 p-3`}>
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">
          Buscar
        </label>
        <input
          id={id}
          type="search"
          autoFocus
          className={input}
          value={query}
          placeholder="Buscar"
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          className={buttonSecondary}
          aria-label="Cerrar"
          onClick={() => setOpen(false)}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {choices.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-muted">Nada coincide.</p>
      ) : (
        <ul className="divide-y divide-line">
          {shown.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                disabled={busy}
                className="w-full rounded-md px-2 py-2 text-left hover:bg-brand-soft"
                onClick={() => {
                  onPick(c.id)
                  setOpen(false)
                  setQuery('')
                }}
              >
                <span className="block font-medium">{c.title}</span>
                {c.detail && (
                  <span className="block text-sm text-muted">{c.detail}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
