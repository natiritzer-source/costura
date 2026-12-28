// Add or edit a notion. The category decides which measures and details show.
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Select from '../../components/Select.tsx'
import CommonFields from '../../components/CommonFields.tsx'
import FormGroup from '../../components/FormGroup.tsx'
import { useFormGroups } from '../../components/useFormGroups.ts'
import {
  buttonPrimary,
  buttonSecondary,
  input,
} from '../../components/classes.ts'
import { fromDraft, toDraft } from '../../components/commonDraft.ts'
import type { Photo } from '../../components/common.ts'
import PhotoPicker from '../../components/photos/PhotoPicker.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import {
  CATEGORIES,
  categoryLabel,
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

type Group = 'notion' | 'amount' | 'order'

type Props = {
  initial?: Notion
  // Values to start a new one with, imported from a store link.
  prefill?: Partial<NotionInput>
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
      <label id={`${htmlFor}-label`} htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  )
}

export default function NotionForm({
  initial,
  prefill,
  submitLabel,
  cancelTo,
  onSubmit,
}: Props) {
  const id = useId()
  const seed: Partial<NotionInput> | undefined = initial ?? prefill
  const [category, setCategory] = useState<NotionCategory | ''>(
    seed?.category ?? '',
  )
  const [format, setFormat] = useState<NotionFormat | null>(
    seed?.format ?? null,
  )
  const [name, setName] = useState(seed?.name ?? '')
  const [color, setColor] = useState(seed?.color ?? '')
  const [photos, setPhotos] = useState<Photo[]>(seed?.photos ?? [])
  const [uploading, setUploading] = useState(false)
  const [numbers, setNumbers] = useState<Numbers>({
    quantity: numberText(seed?.quantity ?? null),
    length: numberText(seed?.length ?? null),
    meters: numberText(seed?.meters ?? null),
    width: numberText(seed?.width ?? null),
  })
  const [fullness, setFullness] = useState<Fullness | ''>(seed?.fullness ?? '')
  const [details, setDetails] = useState<Record<string, string>>(
    seed?.details ?? {},
  )
  const [store, setStore] = useState(seed?.store ?? '')
  const [storeUrl, setStoreUrl] = useState(seed?.storeUrl ?? '')
  const [notes, setNotes] = useState(seed?.notes ?? '')
  const [shared, setShared] = useState(() => toDraft(seed))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  // What you always know is open; the rest opens when you want it.
  const { group, show } = useFormGroups<Group>({
    notion: true,
    amount: true,
    order: false,
  })

  const formats = category ? findCategory(category).formats : undefined
  const fields = category ? fieldsFor(category, format) : null

  function chooseCategory(next: NotionCategory | '') {
    setCategory(next)
    setFormat(next ? (findCategory(next).formats?.[0].id ?? null) : null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    // An error opens the group it is in.
    const fail = (message: string, group: Group) => {
      show(group)
      setError(message)
    }
    if (!category) return fail('Elige la categoría.', 'notion')
    if (uploading) return setError('Espera a que terminen de subir las fotos.')
    const parsed = Object.fromEntries(
      Object.entries(numbers).map(([k, v]) => [k, parseNumber(v)]),
    ) as Record<keyof Numbers, number | null>
    const used = fields!.measures.map((m) => m.key)
    if (used.some((k) => k !== 'fullness' && Number.isNaN(parsed[k]))) {
      return fail(
        'Las medidas tienen que ser números (por ejemplo 2,5).',
        'amount',
      )
    }
    const common = fromDraft(shared)
    if (!common)
      return fail(
        'El precio tiene que ser un número (por ejemplo 1.200).',
        'amount',
      )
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
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormGroup
        title="Qué es"
        summary={[
          category && categoryLabel(category),
          details.type,
          name,
          color,
        ]}
        {...group('notion')}
      >
        <PhotoPicker
          photos={photos}
          onChange={setPhotos}
          onBusy={setUploading}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Categoría" htmlFor={`${id}-category`}>
            <Select
              id={`${id}-category`}
              value={category}
              onChange={(v) => chooseCategory(v as NotionCategory | '')}
            >
              <option value="">Elige una categoría…</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
          {formats && (
            <fieldset className="space-y-1">
              <legend className="font-medium">Formato</legend>
              <div className="flex flex-wrap gap-2">
                {formats.map((f) => (
                  <label
                    key={f.id}
                    className={`cursor-pointer rounded-full border px-4 py-2 ${format === f.id ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-card'}`}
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
        {fields && fields.details.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.details.map((d) => (
              <Field key={d.key} label={d.label} htmlFor={`${id}-d-${d.key}`}>
                {d.strict ? (
                  <Select
                    id={`${id}-d-${d.key}`}
                    value={details[d.key] ?? d.options[0]}
                    onChange={(v) => setDetails((x) => ({ ...x, [d.key]: v }))}
                  >
                    {d.options.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </Select>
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
        )}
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
      </FormGroup>

      <FormGroup
        title="Cantidad y compra"
        summary={[
          ...(fields?.measures ?? []).map((m) =>
            m.key === 'fullness'
              ? fullness && FULLNESS_LABELS[fullness]
              : numbers[m.key] && `${numbers[m.key]} ${m.unit}`,
          ),
          shared.price,
          store,
        ]}
        {...group('amount')}
      >
        {fields && (
          <div className="grid gap-4 sm:grid-cols-3">
            {fields.measures.map((m) =>
              m.key === 'fullness' ? (
                <Field key={m.key} label={m.label} htmlFor={`${id}-fullness`}>
                  <Select
                    id={`${id}-fullness`}
                    value={fullness}
                    onChange={(v) => setFullness(v as Fullness | '')}
                  >
                    <option value="">Sin dato</option>
                    {FULLNESS.map((f) => (
                      <option key={f} value={f}>
                        {FULLNESS_LABELS[f]}
                      </option>
                    ))}
                  </Select>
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
        )}
        <CommonFields part="purchase" value={shared} onChange={setShared} />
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
      </FormGroup>

      <FormGroup
        title="Orden y notas"
        summary={[shared.location, ...shared.tags, notes.trim() && 'con notas']}
        {...group('order')}
      >
        <CommonFields part="storage" value={shared} onChange={setShared} />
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
      </FormGroup>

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
