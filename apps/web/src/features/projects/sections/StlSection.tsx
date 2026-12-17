// The STL section of a 3D project (CO-87): its models and their files, the
// pieces to print and how it is printed, in one card.
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import AddSection from '../../../components/AddSection.tsx'
import { buttonSecondary, input, itemBox } from '../../../components/classes.ts'
import { newPiece, PIECE_LABELS, piecesText } from '../print3d.ts'
import { Remove, SavedInput } from '../RowInputs.tsx'
import { PIECE_STATES } from '../types.ts'
import { Section, type SectionProps } from './shared.tsx'
import { amount, numberText, parseNumber, replace } from './numbers.ts'
import { useEditing, useReportTyped, type TypedKind } from '../editing.ts'
import ModelList from '../ModelList.tsx'

// A name typed, and «Agregar»; for pieces.
function AddForm({
  label,
  placeholder,
  busy,
  onAdd,
  extra,
  typedKind,
}: {
  label: string
  placeholder: string
  busy: boolean
  onAdd: (text: string) => void
  extra?: ReactNode
  typedKind?: TypedKind
}) {
  const id = useId()
  const [text, setText] = useState('')
  useReportTyped(typedKind ?? null, text)
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    onAdd(text.trim())
    setText('')
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <div className="min-w-48 flex-1">
        <label htmlFor={id} className="text-sm text-muted">
          {label}
        </label>
        <input
          id={id}
          className={input}
          value={text}
          maxLength={500}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <button type="submit" className={buttonSecondary} disabled={busy}>
        Agregar
      </button>
      {extra}
    </form>
  )
}

export default function StlSection({
  project,
  busy,
  save,
  onUploading,
}: SectionProps & {
  onUploading?: (uploading: boolean) => void
}) {
  const pieces = piecesText(project.pieces)
  const editing = useEditing()
  return (
    <Section title="STL">
      <ModelList
        models={project.models}
        busy={busy}
        onChange={(change) => save((cur) => ({ models: change(cur.models) }))}
        onUploading={onUploading}
      />
      <div
        role="group"
        aria-label="Piezas"
        className="space-y-4 border-t border-line pt-4"
      >
        <AddSection
          title="Piezas"
          addLabel="Agregar pieza"
          busy={busy}
          has={project.pieces.length > 0}
          canAdd={project.pieces.length < 100}
          hint="Las partes que vas a imprimir, para ir marcando cuáles salieron."
          form={() => (
            <AddForm
              label="Nombre de la pieza"
              typedKind="piece"
              placeholder="Por ejemplo «Tapa»"
              busy={busy}
              onAdd={(name) =>
                save((cur) => ({ pieces: [...cur.pieces, newPiece(name)] }))
              }
            />
          )}
        >
          {pieces && (
            <p className="text-sm text-muted" aria-live="polite">
              {pieces}
            </p>
          )}
          <ul className="space-y-2">
            {project.pieces.map((p, i) => {
              const set = (change: Partial<typeof p>) =>
                save((cur) => ({
                  pieces: replace(cur.pieces, i, {
                    ...cur.pieces[i],
                    ...change,
                  }),
                }))
              return (
                <li
                  key={p.id}
                  className={`${itemBox} flex flex-wrap items-end gap-2`}
                >
                  <SavedInput
                    label="Pieza"
                    className="min-w-40 flex-1"
                    value={p.name}
                    maxLength={120}
                    onSave={(v) => (v.trim() ? set({ name: v.trim() }) : false)}
                  />
                  <SavedInput
                    label="Cuántas"
                    className="w-20"
                    inputMode="decimal"
                    value={String(p.quantity)}
                    onSave={(v) => {
                      const n = parseNumber(v)
                      if (!n || !Number.isInteger(n) || n < 1) return false
                      set({ quantity: n })
                    }}
                  />
                  <div className="space-y-1">
                    <label
                      htmlFor={`piece-${p.id}`}
                      className="text-sm text-muted"
                    >
                      Estado
                    </label>
                    {!editing ? (
                      <p>{PIECE_LABELS[p.state]}</p>
                    ) : (
                      <select
                        id={`piece-${p.id}`}
                        className={input}
                        value={p.state}
                        disabled={busy}
                        onChange={(e) =>
                          set({
                            state:
                              PIECE_STATES.find((s) => s === e.target.value) ??
                              'todo',
                          })
                        }
                      >
                        {PIECE_STATES.map((s) => (
                          <option key={s} value={s}>
                            {PIECE_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <Remove
                    label={`Quitar ${p.name}`}
                    busy={busy}
                    onClick={() =>
                      save((cur) => ({
                        pieces: cur.pieces.filter((_, j) => j !== i),
                      }))
                    }
                  />
                </li>
              )
            })}
          </ul>
        </AddSection>
      </div>
      <div
        role="group"
        aria-label="Impresión"
        className="space-y-4 border-t border-line pt-4"
      >
        <h2 className="text-lg font-semibold">Impresión</h2>
        <div className="flex flex-wrap items-end gap-3">
          <SavedInput
            label="Impresora"
            className="min-w-48 flex-1"
            value={project.printer}
            maxLength={80}
            onSave={(v) => save(() => ({ printer: v.trim() }))}
          />
          <SavedInput
            label="Horas de impresión"
            className="w-40"
            inputMode="decimal"
            value={numberText(project.printHours)}
            onSave={(v) => amount(v, (n) => save(() => ({ printHours: n })))}
          />
        </div>
        <SavedInput
          label="Ajustes (capa, relleno, soportes, placa…)"
          multiline
          value={project.printSettings}
          maxLength={1000}
          onSave={(v) => save(() => ({ printSettings: v }))}
        />
      </div>
    </Section>
  )
}
