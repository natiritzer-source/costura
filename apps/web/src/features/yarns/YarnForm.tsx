// Add or edit a yarn. Follows the label: what it is, the ball, how to knit it.
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import AddSection from '../../components/AddSection.tsx'
import CommonFields from '../../components/CommonFields.tsx'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  iconButton,
  input,
  itemBox,
} from '../../components/classes.ts'
import { fromDraft, toDraft } from '../../components/commonDraft.ts'
import PhotoPicker from '../../components/photos/PhotoPicker.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import {
  FIBERS,
  fiberLabel,
  findFiber,
  findThickness,
  suggestedCare,
  THICKNESSES,
  WASH_LABELS,
} from './catalog.ts'
import { looseUncounted, metersLeft, num, thicknessText } from './format.ts'
import { WASHES, YARN_DEFAULTS, type Yarn, type YarnInput } from './types.ts'

type Props = {
  initial?: Yarn
  submitLabel: string
  cancelTo: string
  onSubmit: (input: YarnInput) => Promise<void>
}

const TEXT_KEYS = [
  'name',
  'brand',
  'color',
  'colorNumber',
  'dyeLot',
  'needles',
  'hook',
  'myNeedles',
  'care',
  'store',
  'storeUrl',
  'notes',
] as const
type TextKey = (typeof TEXT_KEYS)[number]

const NUMBER_LABELS = {
  ballGrams: 'Gramos por ovillo',
  ballMeters: 'Metros por ovillo',
  balls: 'Ovillos enteros',
  looseGrams: 'Gramos del empezado',
  gaugeStitches: 'Puntos de la etiqueta',
  gaugeRows: 'Vueltas de la etiqueta',
  myStitches: 'Tus puntos',
  myRows: 'Tus vueltas',
}
type NumberKey = keyof typeof NUMBER_LABELS
const NUMBER_KEYS = Object.keys(NUMBER_LABELS) as NumberKey[]

const numberText = (n: number | null) =>
  n === null ? '' : String(n).replace('.', ',')
// Accepts "2,5" and "2.5". Empty is null; anything not a number is NaN.
const parseNumber = (s: string) =>
  s.trim() === '' ? null : Number(s.trim().replace(',', '.'))
const known = (n: number | null) => (Number.isNaN(n) ? null : n)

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

