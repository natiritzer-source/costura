import { useId, useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  iconButton,
  input,
} from '../components/classes.ts'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import { updatePerson, usePerson } from '../features/people/api.ts'
import { MEASURE_GROUPS, MEASURE_LABELS } from '../features/people/measures.ts'
import { currentTake, parseCm } from '../features/people/takes.ts'
import type { MeasureKey, Person, Take } from '../features/people/types.ts'

const text = (n: number | undefined) =>
  n === undefined ? '' : String(n).replace('.', ',')

function TakeForm({ person }: { person: Person }) {
  const id = useId()
  const navigate = useNavigate()
  const last = currentTake(person.takes)
  // Starts from the last take: change only what changed.
  const [date, setDate] = useState(() => new Date().toLocaleDateString('sv'))
  const [values, setValues] = useState<Partial<Record<MeasureKey, string>>>(
    () =>
      Object.fromEntries(
        Object.entries(last?.values ?? {}).map(([k, v]) => [k, text(v)]),
      ),
  )
  const [custom, setCustom] = useState(() =>
    (last?.custom ?? []).map((c) => ({ name: c.name, value: text(c.value) })),
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!date) return setError('Elige la fecha.')
    const take: Take = { id: crypto.randomUUID(), date, values: {}, custom: [] }
    for (const [key, raw] of Object.entries(values) as [MeasureKey, string][]) {
      const n = parseCm(raw)
      if (n === null) continue
      if (Number.isNaN(n))
        return setError(
          `${MEASURE_LABELS[key]}: escribe los centímetros, por ejemplo 72,5.`,
        )
      take.values[key] = n
    }
    for (const c of custom) {
      const n = parseCm(c.value)
      if (!c.name.trim() && n === null) continue
      if (!c.name.trim()) return setError('Ponle nombre a cada medida propia.')
      if (n === null || Number.isNaN(n))
        return setError(`${c.name}: escribe los centímetros, por ejemplo 60.`)
      take.custom.push({ name: c.name.trim(), value: n })
    }
    if (!Object.keys(take.values).length && !take.custom.length)
      return setError('Anota al menos una medida.')
    setSaving(true)
    try {
      await updatePerson(person.id, {
        ...toInput(person),
        takes: [...person.takes, take],
      })
      navigate(`/medidas/${person.id}`)
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <section className={`${card} space-y-3 p-5`}>
        <div className="max-w-xs space-y-1">
          <label htmlFor={`${id}-date`} className="font-medium">
            Fecha
          </label>
          <input
            id={`${id}-date`}
            type="date"
            className={input}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <p className="text-sm text-muted">
          Todo en centímetros. Mide sobre ropa interior o ropa fina, con la
          cinta firme pero sin apretar.
          {last &&
            ' Empieza con las últimas medidas: cambia solo lo que cambió y deja vacío lo que no quieras guardar.'}
        </p>
      </section>

      {MEASURE_GROUPS.map((g) => (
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
                  value={values[m.key] ?? ''}
                  onChange={(e) =>
                    setValues((v) => ({ ...v, [m.key]: e.target.value }))
                  }
                />
                <p className="text-sm text-muted">{m.guide}</p>
              </div>
            ))}
          </div>
        </fieldset>
      ))}

      <section className={`${card} space-y-4 p-5`} aria-label="Medidas propias">
        <h2 className="text-lg font-semibold">Medidas propias</h2>
        <p className="text-sm text-muted">
          Lo que no está en la lista: largo de falda que te gusta, contorno de
          cabeza…
        </p>
        {custom.map((c, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <div className="min-w-48 flex-1 space-y-1">
              <label htmlFor={`${id}-cn${i}`} className="text-sm text-muted">
                Nombre
              </label>
              <input
                id={`${id}-cn${i}`}
                className={input}
                maxLength={40}
                value={c.name}
                onChange={(e) =>
                  setCustom((l) =>
                    l.map((x, j) =>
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
                  setCustom((l) =>
                    l.map((x, j) =>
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
              onClick={() => setCustom((l) => l.filter((_, j) => j !== i))}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        ))}
        {custom.length < 30 && (
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setCustom((l) => [...l, { name: '', value: '' }])}
          >
            <Plus className="size-4" aria-hidden />
            Agregar medida propia
          </button>
        )}
      </section>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex gap-2">
        <button type="submit" className={buttonPrimary} disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar medidas'}
        </button>
        <Link to={`/medidas/${person.id}`} className={buttonSecondary}>
          Cancelar
        </Link>
      </div>
    </form>
  )
}

export default function PersonTakePage() {
  const { id } = useParams()
  const state = usePerson(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Esta persona no existe"
        to="/medidas"
        label="Ir a Medidas"
      />
    )
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <>
          <h1 className="text-3xl font-bold tracking-tight">
            Tomar medidas de {state.item.name}
          </h1>
          <TakeForm person={state.item} />
        </>
      )}
    </Page>
  )
}
