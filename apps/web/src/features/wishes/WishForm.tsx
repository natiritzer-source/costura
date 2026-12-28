// Add or change a wish (CO-93): kind, name, where to buy it, its picture and how
// much. Pasting a link where the name goes fills both.
import { useId, useState, type FormEvent } from 'react'
import { Heart } from 'lucide-react'
import Select from '../../components/Select.tsx'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../../components/classes.ts'
import { ErrorMessage } from '../../components/ui.tsx'
import { CoverButton } from '../projects/LinkedTools.tsx'
import { findCover } from '../projects/patterns.ts'
import { Thumb } from '../projects/Thumb.tsx'
import { splitLink } from '../projects/types.ts'
import { createWish, updateWish } from './api.ts'
import { WISH_KINDS, type Wish, type WishKind } from './types.ts'
import { KIND_LABELS, UNITS } from './units.ts'

const numberText = (n: number | null) =>
  n === null ? '' : String(n).replace('.', ',')

export default function WishForm({
  kind = 'fabric',
  initial,
  usedByProjects = false,
  onSaved,
  onCancel,
}: {
  kind?: WishKind
  initial?: Wish
  // Its amount is what the projects need: not asked here.
  usedByProjects?: boolean
  onSaved: (wish: Wish) => void
  onCancel: () => void
}) {
  const id = useId()
  const [form, setForm] = useState({
    kind: initial?.kind ?? kind,
    name: initial?.name ?? '',
    url: initial?.url ?? '',
    cover: initial?.cover ?? null,
    quantity: numberText(initial?.quantity ?? null),
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (change: Partial<typeof form>) =>
    setForm((f) => ({ ...f, ...change }))
  const quantity =
    form.quantity.trim() === ''
      ? null
      : Number(form.quantity.trim().replace(',', '.'))
  const quantityOk =
    quantity === null || (!Number.isNaN(quantity) && quantity >= 0)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim() || !quantityOk) return
    setSaving(true)
    setError(null)
    try {
      // The picture of the shop's page, if it has one and there is none.
      let cover = form.cover
      if (form.url && cover === null)
        cover = await findCover(form.url).catch(() => null)
      const body = {
        kind: form.kind,
        name: form.name.trim(),
        url: form.url.trim(),
        cover,
        bought: initial?.bought ?? false,
        quantity: usedByProjects ? (initial?.quantity ?? null) : quantity,
      }
      onSaved(
        initial ? await updateWish(initial.id, body) : await createWish(body),
      )
    } catch (err) {
      setError(`No se pudo guardar el deseo: ${(err as Error).message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className={`${card} space-y-4 p-5`}
      aria-label={initial ? `Editar ${initial.name}` : 'Nuevo deseo'}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label
            id={`${id}-kind-label`}
            htmlFor={`${id}-kind`}
            className="text-sm text-muted"
          >
            Tipo
          </label>
          <Select
            id={`${id}-kind`}
            value={form.kind}
            onChange={(v) => set({ kind: v as WishKind })}
          >
            {WISH_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </Select>
        </div>
        <div className="min-w-48 flex-1 space-y-1">
          <label htmlFor={`${id}-name`} className="text-sm text-muted">
            Nombre
          </label>
          <input
            id={`${id}-name`}
            className={input}
            value={form.name}
            maxLength={2000}
            required
            autoFocus
            placeholder="Nombre o link de la tienda"
            onChange={(e) => set({ name: e.target.value })}
            // A link pasted or written here: its words are the name, and it
            // is the link.
            onPaste={(e) => {
              const { name, url } = splitLink(e.clipboardData.getData('text'))
              if (!url) return
              e.preventDefault()
              set({ name, url, cover: null })
            }}
            onBlur={() => {
              const { name, url } = splitLink(form.name)
              if (url) set({ name, url, cover: null })
            }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1 space-y-1">
          <label htmlFor={`${id}-url`} className="text-sm text-muted">
            Link de compra
          </label>
          <input
            id={`${id}-url`}
            type="url"
            className={input}
            value={form.url}
            maxLength={2000}
            placeholder="https://…"
            onChange={(e) =>
              set({
                url: e.target.value.trim(),
                // Another page: its picture is looked for again.
                cover: form.cover && form.url ? form.cover : null,
              })
            }
          />
        </div>
        {!usedByProjects && (
          <div className="w-40 space-y-1">
            <label htmlFor={`${id}-qty`} className="text-sm text-muted">
              Cantidad ({UNITS[form.kind]})
            </label>
            <input
              id={`${id}-qty`}
              inputMode="decimal"
              className={input}
              value={form.quantity}
              onChange={(e) => set({ quantity: e.target.value })}
            />
          </div>
        )}
      </div>
      {!quantityOk && (
        <p className="text-sm text-amber-800 dark:text-amber-300">
          Escribe la cantidad con números, por ejemplo 2,5.
        </p>
      )}
      {usedByProjects && (
        <p className="text-sm text-muted">
          La cantidad es la que dicen los proyectos que lo usan.
        </p>
      )}
      <div className="flex items-center gap-3">
        <Thumb photo={form.cover} icon={Heart} />
        <CoverButton
          name={form.name || 'el deseo'}
          text={form.cover ? 'Cambiar foto' : 'Subir foto'}
          disabled={saving}
          onCover={(cover) => set({ cover })}
        />
        {!form.cover && form.url && (
          <p className="text-sm text-muted">
            Si no subes una, se usa la de la página del link.
          </p>
        )}
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex gap-2">
        <button
          type="submit"
          className={buttonPrimary}
          disabled={saving || !form.name.trim() || !quantityOk}
        >
          {saving ? 'Guardando…' : initial ? 'Guardar' : 'Agregar deseo'}
        </button>
        <button
          type="button"
          className={buttonSecondary}
          disabled={saving}
          onClick={onCancel}
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
