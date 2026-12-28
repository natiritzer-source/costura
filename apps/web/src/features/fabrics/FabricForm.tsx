// The form to add or edit a fabric. Suggestions follow the type and composition
// live; a suggested field the user changes becomes "tuyo".
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Select from '../../components/Select.tsx'
import {
  buttonPrimary,
  buttonSecondary,
  input,
  itemBox,
} from '../../components/classes.ts'
import AddSection from '../../components/AddSection.tsx'
import CommonFields from '../../components/CommonFields.tsx'
import FormGroup from '../../components/FormGroup.tsx'
import { fromDraft, toDraft } from '../../components/commonDraft.ts'
import { ErrorMessage, SourceTag } from '../../components/ui.tsx'
import {
  DRAPE_LABELS,
  FIBERS,
  OTHER_TYPE,
  PRINT_LABELS,
  SHEERNESS_LABELS,
  STRUCTURE_LABELS,
  WEIGHT_LABELS,
  findFiber,
  findType,
} from './catalog.ts'
import { compositionText, typeLabel } from './format.ts'
import { TYPE_GROUPS } from './fabricTypes.ts'
import PhotoPicker from '../../components/photos/PhotoPicker.tsx'
import { EASE_LABELS, suggest } from './suggest.ts'
import type {
  Drape,
  Ease,
  Fabric,
  FabricInput,
  Photo,
  Print,
  Sheerness,
  Structure,
  Suggestable,
  Weight,
} from './types.ts'

type Row = { key: number; fiber: string; other: string; percent: string }

type Props = {
  initial?: Fabric
  // Values to start a new fabric with, e.g. imported from a store link.
  prefill?: Partial<FabricInput>
  submitLabel: string
  cancelTo: string
  onSubmit: (input: FabricInput) => Promise<void>
}

type Group = 'fabric' | 'amount' | 'looks' | 'care' | 'order'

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
// A value means the user chose it ("tuyo"); null follows the suggestion.
const mine = <T,>(s: Suggestable<T> | null | undefined): T | null =>
  s?.source === 'mine' ? s.value : null
const pick = <T,>(
  chosen: T | null,
  suggested: T | null | undefined,
): Suggestable<T> | null =>
  chosen !== null
    ? { value: chosen, source: 'mine' }
    : suggested
      ? { value: suggested, source: 'suggested' }
      : null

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
        id={`${htmlFor}-label`}
        htmlFor={htmlFor}
        className="flex items-center gap-2 font-medium"
      >
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  )
}

// A select of a fixed list, with «Sin dato» first.
function Choice<T extends string>({
  label,
  id,
  value,
  labels,
  onChange,
}: {
  label: string
  id: string
  value: T | ''
  labels: Record<T, string>
  onChange: (value: T | '') => void
}) {
  return (
    <Field label={label} htmlFor={id}>
      <Select id={id} value={value} onChange={(v) => onChange(v as T | '')}>
        <option value="">Sin dato</option>
        {(Object.keys(labels) as T[]).map((k) => (
          <option key={k} value={k}>
            {labels[k]}
          </option>
        ))}
      </Select>
    </Field>
  )
}

function UseSuggestion({
  show,
  onClick,
}: {
  show: boolean
  onClick: () => void
}) {
  return show ? (
    <button
      type="button"
      className={`${buttonSecondary} shrink-0`}
      onClick={onClick}
    >
      Usar sugerencia
    </button>
  ) : null
}

