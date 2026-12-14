// The size by eye, and the table used to recommend one from measurements.
import { useId } from 'react'
import { input } from '../../components/classes.ts'
import { LETTERS, TABLE_LABELS } from './sizes.ts'
import { SIZE_TABLES, type SizeTable } from './types.ts'

export type SizeDraft = { size: string; sizeTable: SizeTable | null }

export default function SizeFields({
  value,
  onChange,
}: {
  value: SizeDraft
  onChange: (next: SizeDraft) => void
}) {
  const id = useId()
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
        <label htmlFor={`${id}-table`} className="font-medium">
          Tabla de talles
        </label>
        <select
          id={`${id}-table`}
          className={input}
          value={value.sizeTable ?? ''}
          onChange={(e) =>
            onChange({
              ...value,
              sizeTable: (e.target.value || null) as SizeTable | null,
            })
          }
        >
          <option value="">Sin elegir</option>
          {SIZE_TABLES.map((t) => (
            <option key={t} value={t}>
              {TABLE_LABELS[t]}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted">
          Con ella se recomienda un talle según las medidas.
        </p>
      </div>
    </div>
  )
}
