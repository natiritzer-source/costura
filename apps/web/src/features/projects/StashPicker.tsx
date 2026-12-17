// Search your stash and pick one, add one you still have to buy, or create a new
// one. `StashPanel` is what «Agregar tela» opens; `StashPicker` has its button.
import { useId, useState, type ReactNode } from 'react'
import { Link2 } from 'lucide-react'
import { CloseAdd } from '../../components/AddSection.tsx'
import { Link } from 'react-router-dom'
import { buttonSecondary, card, input } from '../../components/classes.ts'
import type { Photo } from '../../components/common.ts'
import { fileUrl } from '../../lib/api.ts'
import { normalize } from '../fabrics/catalog.ts'
import { useEditing } from './editing.ts'

export type Choice = {
  id: string
  title: string
  detail: string
  photo?: Photo
}

type Props = {
  empty: string
  choices: Choice[]
  onPick: (id: string) => void
  busy: boolean
  // «No la tienes»: add what was typed as something to buy.
  onWanted?: (text: string) => void
  wantedLabel?: string
  createTo?: string
  createLabel?: string
  onClose: () => void
  // Its own close button, where the section's title does not have one.
  closeButton?: boolean
}

export function StashPanel({
  empty,
  choices,
  onPick,
  busy,
  onWanted,
  wantedLabel,
  createTo,
  createLabel,
  onClose,
  closeButton = false,
}: Props) {
  const id = useId()
  const [query, setQuery] = useState('')
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const shown = choices
    .filter((c) =>
      words.every((w) => normalize(`${c.title} ${c.detail}`).includes(w)),
    )
    .slice(0, 8)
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
        {closeButton && <CloseAdd onClick={onClose} />}
      </div>
      {choices.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-muted">Nada coincide en tu inventario.</p>
      ) : (
        <ul className="divide-y divide-line">
          {shown.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                disabled={busy}
                className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-brand-soft"
                onClick={() => {
                  onPick(c.id)
                  onClose()
                }}
              >
                {c.photo ? (
                  <img
                    src={fileUrl(c.photo.thumb)}
                    alt=""
                    className="size-10 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <span
                    className="size-10 shrink-0 rounded-md bg-brand-soft"
                    aria-hidden
                  />
                )}
                <span>
                  <span className="block font-medium">{c.title}</span>
                  {c.detail && (
                    <span className="block text-sm text-muted">{c.detail}</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {(onWanted || createTo) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
          <span className="text-muted">¿No la tienes?</span>
          {onWanted && (
            <button
              type="button"
              className="font-medium text-brand underline disabled:no-underline disabled:opacity-50"
              disabled={busy || !query.trim()}
              title={
                query.trim() ? undefined : 'Escribe arriba qué vas a comprar'
              }
              onClick={() => {
                onWanted(query.trim())
                onClose()
              }}
            >
              {query.trim()
                ? `Agregar «${query.trim()}» por comprar`
                : (wantedLabel ?? 'Agregar por comprar')}
            </button>
          )}
          {createTo && (
            <Link to={createTo} className="font-medium text-brand underline">
              {createLabel}
            </Link>
          )}
        </div>
      )}
    </div>
  )
}

export default function StashPicker({
  label,
  ...panel
}: Omit<Props, 'onClose' | 'closeButton'> & { label: ReactNode }) {
  const [open, setOpen] = useState(false)
  const editing = useEditing()
  if (!editing) return null
  if (open)
    return <StashPanel {...panel} closeButton onClose={() => setOpen(false)} />
  return (
    <button
      type="button"
      className={buttonSecondary}
      onClick={() => setOpen(true)}
      disabled={panel.busy}
    >
      <Link2 className="size-4" aria-hidden />
      {label}
    </button>
  )
}