export default function FabricForm({
  initial,
  prefill,
  submitLabel,
  cancelTo,
  onSubmit,
}: Props) {
  const id = useId()
  const seed: Partial<FabricInput> | undefined = initial ?? prefill
  const initialKnown = seed?.type ? findType(seed.type) : undefined
  const [name, setName] = useState(seed?.name ?? '')
  const [photos, setPhotos] = useState<Photo[]>(seed?.photos ?? [])
  const [uploading, setUploading] = useState(false)
  const [typeChoice, setTypeChoice] = useState(
    seed?.type ? (initialKnown ? initialKnown.id : OTHER_TYPE) : '',
  )
  const [otherType, setOtherType] = useState(
    seed?.type && !initialKnown ? seed.type : '',
  )
  const [rows, setRows] = useState<Row[]>(() =>
    (seed?.composition ?? []).map(toRow),
  )
  const [color, setColor] = useState(seed?.color ?? '')
  const [store, setStore] = useState(seed?.store ?? '')
  const [storeUrl, setStoreUrl] = useState(seed?.storeUrl ?? '')
  const [meters, setMeters] = useState(numberText(seed?.meters ?? null))
  const [widthCm, setWidthCm] = useState(numberText(seed?.widthCm ?? null))
  const [weight, setWeight] = useState<Weight | ''>(seed?.weight ?? '')
  const [gsm, setGsm] = useState(numberText(seed?.gsm ?? null))
  const [structure, setStructure] = useState<Structure | ''>(
    seed?.structure ?? '',
  )
  const [print, setPrint] = useState<Print | ''>(seed?.print ?? '')
  const [stretch, setStretch] = useState(
    numberText(seed?.stretchPercent ?? null),
  )
  const [drape, setDrape] = useState<Drape | ''>(seed?.drape ?? '')
  const [sheerness, setSheerness] = useState<Sheerness | ''>(
    seed?.sheerness ?? '',
  )
  const [notes, setNotes] = useState(seed?.notes ?? '')
  const [commonDraft, setCommonDraft] = useState(() => toDraft(seed))
  const [measured, setMeasured] = useState(
    numberText(seed?.measuredShrinkage ?? null),
  )
  const [easeMine, setEaseMine] = useState<Ease | null>(mine(seed?.ease))
  const [careMine, setCareMine] = useState<string | null>(mine(seed?.care))
  const [shrinkMine, setShrinkMine] = useState<string | null>(
    mine(seed?.shrinkage),
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  // What you always know is open; the rest opens when you want it.
  const [open, setOpen] = useState<Record<Group, boolean>>({
    fabric: true,
    amount: true,
    looks: false,
    care: false,
    order: false,
  })
  const toggle = (group: Group, value: boolean) =>
    setOpen((current) => ({ ...current, [group]: value }))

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

  // The fibre just added, to choose it at once.
  const [added, setAdded] = useState<number | null>(null)
  const updateRow = (key: number, change: Partial<Row>) =>
    setRows((current) =>
      current.map((r) => (r.key === key ? { ...r, ...change } : r)),
    )

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    // An error opens the group it is in.
    const fail = (message: string, ...groups: Group[]) => {
      groups.forEach((g) => toggle(g, true))
      setError(message)
    }
    if (!type && !name.trim())
      return fail('Escribe el nombre o elige el tipo de tela.', 'fabric')
    if (uploading) return setError('Espera a que terminen de subir las fotos.')
    if (
      rows.some(
        (r) =>
          parseNumber(r.percent) === null ||
          Number.isNaN(parseNumber(r.percent)),
      )
    ) {
      return fail('Completa el % de cada fibra o quita la fila.', 'looks')
    }
    const numbers = {
      meters: parseNumber(meters),
      widthCm: parseNumber(widthCm),
      gsm: parseNumber(gsm),
      measuredShrinkage: parseNumber(measured),
      stretchPercent: parseNumber(stretch),
    }
    const wrong = (...values: (number | null)[]) => values.some(Number.isNaN)
    const badGroups: Group[] = [
      ...(wrong(numbers.meters, numbers.widthCm) ? (['amount'] as const) : []),
      ...(wrong(numbers.gsm, numbers.stretchPercent)
        ? (['looks'] as const)
        : []),
      ...(wrong(numbers.measuredShrinkage) ? (['care'] as const) : []),
    ]
    if (badGroups.length)
      return fail(
        'Metros, ancho, gramos, elasticidad y encogimiento medido tienen que ser números (por ejemplo 2,5).',
        ...badGroups,
      )
    const shared = fromDraft(commonDraft)
    if (!shared)
      return fail(
        'El precio tiene que ser un número (por ejemplo 12.500).',
        'amount',
      )
    setSaving(true)
    try {
      await onSubmit({
        ...shared,
        name,
        photos,
        type,
        composition,
        color,
        store,
        storeUrl,
        notes,
        weight: weight || null,
        structure: structure || null,
        print: print || null,
        drape: drape || null,
        sheerness: sheerness || null,
        archived: initial?.archived ?? false,
        log: initial?.log ?? [],
        scrap: initial?.scrap ?? null,
        ...numbers,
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
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormGroup
        title="La tela"
        summary={[name, type && typeLabel(type), color]}
        open={open.fabric}
        onToggle={(o) => toggle('fabric', o)}
      >
        <PhotoPicker
          photos={photos}
          onChange={setPhotos}
          onBusy={setUploading}
        />
        <Field
          label="Nombre"
          htmlFor={`${id}-name`}
          hint="Opcional. Por ejemplo «Viscosa de lunares». Si lo dejas vacío se muestra tipo y color."
        >
          <input
            id={`${id}-name`}
            className={input}
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de tela" htmlFor={`${id}-type`}>
            <Select
              id={`${id}-type`}
              value={typeChoice}
              onChange={(v) => setTypeChoice(v)}
            >
              <option value="">Elige un tipo…</option>
              {TYPE_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.types.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={OTHER_TYPE}>Otro…</option>
            </Select>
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
          <Field label="Color" htmlFor={`${id}-color`}>
            <input
              id={`${id}-color`}
              className={input}
              value={color}
              maxLength={60}
              onChange={(e) => setColor(e.target.value)}
            />
          </Field>
          <Choice
            label="Estampado"
            id={`${id}-print`}
            value={print}
            labels={PRINT_LABELS}
            onChange={setPrint}
          />
        </div>
      </FormGroup>

      <FormGroup
        title="Cantidad y compra"
        summary={[
          meters && `${meters} m`,
          widthCm && `${widthCm} cm de ancho`,
          commonDraft.price && `${commonDraft.price} el metro`,
          store,
        ]}
        open={open.amount}
        onToggle={(o) => toggle('amount', o)}
      >
        <div className="grid gap-4 sm:grid-cols-2">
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
        <CommonFields
          part="purchase"
          value={commonDraft}
          onChange={setCommonDraft}
          priceLabel="Precio por metro"
          priceHint="Lo que cuesta un metro."
        />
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
        </div>
      </FormGroup>

      <FormGroup
        title="Cómo es"
        summary={[
          compositionText(composition),
          weight && WEIGHT_LABELS[weight],
          structure && STRUCTURE_LABELS[structure],
          stretch && `estira ${stretch}%`,
          drape && DRAPE_LABELS[drape],
          sheerness && SHEERNESS_LABELS[sheerness],
        ]}
        open={open.looks}
        onToggle={(o) => toggle('looks', o)}
      >
        <fieldset className="space-y-2">
          <legend className="sr-only">Composición</legend>
          <AddSection
            level="p"
            title="Composición"
            addLabel="Agregar fibra"
            has={rows.length > 0}
            hint="Si la etiqueta dice de qué está hecha, agrégalo aquí."
            onAdd={() => {
              const key = nextKey++
              setAdded(key)
              setRows((current) => [
                ...current,
                {
                  key,
                  fiber: 'algodón',
                  other: '',
                  percent: current.length ? '' : '100',
                },
              ])
            }}
          >
            {rows.map((r, i) => (
              <div
                key={r.key}
                className={`${itemBox} flex flex-wrap items-end gap-2`}
              >
                <div className="min-w-36 flex-1">
                  <label
                    id={`${id}-fiber-${r.key}-label`}
                    htmlFor={`${id}-fiber-${r.key}`}
                    className="text-sm text-muted"
                  >
                    Fibra {i + 1}
                  </label>
                  <Select
                    id={`${id}-fiber-${r.key}`}
                    autoFocus={r.key === added}
                    value={r.fiber}
                    onChange={(v) => updateRow(r.key, { fiber: v })}
                  >
                    {FIBERS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </Select>
                </div>
                {r.fiber === OTHER_FIBER && (
                  <div className="min-w-36 flex-1">
                    <label
                      htmlFor={`${id}-fiber-other-${r.key}`}
                      className="text-sm text-muted"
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
                    className="text-sm text-muted"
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
          </AddSection>
          {composition.length > 0 && total !== 100 && (
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Las fibras suman {total}%, no 100%. Puedes guardarla igual.
            </p>
          )}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice
            label="Tejido"
            id={`${id}-structure`}
            value={structure}
            labels={STRUCTURE_LABELS}
            onChange={setStructure}
          />
          <Field label="Peso" htmlFor={`${id}-weight`}>
            <Select
              id={`${id}-weight`}
              value={weight}
              onChange={(v) => setWeight(v as Weight | '')}
            >
              <option value="">Sin dato</option>
              {(Object.keys(WEIGHT_LABELS) as Weight[]).map((w) => (
                <option key={w} value={w}>
                  {WEIGHT_LABELS[w]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Gramos por m²"
            htmlFor={`${id}-gsm`}
            hint="Opcional, si la tienda lo indica."
          >
            <input
              id={`${id}-gsm`}
              className={input}
              inputMode="decimal"
              value={gsm}
              onChange={(e) => setGsm(e.target.value)}
            />
          </Field>
          <Field
            label="Elasticidad (%)"
            htmlFor={`${id}-stretch`}
            hint="0 si no estira. Si 10 cm llegan a 12 cm sin forzar, es 20%."
          >
            <input
              id={`${id}-stretch`}
              className={input}
              inputMode="decimal"
              value={stretch}
              onChange={(e) => setStretch(e.target.value)}
            />
          </Field>
          <Choice
            label="Caída"
            id={`${id}-drape`}
            value={drape}
            labels={DRAPE_LABELS}
            onChange={setDrape}
          />
          <Choice
            label="Transparencia"
            id={`${id}-sheer`}
            value={sheerness}
            labels={SHEERNESS_LABELS}
            onChange={setSheerness}
          />
        </div>
      </FormGroup>

      <FormGroup
        title="Cuidado y costura"
        summary={[ease && EASE_LABELS[ease], care, shrinkage]}
        open={open.care}
        onToggle={(o) => toggle('care', o)}
        hint
      >
        <p className="text-sm text-muted">
          Se completa según el tipo y la composición. Es orientativo: cámbialo
          si sabes algo distinto.
        </p>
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
            <Select
              id={`${id}-ease`}
              value={ease ?? ''}
              onChange={(v) => setEaseMine((v || null) as Ease | null)}
            >
              <option value="">Sin dato</option>
              {(Object.keys(EASE_LABELS) as Ease[]).map((k) => (
                <option key={k} value={k}>
                  {EASE_LABELS[k]}
                </option>
              ))}
            </Select>
            <UseSuggestion
              show={Boolean(easeMine && suggestion.ease)}
              onClick={() => setEaseMine(null)}
            />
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
            <UseSuggestion
              show={Boolean(careMine && suggestion.care)}
              onClick={() => setCareMine(null)}
            />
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
            <UseSuggestion
              show={Boolean(shrinkMine && suggestion.shrinkage)}
              onClick={() => setShrinkMine(null)}
            />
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
            <p className="flex items-center gap-2 font-medium">
              Ideas de proyectos <SourceTag source="suggested" />
            </p>
            <p>{suggestion.ideas.join(' · ')}</p>
          </div>
        )}
      </FormGroup>

      <FormGroup
        title="Orden y notas"
        summary={[
          commonDraft.location,
          ...commonDraft.tags,
          notes.trim() && 'con notas',
        ]}
        open={open.order}
        onToggle={(o) => toggle('order', o)}
      >
        <CommonFields
          part="storage"
          value={commonDraft}
          onChange={setCommonDraft}
          priceLabel="Precio por metro"
          priceHint="Lo que cuesta un metro."
        />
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
