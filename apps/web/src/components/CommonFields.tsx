// Price, purchase date, where it is kept and tags: the same in every section.
import { useId, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useMeta } from '../lib/meta.ts'
import { input } from './classes.ts'
import type { CommonDraft } from './commonDraft.ts'

export function TagInput({
  id,
  tags,
  suggestions,
  onChange,
}: {
  id: string
  tags: string[]
  suggestions: string[]
  onChange: (t: string[]) => void
}) {
  const [text, setText] = useState('')
  const add = () => {
    const tag = text.trim().replace(/,$/, '').trim()
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
    setText('')
  }
  return (
    <div className="space-y-2">
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <li
              key={t}
              className="flex items-center gap-1 rounded-full bg-brand-soft py-0.5 pr-1 pl-3 text-sm text-brand"
            >
              {t}
              <button
                type="button"
                aria-label={`Quitar la etiqueta ${t}`}
                onClick={() => onChange(tags.filter((x) => x !== t))}
                className="rounded-full p-0.5 hover:bg-card"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        className={input}
        list={`${id}-list`}
        value={text}
        maxLength={30}
        placeholder="Escribe y pulsa Enter"
        onChange={(e) =>
          e.target.value.endsWith(',')
            ? (setText(e.target.value), setTimeout(add))
            : setText(e.target.value)
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            add()
          }
        }}
        onBlur={add}
      />
      <datalist id={`${id}-list`}>
        {suggestions
          .filter((s) => !tags.includes(s))
          .map((s) => (
            <option key={s} value={s} />
          ))}
      </datalist>
    </div>
  )
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  )
}

export default function CommonFields({
  value,
  onChange,
  priceLabel = 'Precio',
  priceHint = 'Lo que pagaste en total.',
  part,
}: {
  value: CommonDraft
  onChange: (v: CommonDraft) => void
  priceLabel?: string
  priceHint?: string
  // Only the purchase or only where it is kept, for a form in groups.
  part?: 'purchase' | 'storage'
}) {
  const id = useId()
  const meta = useMeta()
  const set = (change: Partial<CommonDraft>) =>
    onChange({ ...value, ...change })
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {part !== 'storage' && (
        <>
          <Field label={priceLabel} htmlFor={`${id}-price`} hint={priceHint}>
            <input
              id={`${id}-price`}
              className={input}
              inputMode="decimal"
              value={value.price}
              onChange={(e) => set({ price: e.target.value })}
            />
          </Field>
          <Field label="Fecha de compra" htmlFor={`${id}-date`}>
            <input
              id={`${id}-date`}
              type="date"
              className={input}
              value={value.purchasedAt}
              onChange={(e) => set({ purchasedAt: e.target.value })}
            />
          </Field>
        </>
      )}
      {part !== 'purchase' && (
        <>
          <Field
            label="Dónde lo guardas"
            htmlFor={`${id}-location`}
            hint="Por ejemplo «Caja azul» o «Cajón del escritorio»."
          >
            <input
              id={`${id}-location`}
              className={input}
              list={`${id}-locations`}
              maxLength={60}
              value={value.location}
              onChange={(e) => set({ location: e.target.value })}
            />
            <datalist id={`${id}-locations`}>
              {meta.locations.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
          </Field>
          <Field
            label="Etiquetas"
            htmlFor={`${id}-tags`}
            hint="Para agrupar: «verano», «para mamá»…"
          >
            <TagInput
              id={`${id}-tags`}
              tags={value.tags}
              suggestions={meta.tags}
              onChange={(tags) => set({ tags })}
            />
          </Field>
        </>
      )}
    </div>
  )
}
