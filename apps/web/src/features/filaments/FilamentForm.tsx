// Add or edit a filament spool: what it is, how much it has, how to print it.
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
import PhotoPicker from '../../components/photos/PhotoPicker.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import { findMaterial, MATERIAL_INFO } from './catalog.ts'
import { diameterText } from './format.ts'
import {
  DIAMETERS,
  FILAMENT_DEFAULTS,
  MATERIALS,
  type Filament,
  type FilamentInput,
} from './types.ts'

type Props = {
  initial?: Filament
  submitLabel: string
  cancelTo: string
  onSubmit: (input: FilamentInput) => Promise<void>
}

const TEXT_KEYS = [
  'name',
  'brand',
  'color',
  'nozzleTemp',
  'bedTemp',
  'openedAt',
  'driedAt',
  'store',
  'storeUrl',
  'notes',
] as const
type TextKey = (typeof TEXT_KEYS)[number]

const NUMBER_LABELS = {
  netGrams: 'Peso neto de filamento (g)',
  spoolGrams: 'Bobina vacía (g)',
  grams: 'Gramos al cargarla',
}
type NumberKey = keyof typeof NUMBER_LABELS
const NUMBER_KEYS = Object.keys(NUMBER_LABELS) as NumberKey[]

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

export default function FilamentForm({
  initial,
  submitLabel,
  cancelTo,
  onSubmit,
}: Props) {
  const id = useId()
  const seed: FilamentInput = initial ?? FILAMENT_DEFAULTS
  const [texts, setTexts] = useState(
    () =>
      Object.fromEntries(TEXT_KEYS.map((k) => [k, seed[k]])) as Record<
        TextKey,
        string
      >,
  )
  const [numbers, setNumbers] = useState(
    () =>
      Object.fromEntries(
        NUMBER_KEYS.map((k) => [k, numberText(seed[k])]),
      ) as Record<NumberKey, string>,
  )
  const [material, setMaterial] = useState(seed.material)
  const [diameter, setDiameter] = useState(seed.diameter)
  const [colorHex, setColorHex] = useState(seed.colorHex)
  const [photos, setPhotos] = useState(seed.photos)
  const [uploading, setUploading] = useState(false)
  const [shared, setShared] = useState(() => toDraft(initial))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const info = findMaterial(material)

  const parsed = Object.fromEntries(
    NUMBER_KEYS.map((k) => [k, parseNumber(numbers[k])]),
  ) as Record<NumberKey, number | null>

  const textInput = (
    key: TextKey,
    max: number,
    extra: { placeholder?: string; type?: string } = {},
  ) => (
    <input
      id={`${id}-${key}`}
      className={input}
      value={texts[key]}
      maxLength={max}
      {...extra}
      onChange={(e) => setTexts((t) => ({ ...t, [key]: e.target.value }))}
    />
  )
  const numberField = (key: NumberKey, hint?: string) => (
    <Field label={NUMBER_LABELS[key]} htmlFor={`${id}-${key}`} hint={hint}>
      <input
        id={`${id}-${key}`}
        className={input}
        inputMode="decimal"
        value={numbers[key]}
        onChange={(e) => setNumbers((n) => ({ ...n, [key]: e.target.value }))}
      />
    </Field>
  )

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (
      ![texts.name, texts.brand, texts.color].some((t) => t.trim()) &&
      !material
    )
      return setError('Escribe el nombre, la marca, el material o el color.')
    if (uploading) return setError('Espera a que terminen de subir las fotos.')
    const wrong = NUMBER_KEYS.find((k) => Number.isNaN(parsed[k]))
    if (wrong)
      return setError(
        `${NUMBER_LABELS[wrong]}: tiene que ser un número (por ejemplo 1000).`,
      )
    const common = fromDraft(shared)
    if (!common)
      return setError('El precio tiene que ser un número (por ejemplo 1.200).')
    setSaving(true)
    try {
      await onSubmit({
        ...common,
        ...texts,
        ...parsed,
        material,
        diameter,
        colorHex,
        photos,
        log: initial?.log ?? [],
        archived: initial?.archived ?? false,
      })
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
          <Field
            label="Material"
            htmlFor={`${id}-material`}
            hint={info?.note || undefined}
          >
            <select
              id={`${id}-material`}
              className={input}
              value={material ?? ''}
              onChange={(e) =>
                setMaterial(MATERIALS.find((m) => m === e.target.value) ?? null)
              }
            >
              <option value="">Sin dato</option>
              {MATERIAL_INFO.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Marca" htmlFor={`${id}-brand`}>
            {textInput('brand', 60)}
          </Field>
        </div>
        <Field
          label="Nombre"
          htmlFor={`${id}-name`}
          hint="Opcional. Si lo dejas vacío, se llama por el material y el color."
        >
          {textInput('name', 80)}
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Color" htmlFor={`${id}-color`}>
            {textInput('color', 60, {
              placeholder: 'Por ejemplo «azul cielo»',
            })}
          </Field>
          <div className="space-y-1">
            <label htmlFor={`${id}-hex`} className="font-medium">
              Muestra del color
            </label>
            <div className="flex items-center gap-2">
              <input
                id={`${id}-hex`}
                type="color"
                className="h-10 w-14 cursor-pointer rounded-lg border border-line bg-card"
                value={colorHex || '#888888'}
                onChange={(e) => setColorHex(e.target.value)}
              />
              {colorHex ? (
                <button
                  type="button"
                  className="text-sm text-brand underline"
                  onClick={() => setColorHex('')}
                >
                  Quitar muestra
                </button>
              ) : (
                <span className="text-sm text-muted">Sin muestra</span>
              )}
            </div>
          </div>
          <Field label="Diámetro" htmlFor={`${id}-diameter`}>
            <select
              id={`${id}-diameter`}
              className={input}
              value={diameter ?? ''}
              onChange={(e) =>
                setDiameter(e.target.value ? Number(e.target.value) : null)
              }
            >
              <option value="">Sin dato</option>
              {DIAMETERS.map((d) => (
                <option key={d} value={d}>
                  {diameterText(d)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <PhotoPicker
          photos={photos}
          onChange={setPhotos}
          onBusy={setUploading}
        />
      </section>

      <section className={`${card} space-y-5 p-5`}>
        <h2 className="text-lg font-semibold">Cuánto tiene</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {numberField('netGrams', 'Lo dice la etiqueta, por ejemplo 1000.')}
          {numberField(
            'spoolGrams',
            'Pesa una bobina vacía de la misma marca. Sirve para pesar lo que queda.',
          )}
          {numberField(
            'grams',
            initial
              ? 'Lo que tenía cuando la cargaste. Lo que usas se anota en su página.'
              : 'Si es nueva, el peso neto. Si está empezada, pésala.',
          )}
        </div>
      </section>

      <section className={`${card} space-y-5 p-5`}>
        <h2 className="text-lg font-semibold">Para imprimir</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Boquilla (°C)" htmlFor={`${id}-nozzleTemp`}>
            {textInput('nozzleTemp', 20, { placeholder: info?.nozzle })}
          </Field>
          <Field label="Cama (°C)" htmlFor={`${id}-bedTemp`}>
            {textInput('bedTemp', 20, { placeholder: info?.bed })}
          </Field>
          <Field label="La abriste el" htmlFor={`${id}-openedAt`}>
            {textInput('openedAt', 10, { type: 'date' })}
          </Field>
          <Field
            label="La secaste el"
            htmlFor={`${id}-driedAt`}
            hint="Con humedad hace hilos y burbujas."
          >
            {textInput('driedAt', 10, { type: 'date' })}
          </Field>
        </div>
      </section>

      <section className={`${card} space-y-5 p-5`}>
        <h2 className="text-lg font-semibold">Compra y orden</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dónde la compraste" htmlFor={`${id}-store`}>
            {textInput('store', 120, {
              placeholder: 'Por ejemplo «Bambu Lab»',
            })}
          </Field>
          <Field
            label="Link del producto"
            htmlFor={`${id}-storeUrl`}
            hint="De cualquier tienda: Amazon, Bambu Lab, Mercado Libre… Empieza con https://"
          >
            {textInput('storeUrl', 500)}
          </Field>
        </div>
        <CommonFields
          value={shared}
          onChange={setShared}
          priceLabel="Precio por bobina"
          priceHint="Lo que cuesta una bobina."
        />
        <Field label="Notas" htmlFor={`${id}-notes`}>
          <textarea
            id={`${id}-notes`}
            className={input}
            rows={3}
            value={texts.notes}
            maxLength={2000}
            onChange={(e) => setTexts((t) => ({ ...t, notes: e.target.value }))}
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
