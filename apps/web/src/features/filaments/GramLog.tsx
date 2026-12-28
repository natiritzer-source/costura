// A spool's grams: what was added and used, with its date, and weighing it on a
// scale (CO-73). Each change is saved at once.
import { useId, useState, type FormEvent } from 'react'
import { Pencil, Scale, Trash2 } from 'lucide-react'
import Select from '../../components/Select.tsx'
import {
  buttonDanger,
  buttonSecondary,
  iconButton,
  input,
} from '../../components/classes.ts'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import { num, weightText } from './format.ts'
import { gramsLeft, sortedLog, weighEntry } from './stock.ts'
import type { Filament, GramEntry } from './types.ts'

type Props = {
  filament: Filament
  used: number // grams used in projects
  busy: boolean
  onSave: (log: GramEntry[]) => Promise<void>
}

const today = () => new Date().toLocaleDateString('sv')
const day = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
const parseNumber = (s: string) => Number(s.trim().replace(',', '.'))

type Draft = {
  kind: GramEntry['kind']
  grams: string
  date: string
  note: string
}
const emptyDraft = (): Draft => ({
  kind: 'used',
  grams: '',
  date: today(),
  note: '',
})

function EntryForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: Draft
  submitLabel: string
  busy: boolean
  onSubmit: (entry: Omit<GramEntry, 'id'>) => Promise<void>
  onCancel?: () => void
}) {
  const id = useId()
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const set = (change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const grams = parseNumber(draft.grams)
    if (!draft.grams.trim() || Number.isNaN(grams) || grams <= 0)
      return setError('Escribe cuántos gramos, por ejemplo 35.')
    if (!draft.date) return setError('Elige la fecha.')
    setError(null)
    try {
      await onSubmit({ ...draft, grams, note: draft.note.trim() })
      setDraft(emptyDraft())
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2" noValidate>
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-32">
          <label
            id={`${id}-kind-label`}
            htmlFor={`${id}-kind`}
            className="text-sm text-muted"
          >
            Qué pasó
          </label>
          <Select
            id={`${id}-kind`}
            value={draft.kind}
            onChange={(v) => set({ kind: v as Draft['kind'] })}
          >
            <option value="used">Usé</option>
            <option value="added">Agregué</option>
          </Select>
        </div>
        <div className="w-24">
          <label htmlFor={`${id}-grams`} className="text-sm text-muted">
            Gramos
          </label>
          <input
            id={`${id}-grams`}
            className={input}
            inputMode="decimal"
            value={draft.grams}
            onChange={(e) => set({ grams: e.target.value })}
          />
        </div>
        <div className="w-40">
          <label htmlFor={`${id}-date`} className="text-sm text-muted">
            Fecha
          </label>
          <input
            id={`${id}-date`}
            type="date"
            className={input}
            value={draft.date}
            onChange={(e) => set({ date: e.target.value })}
          />
        </div>
        <div className="min-w-40 flex-1">
          <label htmlFor={`${id}-note`} className="text-sm text-muted">
            Nota (opcional)
          </label>
          <input
            id={`${id}-note`}
            className={input}
            value={draft.note}
            maxLength={200}
            placeholder="Por ejemplo «Soporte del celular»"
            onChange={(e) => set({ note: e.target.value })}
          />
        </div>
        <button type="submit" className={buttonSecondary} disabled={busy}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className={buttonSecondary} onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </form>
  )
}

function WeighForm({
  filament,
  used,
  busy,
  onSave,
}: {
  filament: Filament
  used: number
  busy: boolean
  onSave: (entry: Omit<GramEntry, 'id'>) => Promise<void>
}) {
  const id = useId()
  const [scale, setScale] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Weighing needs the empty spool's weight; the form no longer asks it.
  if (filament.spoolGrams === null) return null

  async function submit(event: FormEvent) {
    event.preventDefault()
    const grams = parseNumber(scale)
    if (!scale.trim() || Number.isNaN(grams) || grams < 0)
      return setError('Escribe lo que marca la balanza, en gramos.')
    setError(null)
    const entry = weighEntry(filament, grams, today(), used)
    if (!entry) return setMessage('No cambió nada: ya tenía ese peso.')
    try {
      await onSave(entry)
      setScale('')
      setMessage(
        `Anoté ${entry.kind === 'used' ? 'que usaste' : 'que agregaste'} ${num(entry.grams)} g.`,
      )
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2" noValidate>
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-44">
          <label htmlFor={`${id}-scale`} className="text-sm text-muted">
            La balanza marca (g)
          </label>
          <input
            id={`${id}-scale`}
            className={input}
            inputMode="decimal"
            value={scale}
            onChange={(e) => {
              setScale(e.target.value)
              setMessage(null)
            }}
          />
        </div>
        <button type="submit" className={buttonSecondary} disabled={busy}>
          <Scale className="size-4" aria-hidden />
          Pesar
        </button>
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        {message ??
          `Con la bobina puesta. Le resto la bobina vacía (${num(filament.spoolGrams)} g).`}
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </form>
  )
}

export default function GramLog({ filament, used, busy, onSave }: Props) {
  const titleId = useId()
  const [editing, setEditing] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)
  const left = gramsLeft(filament, used)
  const log = sortedLog(filament.log)
  const add = (entry: Omit<GramEntry, 'id'>) =>
    onSave([...filament.log, { ...entry, id: crypto.randomUUID() }])

  return (
    <section
      className="space-y-4 border-t border-line pt-4"
      aria-labelledby={titleId}
    >
      <div>
        <h3 id={titleId} className="font-semibold">
          Registro de gramos
        </h3>
        <p className="text-sm text-muted">
          {left === null
            ? 'Sin gramos cargados.'
            : `Quedan ${weightText(left)}.`}
          {used > 0 &&
            ` Ya descuenta ${weightText(used)} usados en proyectos; lo que usas en un proyecto se anota en el proyecto.`}
        </p>
      </div>

      <WeighForm filament={filament} used={used} busy={busy} onSave={add} />

      {log.length > 0 && (
        <ul className="divide-y divide-line" aria-label="Registro de gramos">
          {log.map((e) =>
            editing === e.id ? (
              <li key={e.id} className="py-2">
                <EntryForm
                  initial={{
                    kind: e.kind,
                    grams: String(e.grams).replace('.', ','),
                    date: e.date,
                    note: e.note,
                  }}
                  submitLabel="Guardar"
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSubmit={async (entry) => {
                    await onSave(
                      filament.log.map((x) =>
                        x.id === e.id ? { ...entry, id: e.id } : x,
                      ),
                    )
                    setEditing(null)
                  }}
                />
              </li>
            ) : (
              <li key={e.id} className="flex items-center gap-3 py-2">
                <span
                  className={`w-20 shrink-0 font-semibold ${e.kind === 'added' ? 'text-brand' : 'text-amber-800 dark:text-amber-300'}`}
                >
                  {e.kind === 'added' ? '+' : '−'}
                  {num(e.grams)} g
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-sm text-muted">{day(e.date)}</span>
                  {e.note && <span className="block">{e.note}</span>}
                </span>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Editar la entrada del ${day(e.date)}`}
                  title="Editar"
                  disabled={busy}
                  onClick={() => setEditing(e.id)}
                >
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Borrar la entrada del ${day(e.date)}`}
                  title="Borrar"
                  disabled={busy}
                  onClick={() =>
                    onSave(filament.log.filter((x) => x.id !== e.id)).catch(
                      () => undefined,
                    )
                  }
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ),
          )}
        </ul>
      )}

      <EntryForm
        initial={emptyDraft()}
        submitLabel="Anotar"
        busy={busy}
        onSubmit={add}
      />

      {log.length > 0 && (
        <button
          type="button"
          className={`${buttonDanger} text-sm`}
          disabled={busy}
          onClick={() => setResetting(true)}
        >
          Reiniciar el registro
        </button>
      )}
      <ConfirmDialog
        open={resetting}
        title="¿Reiniciar el registro?"
        message={`Se borra${log.length === 1 ? ' la entrada' : `n las ${log.length} entradas`} y la bobina vuelve a los gramos que tenía al cargarla${filament.grams !== null ? ` (${num(filament.grams)} g)` : ''}. No se puede deshacer.`}
        confirmLabel="Reiniciar"
        busy={busy}
        error={null}
        onConfirm={() =>
          onSave([])
            .then(() => setResetting(false))
            .catch(() => setResetting(false))
        }
        onCancel={() => setResetting(false)}
      />
    </section>
  )
}
