// The quick form (CO-43): in the shop, only what is needed to find it again.
import { useId, useState, type FormEvent } from 'react'
import { buttonPrimary, card, input } from '../../components/classes.ts'
import { ErrorMessage } from '../../components/ui.tsx'
import { TYPE_GROUPS } from './fabricTypes.ts'
import { quickFabric } from './quick.ts'
import type { FabricInput } from './types.ts'

const parseNumber = (s: string) =>
  s.trim() === '' ? null : Number(s.trim().replace(',', '.'))

export default function QuickFabricForm({
  onSubmit,
}: {
  onSubmit: (input: FabricInput) => Promise<void>
}) {
  const id = useId()
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [meters, setMeters] = useState('')
  const [width, setWidth] = useState('')
  const [wish, setWish] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim() && !type)
      return setError('Escribe el nombre o elige el tipo de tela.')
    const m = parseNumber(meters)
    const w = parseNumber(width)
    if ([m, w].some((n) => n !== null && (Number.isNaN(n) || n <= 0)))
      return setError('Largo y ancho tienen que ser números, por ejemplo 2,5.')
    setError(null)
    setSaving(true)
    try {
      await onSubmit(quickFabric({ name, type, meters: m, widthCm: w, wish }))
      setName('')
      setType('')
      setMeters('')
      setWidth('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-4 p-5`} noValidate>
      <p className="text-sm text-muted">
        Nombre o tipo, largo y ancho. El resto lo completas después, desde
        Editar.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor={`${id}-name`} className="font-medium">
            Nombre
          </label>
          <input
            id={`${id}-name`}
            className={input}
            value={name}
            maxLength={80}
            autoFocus
            placeholder="Por ejemplo «Lino crudo de la feria»"
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-type`} className="font-medium">
            Tipo de tela
          </label>
          <select
            id={`${id}-type`}
            className={input}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">Sin elegir</option>
            {TYPE_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-meters`} className="font-medium">
            Largo (m)
          </label>
          <input
            id={`${id}-meters`}
            className={input}
            inputMode="decimal"
            value={meters}
            disabled={wish}
            onChange={(e) => setMeters(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-width`} className="font-medium">
            Ancho (cm)
          </label>
          <input
            id={`${id}-width`}
            className={input}
            inputMode="decimal"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
          />
        </div>
      </div>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          className="size-4 accent-brand"
          checked={wish}
          onChange={(e) => setWish(e.target.checked)}
        />
        Es un deseo: todavía no la compré
      </label>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <button type="submit" className={buttonPrimary} disabled={saving}>
        {saving ? 'Guardando…' : 'Guardar y cargar otra'}
      </button>
    </form>
  )
}