export default function YarnForm({
  initial,
  submitLabel,
  cancelTo,
  onSubmit,
}: Props) {
  const id = useId()
  const seed: YarnInput = initial ?? YARN_DEFAULTS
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
  const [thickness, setThickness] = useState(
    seed.thickness === null ? '' : String(seed.thickness),
  )
  const [wash, setWash] = useState(seed.wash)
  const [rows, setRows] = useState(() =>
    seed.composition.map((c) => ({
      fiber: fiberLabel(c.fiber),
      percent: numberText(c.percent),
    })),
  )
  const [photos, setPhotos] = useState(seed.photos)
  const [uploading, setUploading] = useState(false)
  const [shared, setShared] = useState(() => toDraft(initial))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const parsed = Object.fromEntries(
    NUMBER_KEYS.map((k) => [k, parseNumber(numbers[k])]),
  ) as Record<NumberKey, number | null>
  const stock = {
    ballGrams: known(parsed.ballGrams),
    ballMeters: known(parsed.ballMeters),
    balls: known(parsed.balls),
    looseGrams: known(parsed.looseGrams),
  }
  const left = metersLeft(stock)
  const usual = findThickness(thickness === '' ? null : Number(thickness))

  // Labels are shown («Merino»); known fibers are saved by their id.
  const composition = rows
    .filter((r) => r.fiber.trim() || r.percent.trim())
    .map((r) => ({
      fiber:
        FIBERS.find((f) => f.label === r.fiber.trim())?.id ??
        findFiber(r.fiber)?.id ??
        r.fiber.trim(),
      percent: parseNumber(r.percent),
    }))
  const total = composition.reduce((sum, c) => sum + (known(c.percent) ?? 0), 0)
  const careIdea = suggestedCare(
    composition.map((c) => ({ ...c, percent: known(c.percent) ?? 0 })),
  )

  const textInput = (key: TextKey, max: number, placeholder?: string) => (
    <input
      id={`${id}-${key}`}
      className={input}
      value={texts[key]}
      maxLength={max}
      placeholder={placeholder}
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
  // The fibre just added, to write it at once.
  const [added, setAdded] = useState<number | null>(null)
  const updateRow = (
    at: number,
    change: Partial<{ fiber: string; percent: string }>,
  ) => setRows((l) => l.map((r, i) => (i === at ? { ...r, ...change } : r)))

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (![texts.name, texts.brand, texts.color].some((t) => t.trim()))
      return setError('Escribe el nombre, la marca o el color.')
    if (uploading) return setError('Espera a que terminen de subir las fotos.')
    const wrong = NUMBER_KEYS.find((k) => Number.isNaN(parsed[k]))
    if (wrong)
      return setError(
        `${NUMBER_LABELS[wrong]}: tiene que ser un número (por ejemplo 2,5).`,
      )
    if (
      composition.some(
        (c) => !c.fiber || c.percent === null || Number.isNaN(c.percent),
      )
    )
      return setError('Composición: cada fibra lleva su nombre y porcentaje.')
    const common = fromDraft(shared)
    if (!common)
      return setError('El precio tiene que ser un número (por ejemplo 1.200).')
    setSaving(true)
    try {
      await onSubmit({
        ...common,
        ...texts,
        ...parsed,
        thickness: thickness === '' ? null : Number(thickness),
        composition: composition as YarnInput['composition'],
        wash,
        photos,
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
          <Field label="Nombre" htmlFor={`${id}-name`}>
            {textInput('name', 80)}
          </Field>
          <Field label="Marca" htmlFor={`${id}-brand`}>
            {textInput('brand', 60)}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Color" htmlFor={`${id}-color`}>
            {textInput('color', 60)}
          </Field>
          <Field label="Número de color" htmlFor={`${id}-colorNumber`}>
            {textInput('colorNumber', 40)}
          </Field>
          <Field
            label="Lote (partida)"
            htmlFor={`${id}-dyeLot`}
            hint="Si tienes ovillos de otro lote, cárgalos aparte: el color puede variar."
          >
            {textInput('dyeLot', 40)}
          </Field>
        </div>
        <Field
          label="Grosor"
          htmlFor={`${id}-thickness`}
          hint={
            usual
              ? `Habitual: agujas ${usual.needles} mm, ganchillo ${usual.hook} mm. ${usual.ideas}.`
              : 'El número suele estar en la etiqueta, dentro de un ovillo dibujado.'
          }
        >
          <select
            id={`${id}-thickness`}
            className={input}
            value={thickness}
            onChange={(e) => setThickness(e.target.value)}
          >
            <option value="">Sin dato</option>
            {THICKNESSES.map((t) => (
              <option key={t.value} value={t.value}>
                {thicknessText(t.value)}
              </option>
            ))}
          </select>
        </Field>

        <fieldset className="space-y-2">
          <legend className="sr-only">Composición</legend>
          <AddSection
            level="p"
            title="Composición"
            addLabel="Agregar fibra"
            has={rows.length > 0}
            canAdd={rows.length < 8}
            hint="Si la etiqueta dice de qué está hecha, agrégalo aquí."
            onAdd={() => {
              setAdded(rows.length)
              setRows((l) => [
                ...l,
                { fiber: '', percent: l.length ? '' : '100' },
              ])
            }}
          >
            {rows.map((r, i) => (
              <div
                key={i}
                className={`${itemBox} flex flex-wrap items-end gap-2`}
              >
                <div className="min-w-36 flex-1">
                  <label
                    htmlFor={`${id}-fiber-${i}`}
                    className="text-sm text-muted"
                  >
                    Fibra {i + 1}
                  </label>
                  <input
                    id={`${id}-fiber-${i}`}
                    autoFocus={i === added}
                    className={input}
                    list={`${id}-fibers`}
                    value={r.fiber}
                    maxLength={40}
                    onChange={(e) => updateRow(i, { fiber: e.target.value })}
                  />
                </div>
                <div className="w-24">
                  <label
                    htmlFor={`${id}-percent-${i}`}
                    className="text-sm text-muted"
                  >
                    %<span className="sr-only"> de la fibra {i + 1}</span>
                  </label>
                  <input
                    id={`${id}-percent-${i}`}
                    className={input}
                    inputMode="decimal"
                    value={r.percent}
                    onChange={(e) => updateRow(i, { percent: e.target.value })}
                  />
                </div>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Quitar la fibra ${i + 1}`}
                  onClick={() => setRows((l) => l.filter((_, j) => j !== i))}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ))}
            <datalist id={`${id}-fibers`}>
              {FIBERS.map((f) => (
                <option key={f.id} value={f.label} />
              ))}
            </datalist>
          </AddSection>
          {composition.length > 0 && total !== 100 && (
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Las fibras suman {num(total)}%, no 100%. Puedes guardarla igual.
            </p>
          )}
        </fieldset>
        <PhotoPicker
          photos={photos}
          onChange={setPhotos}
          onBusy={setUploading}
        />
      </section>

      <section className={`${card} space-y-5 p-5`}>
        <h2 className="text-lg font-semibold">Cuánto tienes</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {numberField('ballGrams', 'Lo dice la etiqueta, por ejemplo 50.')}
          {numberField('ballMeters', 'Lo dice la etiqueta, por ejemplo 120.')}
          {numberField('balls')}
          {numberField('looseGrams', 'Pesa el ovillo empezado, sin etiqueta.')}
        </div>
        <p aria-live="polite" className="text-sm text-muted">
          {left === null
            ? 'Con los metros por ovillo y cuántos tienes, calculo los metros que quedan.'
            : `Te quedan ${num(left)} m.`}
          {looseUncounted(stock) &&
            ' El ovillo empezado no se puede contar sin los gramos por ovillo.'}
        </p>
      </section>

      <section className={`${card} space-y-5 p-5`}>
        <h2 className="text-lg font-semibold">Para tejer</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Agujas (mm)" htmlFor={`${id}-needles`}>
            {textInput('needles', 20, usual?.needles)}
          </Field>
          <Field label="Ganchillo (mm)" htmlFor={`${id}-hook`}>
            {textInput('hook', 20, usual?.hook)}
          </Field>
        </div>
        <div className="space-y-2">
          <h3 className="font-medium">Muestra en 10 × 10 cm</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {numberField('gaugeStitches')}
            {numberField('gaugeRows')}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {numberField('myStitches')}
            {numberField('myRows')}
            <Field
              label="Agujas de tu muestra (mm)"
              htmlFor={`${id}-myNeedles`}
            >
              {textInput('myNeedles', 20)}
            </Field>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Lavado" htmlFor={`${id}-wash`}>
            <select
              id={`${id}-wash`}
              className={input}
              value={wash ?? ''}
              onChange={(e) =>
                setWash(WASHES.find((w) => w === e.target.value) ?? null)
              }
            >
              <option value="">Sin dato</option>
              {WASHES.map((w) => (
                <option key={w} value={w}>
                  {WASH_LABELS[w]}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Cuidado"
            htmlFor={`${id}-care`}
            hint={
              careIdea && !texts.care
                ? `Sugerido por la fibra: ${careIdea}. Manda la etiqueta.`
                : undefined
            }
          >
            {textInput('care', 300)}
          </Field>
        </div>
      </section>

      <section className={`${card} space-y-5 p-5`}>
        <h2 className="text-lg font-semibold">Compra y orden</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dónde la compraste" htmlFor={`${id}-store`}>
            {textInput('store', 120)}
          </Field>
          <Field
            label="Link de la tienda"
            htmlFor={`${id}-storeUrl`}
            hint="Opcional. Empieza con https://"
          >
            {textInput('storeUrl', 500)}
          </Field>
        </div>
        <CommonFields
          value={shared}
          onChange={setShared}
          priceLabel="Precio por ovillo"
          priceHint="Lo que cuesta un ovillo."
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
