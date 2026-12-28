// Add or edit a filament spool: what it is, how much it has, how to print it.
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import Select from '../../components/Select.tsx'
import CommonFields from '../../components/CommonFields.tsx'
import FormGroup from '../../components/FormGroup.tsx'
import { useFormGroups } from '../../components/useFormGroups.ts'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../../components/classes.ts'
import { fromDraft, toDraft } from '../../components/commonDraft.ts'
import { foundText, importFilament } from './importFilament.ts'
import { ErrorMessage } from '../../components/ui.tsx'
import { colorFor, findMaterial, MATERIAL_INFO } from './catalog.ts'
import { diameterText } from './format.ts'
import {
  DIAMETERS,
  FILAMENT_DEFAULTS,
  MATERIALS,
  type Filament,
  type FilamentInput,
} from './types.ts'

type Group = 'filament' | 'amount' | 'order'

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
  // Not in the form any more (CO-77); kept as they were saved.
  'nozzleTemp',
  'bedTemp',
  'openedAt',
  'driedAt',
  'store',
  'storeUrl',
  'notes',
] as const
type TextKey = (typeof TEXT_KEYS)[number]

// Only the grams are asked (CO-82). Net weight and empty spool are kept as
// they were saved, or come from «Importar».
const NUMBER_LABELS = {
  netGrams: 'Peso neto (g)',
  spoolGrams: 'Bobina vacía (g)',
  grams: 'Gramos',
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
      <label id={`${htmlFor}-label`} htmlFor={htmlFor} className="font-medium">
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
        NUMBER_KEYS.map((k) => [
          k,
          numberText(k === 'grams' ? (seed.grams ?? seed.netGrams) : seed[k]),
        ]),
      ) as Record<NumberKey, string>,
  )
  const [material, setMaterial] = useState(seed.material)
  const [diameter, setDiameter] = useState(seed.diameter)
  const [colorHex, setColorHex] = useState(seed.colorHex)
  // Chosen by hand: the name no longer changes it.
  const [picked, setPicked] = useState(Boolean(seed.colorHex))
  // Spools have no photos (CO-79): their picture is drawn from the colour.
  const photos = seed.photos
  const [importing, setImporting] = useState(false)
  const [imported, setImported] = useState<{
    ok: boolean
    text: string
  } | null>(null)
  const [shared, setShared] = useState(() => toDraft(initial))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  // What you always know is open; the rest opens when you want it.
  const { group, show } = useFormGroups<Group>({
    filament: true,
    amount: true,
    order: false,
  })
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
  const numberField = (key: NumberKey, hint?: string, label?: string) => (
    <Field
      label={label ?? NUMBER_LABELS[key]}
      htmlFor={`${id}-${key}`}
      hint={hint}
    >
      <input
        id={`${id}-${key}`}
        className={input}
        inputMode="decimal"
        value={numbers[key]}
        onChange={(e) => setNumbers((n) => ({ ...n, [key]: e.target.value }))}
      />
    </Field>
  )

  // Fills the form with what the product page says; revised before saving.
  async function fromLink() {
    setImporting(true)
    setImported(null)
    try {
      const { site, filament: f } = await importFilament(texts.storeUrl.trim())
      const found = foundText(f)
      if (!found) {
        setImported({
          ok: false,
          text: `La página de ${site} no dice nada que se pueda leer. Completa los datos a mano; el link queda guardado.`,
        })
        return
      }
      setTexts((t) => ({
        ...t,
        name: f.name || t.name,
        brand: f.brand || t.brand,
        color: f.color || t.color,
        store: f.store || t.store,
        storeUrl: f.storeUrl || t.storeUrl,
      }))
      if (f.color && !picked) setColorHex(colorFor(f.color) ?? '')
      if (f.material) setMaterial(f.material)
      if (f.diameter !== null) setDiameter(f.diameter)
      if (f.netGrams !== null) {
        const grams = numberText(f.netGrams)
        setNumbers((n) => ({
          ...n,
          netGrams: grams,
          grams,
        }))
      }
      if (f.price !== null)
        setShared((d) => ({ ...d, price: numberText(f.price) }))
      setImported({
        ok: true,
        text: `Traje de ${site}: ${found}. Revisa antes de guardar.`,
      })
    } catch (e) {
      setImported({
        ok: false,
        text: `${(e as Error).message} El link queda guardado; completa el resto a mano.`,
      })
    } finally {
      setImporting(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    // An error opens the group it is in.
    const fail = (message: string, group: Group) => {
      show(group)
      setError(message)
    }
    if (
      ![texts.name, texts.brand, texts.color].some((t) => t.trim()) &&
      !material
    )
      return fail(
        'Escribe el nombre, la marca, el material o el color.',
        'filament',
      )
    const wrong = NUMBER_KEYS.find((k) => Number.isNaN(parsed[k]))
    if (wrong)
      return fail(
        `${NUMBER_LABELS[wrong]}: tiene que ser un número (por ejemplo 1000).`,
        'amount',
      )
    const common = fromDraft(shared)
    if (!common)
      return fail(
        'El precio tiene que ser un número (por ejemplo 1.200).',
        'amount',
      )
    setSaving(true)
    try {
      await onSubmit({
        ...common,
        ...texts,
        ...parsed,
        // The fullness bar measures against a new spool: by default, these grams.
        netGrams: parsed.netGrams ?? parsed.grams,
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
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className={`${card} space-y-2 p-5`}>
        <label
          htmlFor={`${id}-storeUrl`}
          className="flex items-center gap-2 font-medium"
        >
          <Link2 className="size-4" aria-hidden />
          Importar desde un link
        </label>
        <div className="flex flex-wrap gap-2">
          <div className="min-w-56 flex-1">
            {textInput('storeUrl', 500, {
              placeholder: 'https://…',
              type: 'url',
            })}
          </div>
          <button
            type="button"
            className={buttonSecondary}
            disabled={
              importing || !/^https?:\/\/\S+$/i.test(texts.storeUrl.trim())
            }
            onClick={fromLink}
          >
            {importing ? 'Importando…' : 'Importar'}
          </button>
        </div>
        <p className="text-sm text-muted">
          Pega el link del filamento en la tienda y se completa lo que diga la
          página. El link queda guardado.
        </p>
        {imported && (
          <p
            role="status"
            className={`rounded-xl border p-3 text-sm ${imported.ok ? 'border-line bg-brand-soft' : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200'}`}
          >
            {imported.text}
          </p>
        )}
      </div>

      <FormGroup
        title="El filamento"
        summary={[
          texts.name,
          info?.label,
          texts.brand,
          texts.color,
          diameterText(diameter),
        ]}
        {...group('filament')}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Material"
            htmlFor={`${id}-material`}
            hint={info?.note || undefined}
          >
            <Select
              id={`${id}-material`}
              value={material ?? ''}
              onChange={(v) =>
                setMaterial(MATERIALS.find((m) => m === v) ?? null)
              }
            >
              <option value="">Sin dato</option>
              {MATERIAL_INFO.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </Select>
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
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor={`${id}-color`} className="font-medium">
              Color
            </label>
            <div className="relative">
              {/* The swatch is the colour picker: the native one, invisible, on top. */}
              <span
                className={`pointer-events-none absolute top-1/2 left-2.5 size-6 -translate-y-1/2 rounded-full border ${colorHex ? 'border-line' : 'border-dashed border-muted'}`}
                style={colorHex ? { backgroundColor: colorHex } : undefined}
                aria-hidden
              />
              <input
                type="color"
                aria-label="Elegir la muestra del color"
                title="Elegir la muestra del color"
                className="absolute top-1/2 left-2 size-7 -translate-y-1/2 cursor-pointer opacity-0"
                value={colorHex || '#888888'}
                onChange={(e) => {
                  setColorHex(e.target.value)
                  setPicked(true)
                }}
              />
              <input
                id={`${id}-color`}
                className={`${input} pl-11 ${colorHex ? 'pr-10' : ''}`}
                value={texts.color}
                maxLength={60}
                placeholder="Por ejemplo «azul cielo»"
                onChange={(e) => {
                  const color = e.target.value
                  setTexts((t) => ({ ...t, color }))
                  // A known name fills the swatch, until you choose one.
                  if (!picked) setColorHex(colorFor(color) ?? '')
                }}
              />
              {colorHex && (
                <button
                  type="button"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink"
                  aria-label="Quitar la muestra del color"
                  title="Quitar la muestra"
                  onClick={() => {
                    setColorHex('')
                    setPicked(true)
                  }}
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
            <p className="text-sm text-muted">
              Toca el círculo para elegir la muestra.
            </p>
          </div>
          <Field label="Diámetro" htmlFor={`${id}-diameter`}>
            <Select
              id={`${id}-diameter`}
              value={String(diameter ?? '')}
              onChange={(v) => setDiameter(v ? Number(v) : null)}
            >
              <option value="">Sin dato</option>
              {DIAMETERS.map((d) => (
                <option key={d} value={d}>
                  {diameterText(d)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </FormGroup>

      <FormGroup
        title="Cantidad y compra"
        summary={[
          numbers.grams && `${numbers.grams} g`,
          shared.price && `${shared.price} la bobina`,
          texts.store,
        ]}
        {...group('amount')}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {numberField(
            'grams',
            initial
              ? 'Lo que tenía cuando la cargaste. Lo que usas se anota en su página.'
              : 'Cuánto filamento tiene. Una bobina nueva de 1 kg: 1000.',
          )}
          <Field label="Dónde la compraste" htmlFor={`${id}-store`}>
            {textInput('store', 120, {
              placeholder: 'Por ejemplo «Bambu Lab»',
            })}
          </Field>
        </div>
        <CommonFields
          part="purchase"
          value={shared}
          onChange={setShared}
          priceLabel="Precio por bobina"
          priceHint="Lo que cuesta una bobina."
        />
      </FormGroup>

      <FormGroup
        title="Orden y notas"
        summary={[
          shared.location,
          ...shared.tags,
          texts.notes.trim() && 'con notas',
        ]}
        {...group('order')}
      >
        <CommonFields part="storage" value={shared} onChange={setShared} />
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
