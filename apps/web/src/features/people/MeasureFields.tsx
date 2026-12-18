// The date, every measurement with its guide, and your own measures.
import { useId, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { card, iconButton, input, itemBox } from '../../components/classes.ts'
import AddSection from '../../components/AddSection.tsx'
import { groupsFor } from './measures.ts'
import type { TakeDraft } from './takeDraft.ts'
import { longDay } from './takes.ts'
import type { Kind } from './types.ts'

export default function MeasureFields({
  draft,
  onChange,
  lastDate,
  kind = 'person',
}: {
  kind?: Kind
  draft: TakeDraft
  onChange: (next: TakeDraft) => void
  lastDate?: string // of the take it starts from
}) {
  const id = useId()
  const { custom } = draft
  // The row just added, to write in it at once.
  const [added, setAdded] = useState<number | null>(null)
  const setCustom = (next: TakeDraft['custom']) =>
    onChange({ ...draft, custom: next })

  return (
    <>
      <section className={`${card} space-y-3 p-5`}>
        <div className="max-w-xs space-y-1">
          <label htmlFor={`${id}-date`} className="font-medium">
            Fecha
          </label>
          <input
            id={`${id}-date`}
            type="date"
            className={input}
            value={draft.date}
            onChange={(e) => onChange({ ...draft, date: e.target.value })}
          />
        </div>
        <p className="text-sm text-muted">
          {kind === 'person'
            ? 'Todo en centímetros. Mide sobre ropa interior o ropa fina, con la cinta firme pero sin apretar. Deja vacío lo que no midas.'
            : 'Todo en centímetros, con una cinta blanda, de pie y tranquilo. Un premio ayuda. Deja vacío lo que no midas.'}
        </p>
        {lastDate && (
          <p className="text-sm text-muted">
            {draft.date === lastDate
              ? `Estas son las del ${longDay(lastDate)}: si cambias alguna, se corrige. Si la mediste otro día, cambia la fecha y estas quedan en el historial.`
              : `Empieza con las del ${longDay(lastDate)}. Si cambias alguna, se guardan con la fecha de arriba y las anteriores quedan en el historial. Para corregir las anteriores, pon su fecha.`}
          </p>
        )}
      </section>

      {groupsFor(kind).map((g) => (
        <fieldset key={g.label} className={`${card} space-y-4 p-5`}>
          <legend className="sr-only">{g.label}</legend>
          <h2 className="text-lg font-semibold" aria-hidden>
            {g.label}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {g.measures.map((m) => (
              <div key={m.key} className="space-y-1">
                <label htmlFor={`${id}-${m.key}`} className="font-medium">
                  {m.label} (cm)
                </label>
                <input
                  id={`${id}-${m.key}`}
                  className={input}
                  inputMode="decimal"
                  value={draft.values[m.key] ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...draft,
                      values: { ...draft.values, [m.key]: e.target.value },
                    })
                  }
                />
                <p className="text-sm text-muted">{m.guide}</p>
              </div>
            ))}
          </div>
        </fieldset>
      ))}

      <section className={`${card} space-y-4 p-5`} aria-label="Medidas propias">
        <AddSection
          title="Medidas propias"
          addLabel="Agregar medida propia"
          has={custom.length > 0}
          canAdd={custom.length < 30}
          hint={
            kind === 'person'
              ? 'Lo que no está en la lista: largo de falda que te gusta, contorno de cabeza…'
              : 'Lo que no está en la lista: contorno de cabeza, largo de cola…'
          }
          onAdd={() => {
            setAdded(custom.length)
            setCustom([...custom, { name: '', value: '' }])
          }}
        >
          {custom.map((c, i) => (
            <div
              key={i}
              className={`${itemBox} flex flex-wrap items-end gap-2`}
            >
              <div className="min-w-48 flex-1 space-y-1">
                <label htmlFor={`${id}-cn${i}`} className="text-sm text-muted">
                  Nombre de la medida
                </label>
                <input
                  id={`${id}-cn${i}`}
                  autoFocus={i === added}
                  className={input}
                  maxLength={40}
                  value={c.name}
                  onChange={(e) =>
                    setCustom(
                      custom.map((x, j) =>
                        j === i ? { ...x, name: e.target.value } : x,
                      ),
                    )
                  }
                />
              </div>
              <div className="w-32 space-y-1">
                <label htmlFor={`${id}-cv${i}`} className="text-sm text-muted">
                  Centímetros
                </label>
                <input
                  id={`${id}-cv${i}`}
                  className={input}
                  inputMode="decimal"
                  value={c.value}
                  onChange={(e) =>
                    setCustom(
                      custom.map((x, j) =>
                        j === i ? { ...x, value: e.target.value } : x,
                      ),
                    )
                  }
                />
              </div>
              <button
                type="button"
                className={iconButton}
                aria-label={`Quitar ${c.name || 'la medida propia'}`}
                onClick={() => setCustom(custom.filter((_, j) => j !== i))}
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          ))}
        </AddSection>
      </section>
    </>
  )
}
