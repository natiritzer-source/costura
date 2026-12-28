// The size by eye, and the table used to recommend one from measurements.
import { useId } from 'react'
import Select from '../../components/Select.tsx'
import { input } from '../../components/classes.ts'
import { LETTERS, TABLE_LABELS, adviceFor, adviceText } from './sizes.ts'
import type { TakeDraft } from './takeDraft.ts'
import { parseCm } from './takes.ts'
import { SIZE_TABLES, type SizeTable, type Take } from './types.ts'

export type SizeDraft = { size: string; sizeTable: SizeTable | null }

export default function SizeFields({
  value,
  measures,
  onChange,
}: {
  value: SizeDraft
  measures: TakeDraft['values'] // as they are being typed
  onChange: (next: SizeDraft) => void
}) {
  const id = useId()
  const values: Take['values'] = {}
  for (const key of ['bust', 'waist', 'hip'] as const) {
    const cm = parseCm(measures[key] ?? '')
    if (cm) values[key] = cm
  }
  const advice = value.sizeTable
    ? adviceText(adviceFor(values, value.sizeTable))
    : ''
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1">
        <label htmlFor={`${id}-size`} className="font-medium">
          Talle a ojo
        </label>
        <input
          id={`${id}-size`}
          className={input}
          value={value.size}
          maxLength={20}
          list={`${id}-sizes`}
          autoComplete="off"
          placeholder="Por ejemplo «M»"
          onChange={(e) => onChange({ ...value, size: e.target.value })}
        />
        <datalist id={`${id}-sizes`}>
          {LETTERS.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
        <p className="text-sm text-muted">
          Para cuando no puedes tomarle las medidas. También vale «42» u «8
          años».
        </p>
      </div>
      <div className="space-y-1">
        <label
          id={`${id}-table-label`}
          htmlFor={`${id}-table`}
          className="font-medium"
        >
          Tabla de talles
        </label>
        <Select
          id={`${id}-table`}
          value={value.sizeTable ?? ''}
          onChange={(v) =>
            onChange({
              ...value,
              sizeTable: (v || null) as SizeTable | null,
            })
          }
        >
          <option value="">Sin elegir</option>
          {SIZE_TABLES.map((t) => (
            <option key={t} value={t}>
              {TABLE_LABELS[t]}
            </option>
          ))}
        </Select>
        <p className="text-sm text-muted">
          Con ella se recomienda un talle según el busto, la cintura y la
          cadera.
        </p>
      </div>
      <p className="sm:col-span-2" aria-live="polite">
        {advice && (
          <>
            Talle recomendado con estas medidas: <strong>{advice}</strong>
          </>
        )}
      </p>
    </div>
  )
}
