// The form to add or edit a fabric. Suggestions follow the type and composition
// live; a suggested field the user changes becomes "tuyo".
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  buttonPrimary,
  buttonSecondary,
  input,
} from '../../components/classes.ts'
import { ErrorMessage, SourceTag } from '../../components/ui.tsx'
import {
  FABRIC_TYPES,
  FIBERS,
  OTHER_TYPE,
  findFiber,
  findType,
} from './catalog.ts'
import { EASE_LABELS, suggest } from './suggest.ts'
import type { Ease, Fabric, FabricInput } from './types.ts'

type Row = { key: number; fiber: string; other: string; percent: string }

type Props = {
  initial?: Fabric
  submitLabel: string
  cancelTo: string
  onSubmit: (input: FabricInput) => Promise<void>
}

const OTHER_FIBER = 'otra'
let nextKey = 1

const toRow = (c: { fiber: string; percent: number }): Row => {
  const known = findFiber(c.fiber)
  return {
    key: nextKey++,
    fiber: known ? known.id : OTHER_FIBER,
    other: known ? '' : c.fiber,
    percent: String(c.percent),
  }
}
const numberText = (n: number | null) =>
  n === null ? '' : String(n).replace('.', ',')
// Accepts "2,5" and "2.5". Empty is null; anything else that is not a number is NaN.
const parseNumber = (s: string) =>
  s.trim() === '' ? null : Number(s.trim().replace(',', '.'))

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: ReactNode
  htmlFor: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-2 font-medium text-stone-800"
      >
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-stone-500">{hint}</p>}
    </div>
  )
}

