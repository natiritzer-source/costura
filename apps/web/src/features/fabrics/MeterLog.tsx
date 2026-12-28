// A fabric's meters: what was added and used, with its date, and turning it into a
// scrap and back (CO-42). Each change is saved at once.
import { useId, useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import Select from '../../components/Select.tsx'
import {
  buttonDanger,
  buttonSecondary,
  iconButton,
  input,
} from '../../components/classes.ts'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import { SCRAP_LABELS, sortedLog, stockMeters } from './stock.ts'
import { SCRAPS, type Fabric, type MeterEntry, type Scrap } from './types.ts'

type Props = {
  fabric: Fabric
  busy: boolean
  onSave: (change: Pick<Fabric, 'log'> | Pick<Fabric, 'scrap'>) => Promise<void>
}

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 2 })
const today = () => new Date().toLocaleDateString('sv')
const day = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
const parseNumber = (s: string) => Number(s.trim().replace(',', '.'))

type Draft = {
  kind: MeterEntry['kind']
  meters: string
  date: string
  note: string
}
const emptyDraft = (): Draft => ({
  kind: 'added',
  meters: '',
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
  onSubmit: (entry: Omit<MeterEntry, 'id'>) => Promise<void>
  onCancel?: () => void
}) {
  const id = useId()
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const set = (change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const meters = parseNumber(draft.meters)
    if (!draft.meters.trim() || Number.isNaN(meters) || meters <= 0)
      return setError('Escribe cuántos metros, por ejemplo 1,5.')
    if (!draft.date) return setError('Elige la fecha.')
    setError(null)
    try {
      await onSubmit({ ...draft, meters, note: draft.note.trim() })
      setDraft(emptyDraft())
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2" noValidate>
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-36">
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
            <option value="added">Agregué</option>
            <option value="used">Usé</option>
          </Select>
        </div>
        <div className="w-24">
          <label htmlFor={`${id}-meters`} className="text-sm text-muted">
            Metros
          </label>
          <input
            id={`${id}-meters`}
            className={input}
            inputMode="decimal"
            value={draft.meters}
            onChange={(e) => set({ meters: e.target.value })}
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
            placeholder="Por ejemplo «Para el vestido de Ana»"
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

export default function MeterLog({ fabric, busy, onSave }: Props) {
  const scrapId = useId()
  const [editing, setEditing] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const stock = stockMeters(fabric)
  const log = sortedLog(fabric.log)

  async function save(change: Parameters<Props['onSave']>[0]) {
    setError(null)
    try {
      await onSave(change)
    } catch (e) {
      setError((e as Error).message)
      throw e
    }
  }

  return (
    <section
      className="space-y-4 border-t border-line pt-4"
      aria-labelledby={`${scrapId}-title`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id={`${scrapId}-title`} className="font-semibold">
            Registro de metros
          </h3>
          <p className="text-sm text-muted">
            {fabric.scrap
              ? `Es un ${SCRAP_LABELS[fabric.scrap].toLowerCase()}.`
              : stock === null
                ? 'Sin metros cargados.'
                : `Tienes ${num(stock)} m, sin contar lo usado en proyectos.`}{' '}
            Lo que usas en un proyecto se anota en el proyecto.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {fabric.scrap ? (
            <button
              type="button"
              className={buttonSecondary}
              disabled={busy}
              onClick={() => save({ scrap: null }).catch(() => undefined)}
            >
              Volver a metros
            </button>
          ) : (
            <>
              <label
                id={`${scrapId}-scrap-label`}
                htmlFor={`${scrapId}-scrap`}
                className="text-sm"
              >
                Convertir en retazo
              </label>
              <Select
                id={`${scrapId}-scrap`}
                className="w-44"
                value=""
                disabled={busy}
                onChange={(v) =>
                  v && save({ scrap: v as Scrap }).catch(() => undefined)
                }
              >
                <option value="">Elige el tamaño…</option>
                {SCRAPS.map((s) => (
                  <option key={s} value={s}>
                    {SCRAP_LABELS[s]}
                  </option>
                ))}
              </Select>
            </>
          )}
        </div>
      </div>

      {log.length > 0 && (
        <ul className="divide-y divide-line" aria-label="Registro de metros">
          {log.map((e) =>
            editing === e.id ? (
              <li key={e.id} className="py-2">
                <EntryForm
                  initial={{
                    kind: e.kind,
                    meters: String(e.meters).replace('.', ','),
                    date: e.date,
                    note: e.note,
                  }}
                  submitLabel="Guardar"
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSubmit={async (entry) => {
                    await save({
                      log: fabric.log.map((x) =>
                        x.id === e.id ? { ...entry, id: e.id } : x,
                      ),
                    })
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
                  {num(e.meters)} m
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
                    save({
                      log: fabric.log.filter((x) => x.id !== e.id),
                    }).catch(() => undefined)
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
        onSubmit={(entry) =>
          save({ log: [...fabric.log, { ...entry, id: crypto.randomUUID() }] })
        }
      />
      {error && <ErrorMessage>{error}</ErrorMessage>}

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
        message={`Se borra${log.length === 1 ? ' la entrada' : `n las ${log.length} entradas`} y la tela vuelve a los metros que tenía al cargarla${fabric.meters !== null ? ` (${num(fabric.meters)} m)` : ''}. No se puede deshacer.`}
        confirmLabel="Reiniciar"
        busy={busy}
        error={null}
        onConfirm={() =>
          save({ log: [] })
            .then(() => setResetting(false))
            .catch(() => setResetting(false))
        }
        onCancel={() => setResetting(false)}
      />
    </section>
  )
}
