// Add or edit a notion. The category decides which measures and details show.
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import CommonFields from '../../components/CommonFields.tsx'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../../components/classes.ts'
import { fromDraft, toDraft } from '../../components/commonDraft.ts'
import type { Photo } from '../../components/common.ts'
import PhotoPicker from '../../components/photos/PhotoPicker.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import {
  CATEGORIES,
  cleanInput,
  fieldsFor,
  findCategory,
  type MeasureKey,
} from './catalog.ts'
import { FULLNESS_LABELS } from './format.ts'
import {
  FULLNESS,
  type Fullness,
  type Notion,
  type NotionCategory,
  type NotionFormat,
  type NotionInput,
} from './types.ts'

type Props = {
  initial?: Notion
  submitLabel: string
  cancelTo: string
  onSubmit: (input: NotionInput) => Promise<void>
}
type Numbers = Record<Exclude<MeasureKey, 'fullness'>, string>

const numberText = (n: number | null) =>
  n === null ? '' : String(n).replace('.', ',')
const parseNumber = (s: string) =>
  s.trim() === '' ? null : Number(s.trim().replace(',', '.'))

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

export default function NotionForm({
  initial,
  submitLabel,
  cancelTo,
  onSubmit,
}: Props) {
  const id = useId()
  const [category, setCategory] = useState<NotionCategory | ''>(
    initial?.category ?? '',
  )
  const [format, setFormat] = useState<NotionFormat | null>(
    initial?.format ?? null,
  )
  const [name, setName] = useState(initial?.name ?? '')
  const [color, setColor] = useState(initial?.color ?? '')
  const [photos, setPhotos] = useState<Photo[]>(initial?.photos ?? [])
  const [uploading, setUploading] = useState(false)
  const [numbers, setNumbers] = useState<Numbers>({
    quantity: numberText(initial?.quantity ?? null),
    length: numberText(initial?.length ?? null),
    meters: numberText(initial?.meters ?? null),
    width: numberText(initial?.width ?? null),
  })
  const [fullness, setFullness] = useState<Fullness | ''>(
    initial?.fullness ?? '',
  )
  const [details, setDetails] = useState<Record<string, string>>(
    initial?.details ?? {},
  )
  const [store, setStore] = useState(initial?.store ?? '')
  const [storeUrl, setStoreUrl] = useState(initial?.storeUrl ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [shared, setShared] = useState(() => toDraft(initial))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const formats = category ? findCategory(category).formats : undefined
  const fields = category ? fieldsFor(category, format) : null

  function chooseCategory(next: NotionCategory | '') {
    setCategory(next)
    setFormat(next ? (findCategory(next).formats?.[0].id ?? null) : null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!category) return setError('Elige la categoría.')
    if (uploading) return setError('Espera a que terminen de subir las fotos.')
    const parsed = Object.fromEntries(
      Object.entries(numbers).map(([k, v]) => [k, parseNumber(v)]),
    ) as Record<keyof Numbers, number | null>
    const used = fields!.measures.map((m) => m.key)
    if (used.some((k) => k !== 'fullness' && Number.isNaN(parsed[k]))) {
      return setError('Las medidas tienen que ser números (por ejemplo 2,5).')
    }
    const common = fromDraft(shared)
    if (!common)
      return setError('El precio tiene que ser un número (por ejemplo 1.200).')
    setSaving(true)
    try {
      await onSubmit(
        cleanInput({
          ...common,
          category,
          format,
          ...parsed,
          fullness: fullness || null,
          details,
          name,
          color,
          photos,
          store,
          storeUrl,
          notes,
          archived: initial?.archived ?? false,
        }),
      )
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <section className={`${card} space-y-5 p-5`}>
        <h2 className="text-lg font-semibold">Qué es</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Categoría" htmlFor={`${id}-category`}>
            <select
              id={`${id}-category`}
              className={input}
              value={category}
              onChange={(e) =>
                chooseCategory(e.target.value as NotionCategory | '')
              }
            >
              <option value="">Elige una categoría…</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          {formats && (
            <fieldset className="space-y-1">
              <legend className="font-medium">Formato</legend>
              <div className="flex flex-wrap gap-2">
                {formats.map((f) => (
                  <label
                    key={f.id}
                    className={`cursor-pointer rounded-lg border px-3 py-2 ${format === f.id ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-card'}`}
                  >
                    <input
                      type="radio"
                      name={`${id}-format`}
                      value={f.id}
                      checked={format === f.id}
                      onChange={() => setFormat(f.id)}
                      className="sr-only"
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Nombre"
            htmlFor={`${id}-name`}
            hint="Opcional. Si lo dejas vacío se muestra categoría, tipo y color."
          >
            <input
              id={`${id}-name`}
              className={input}
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Color" htmlFor={`${id}-color`}>
            <input
              id={`${id}-color`}
              className={input}
              value={color}
              maxLength={60}
              onChange={(e) => setColor(e.target.value)}
            />
          </Field>
        </div>
        <PhotoPicker
          photos={photos}
          onChange={setPhotos}
          onBusy={setUploading}
        />
      </section>

      {fields && (
        <section className={`${card} space-y-5 p-5`}>
          <h2 className="text-lg font-semibold">Cuánto tienes</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {fields.measures.map((m) =>
              m.key === 'fullness' ? (
                <Field key={m.key} label={m.label} htmlFor={`${id}-fullness`}>
                  <select
                    id={`${id}-fullness`}
                    className={input}
                    value={fullness}
                    onChange={(e) =>
                      setFullness(e.target.value as Fullness | '')
                    }
                  >
                    <option value="">Sin dato</option>
                    {FULLNESS.map((f) => (
                      <option key={f} value={f}>
                        {FULLNESS_LABELS[f]}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <Field
                  key={m.key}
                  label={
                    m.unit && m.unit !== 'carreteles'
                      ? `${m.label} (${m.unit})`
                      : m.label
                  }
                  htmlFor={`${id}-${m.key}`}
                >
                  <input
                    id={`${id}-${m.key}`}
                    className={input}
                    inputMode="decimal"
                    value={numbers[m.key]}
                    onChange={(e) =>
                      setNumbers((n) => ({ ...n, [m.key]: e.target.value }))
                    }
                  />
                </Field>
              ),
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.details.map((d) => (
              <Field key={d.key} label={d.label} htmlFor={`${id}-d-${d.key}`}>
                {d.strict ? (
                  <select
                    id={`${id}-d-${d.key}`}
                    className={input}
                    value={details[d.key] ?? d.options[0]}
                    onChange={(e) =>
                      setDetails((x) => ({ ...x, [d.key]: e.target.value }))
                    }
                  >
                    {d.options.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      id={`${id}-d-${d.key}`}
                      className={input}
                      list={d.options.length ? `${id}-dl-${d.key}` : undefined}
                      maxLength={80}
                      value={details[d.key] ?? ''}
                      onChange={(e) =>
                        setDetails((x) => ({ ...x, [d.key]: e.target.value }))
                      }
                    />
                    {d.options.length > 0 && (
                      <datalist id={`${id}-dl-${d.key}`}>
                        {d.options.map((o) => (
                          <option key={o} value={o} />
                        ))}
                      </datalist>
                    )}
                  </>
                )}
              </Field>
            ))}
          </div>
        </section>
      )}

      <section className={`${card} space-y-5 p-5`}>
        <h2 className="text-lg font-semibold">Compra y orden</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dónde lo compraste" htmlFor={`${id}-store`}>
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
        </div>
        <CommonFields value={shared} onChange={setShared} />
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