export default function FabricForm({
  initial,
  submitLabel,
  cancelTo,
  onSubmit,
}: Props) {
  const id = useId()
  const initialKnown = initial ? findType(initial.type) : undefined
  const [typeChoice, setTypeChoice] = useState(
    initial ? (initialKnown ? initialKnown.id : OTHER_TYPE) : '',
  )
  const [otherType, setOtherType] = useState(
    initial && !initialKnown ? initial.type : '',
  )
  const [rows, setRows] = useState<Row[]>(() =>
    (initial?.composition ?? []).map(toRow),
  )
  const [color, setColor] = useState(initial?.color ?? '')
  const [store, setStore] = useState(initial?.store ?? '')
  const [storeUrl, setStoreUrl] = useState(initial?.storeUrl ?? '')
  const [meters, setMeters] = useState(numberText(initial?.meters ?? null))
  const [widthCm, setWidthCm] = useState(numberText(initial?.widthCm ?? null))
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [measured, setMeasured] = useState(
    numberText(initial?.measuredShrinkage ?? null),
  )
  // A value here means the user chose it ("tuyo"); null follows the suggestion.
  const mine = <T,>(s: { value: T; source: string } | null | undefined) =>
    s?.source === 'mine' ? s.value : null
  const [easeMine, setEaseMine] = useState<Ease | null>(mine(initial?.ease))
  const [careMine, setCareMine] = useState<string | null>(mine(initial?.care))
  const [shrinkMine, setShrinkMine] = useState<string | null>(
    mine(initial?.shrinkage),
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const type = typeChoice === OTHER_TYPE ? otherType.trim() : typeChoice
  const composition = rows
    .map((r) => ({
      fiber: r.fiber === OTHER_FIBER ? r.other.trim() || OTHER_FIBER : r.fiber,
      percent: parseNumber(r.percent),
    }))
    .filter(
      (c): c is { fiber: string; percent: number } =>
        c.percent !== null && !Number.isNaN(c.percent),
    )
  const suggestion = suggest({ type, composition })
  const total = composition.reduce((sum, c) => sum + c.percent, 0)

  const ease = easeMine ?? suggestion.ease?.value ?? null
  const care = careMine ?? suggestion.care ?? ''
  const shrinkage = shrinkMine ?? suggestion.shrinkage ?? ''

  const updateRow = (key: number, change: Partial<Row>) =>
    setRows((current) =>
      current.map((r) => (r.key === key ? { ...r, ...change } : r)),
    )

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!type) return setError('Elige el tipo de tela.')
    if (
      rows.some(
        (r) =>
          parseNumber(r.percent) === null ||
          Number.isNaN(parseNumber(r.percent)),
      )
    ) {
      return setError('Completa el % de cada fibra o quita la fila.')
    }
    const numbers = {
      meters: parseNumber(meters),
      widthCm: parseNumber(widthCm),
      measuredShrinkage: parseNumber(measured),
    }
    if (Object.values(numbers).some((n) => n !== null && Number.isNaN(n))) {
      return setError(
        'Metros, ancho y encogimiento medido tienen que ser números (por ejemplo 2,5).',
      )
    }
    const pick = <T,>(chosen: T | null, suggested: T | null | undefined) =>
      chosen !== null
        ? { value: chosen, source: 'mine' as const }
        : suggested
          ? { value: suggested, source: 'suggested' as const }
          : null
    setSaving(true)
    try {
      await onSubmit({
        type,
        composition,
        color,
        store,
        storeUrl,
        notes,
        ...numbers,
        name: initial?.name ?? '',
        photos: initial?.photos ?? [],
        weight: initial?.weight ?? null,
        gsm: initial?.gsm ?? null,
        archived: initial?.archived ?? false,
        ease: pick(easeMine, suggestion.ease?.value),
        care: pick(careMine, suggestion.care),
        shrinkage: pick(shrinkMine, suggestion.shrinkage),
      })
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8" noValidate>
      <section className="space-y-4 rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Lo que sabes de la tela</h2>
        <Field label="Tipo de tela" htmlFor={`${id}-type`}>
          <select
            id={`${id}-type`}
            className={input}
            value={typeChoice}
            onChange={(e) => setTypeChoice(e.target.value)}
          >
            <option value="">Elige un tipo…</option>
            {FABRIC_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
            <option value={OTHER_TYPE}>Otro…</option>
          </select>
        </Field>
        {typeChoice === OTHER_TYPE && (
          <Field label="¿Qué tela es?" htmlFor={`${id}-other-type`}>
            <input
              id={`${id}-other-type`}
              className={input}
              value={otherType}
              maxLength={60}
              onChange={(e) => setOtherType(e.target.value)}
            />
          </Field>
        )}

        <fieldset className="space-y-2">
          <legend className="font-medium text-stone-800">Composición</legend>
          {rows.length === 0 && (
            <p className="text-sm text-stone-500">
              Si la etiqueta dice de qué está hecha, agrégalo aquí.
            </p>
          )}
          {rows.map((r, i) => (
            <div key={r.key} className="flex flex-wrap items-end gap-2">
              <div className="min-w-36 flex-1">
                <label
                  htmlFor={`${id}-fiber-${r.key}`}
                  className="text-sm text-stone-600"
                >
                  Fibra {i + 1}
                </label>
                <select
                  id={`${id}-fiber-${r.key}`}
                  className={input}
                  value={r.fiber}
                  onChange={(e) => updateRow(r.key, { fiber: e.target.value })}
                >
                  {FIBERS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              {r.fiber === OTHER_FIBER && (
                <div className="min-w-36 flex-1">
                  <label
                    htmlFor={`${id}-fiber-other-${r.key}`}
                    className="text-sm text-stone-600"
                  >
                    ¿Cuál?
                  </label>
                  <input
                    id={`${id}-fiber-other-${r.key}`}
                    className={input}
                    value={r.other}
                    maxLength={40}
                    onChange={(e) =>
                      updateRow(r.key, { other: e.target.value })
                    }
                  />
                </div>
              )}
              <div className="w-24">
                <label
                  htmlFor={`${id}-percent-${r.key}`}
                  className="text-sm text-stone-600"
                >
                  %<span className="sr-only"> de la fibra {i + 1}</span>
                </label>
                <input
                  id={`${id}-percent-${r.key}`}
                  className={input}
                  inputMode="decimal"
                  value={r.percent}
                  onChange={(e) =>
                    updateRow(r.key, { percent: e.target.value })
                  }
                />
              </div>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() =>
                  setRows((current) => current.filter((x) => x.key !== r.key))
                }
              >
                Quitar
              </button>
            </div>
          ))}
          <button
            type="button"
            className={buttonSecondary}
            onClick={() =>
              setRows((current) => [
                ...current,
                {
                  key: nextKey++,
                  fiber: 'algodón',
                  other: '',
                  percent: current.length ? '' : '100',
                },
              ])
            }
          >
            Agregar fibra
          </button>
          {composition.length > 0 && total !== 100 && (
            <p className="text-sm text-amber-800">
              Las fibras suman {total}%, no 100%. Puedes guardarla igual.
            </p>
          )}
        </fieldset>

        <Field label="Color" htmlFor={`${id}-color`}>
          <input
            id={`${id}-color`}
            className={input}
            value={color}
            maxLength={60}
            onChange={(e) => setColor(e.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dónde la compraste" htmlFor={`${id}-store`}>
            <input
              id={`${id}-store`}
              className={input}
              value={store}
              maxLength={120}
              onChange={(e) => setStore(e.target.value)}
            />
          </Field>
          <Field
            label="Link de la tienda"
            htmlFor={`${id}-url`}
            hint="Opcional. Empieza con https://"
          >
            <input
              id={`${id}-url`}
              className={input}
              type="url"
              value={storeUrl}
              maxLength={500}
              onChange={(e) => setStoreUrl(e.target.value)}
            />
          </Field>
          <Field label="Metros (largo)" htmlFor={`${id}-meters`}>
            <input
              id={`${id}-meters`}
              className={input}
              inputMode="decimal"
              value={meters}
              onChange={(e) => setMeters(e.target.value)}
            />
          </Field>
          <Field label="Ancho (cm)" htmlFor={`${id}-width`}>
            <input
              id={`${id}-width`}
              className={input}
              inputMode="decimal"
              value={widthCm}
              onChange={(e) => setWidthCm(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Notas" htmlFor={`${id}-notes`}>
          <textarea
            id={`${id}-notes`}
            className={input}
            rows={3}
            value={notes}
            maxLength={2000}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
      </section>

      <section
        aria-labelledby={`${id}-suggestions`}
        className="space-y-4 rounded-lg border border-amber-200 bg-amber-50/40 p-5"
      >
        <div>
          <h2 id={`${id}-suggestions`} className="text-lg font-semibold">
            Sugerencias
          </h2>
          <p className="text-sm text-stone-600">
            Se completan según el tipo y la composición. Son orientativas:
            cámbialas si sabes algo distinto.
          </p>
        </div>
        <Field
          label={
            <>
              Facilidad{' '}
              {ease && <SourceTag source={easeMine ? 'mine' : 'suggested'} />}
            </>
          }
          htmlFor={`${id}-ease`}
          hint={!easeMine ? suggestion.ease?.reason : undefined}
        >
          <div className="flex gap-2">
            <select
              id={`${id}-ease`}
              className={input}
              value={ease ?? ''}
              onChange={(e) =>
                setEaseMine((e.target.value || null) as Ease | null)
              }
            >
              <option value="">Sin dato</option>
              {(Object.keys(EASE_LABELS) as Ease[]).map((k) => (
                <option key={k} value={k}>
                  {EASE_LABELS[k]}
                </option>
              ))}
            </select>
            {easeMine && suggestion.ease && (
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => setEaseMine(null)}
              >
                Usar sugerencia
              </button>
            )}
          </div>
        </Field>
        <Field
          label={
            <>
              Lavado y cuidado{' '}
              {care && <SourceTag source={careMine ? 'mine' : 'suggested'} />}
            </>
          }
          htmlFor={`${id}-care`}
        >
          <div className="flex gap-2">
            <input
              id={`${id}-care`}
              className={input}
              value={care}
              maxLength={300}
              onChange={(e) =>
                setCareMine(e.target.value.trim() ? e.target.value : null)
              }
            />
            {careMine && suggestion.care && (
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => setCareMine(null)}
              >
                Usar sugerencia
              </button>
            )}
          </div>
        </Field>
        <Field
          label={
            <>
              Encogimiento estimado{' '}
              {shrinkage && (
                <SourceTag source={shrinkMine ? 'mine' : 'suggested'} />
              )}
            </>
          }
          htmlFor={`${id}-shrink`}
          hint="Prelava la tela antes de cortar: así encoge antes y no después de coser."
        >
          <div className="flex gap-2">
            <input
              id={`${id}-shrink`}
              className={input}
              value={shrinkage}
              maxLength={300}
              onChange={(e) =>
                setShrinkMine(e.target.value.trim() ? e.target.value : null)
              }
            />
            {shrinkMine && suggestion.shrinkage && (
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => setShrinkMine(null)}
              >
                Usar sugerencia
              </button>
            )}
          </div>
        </Field>
        <Field
          label="Encogimiento medido (%)"
          htmlFor={`${id}-measured`}
          hint="Después de prelavar: cuánto se achicó de verdad. Reemplaza al estimado."
        >
          <input
            id={`${id}-measured`}
            className={`${input} max-w-32`}
            inputMode="decimal"
            value={measured}
            onChange={(e) => setMeasured(e.target.value)}
          />
        </Field>
        {suggestion.ideas.length > 0 && (
          <div>
            <p className="flex items-center gap-2 font-medium text-stone-800">
              Ideas de proyectos <SourceTag source="suggested" />
            </p>
            <p className="text-stone-700">{suggestion.ideas.join(' · ')}</p>
          </div>
        )}
      </section>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex gap-3">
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
