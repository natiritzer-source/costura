// The size of a person: recommended from the current measurements, by eye, or
// both.
import { Link } from 'react-router-dom'
import { buttonSecondary, card } from '../../components/classes.ts'
import {
  TABLE_LABELS,
  adviceFor,
  adviceText,
  keyLabel,
  usualMeasures,
} from './sizes.ts'
import { currentTake } from './takes.ts'
import { SIZE_TABLES, type Person, type SizeTable } from './types.ts'

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 1 })

export default function SizeCard({
  person,
  busy,
  onTable,
}: {
  person: Person
  busy: boolean
  onTable: (table: SizeTable) => void
}) {
  const { size, sizeTable: table } = person
  const values = currentTake(person.takes)?.values
  const usable =
    !!values && (['bust', 'waist', 'hip'] as const).some((k) => values[k])
  const advice = table && values ? adviceFor(values, table) : null
  const text = advice ? adviceText(advice) : ''
  const usual = size && table && !text ? usualMeasures(size, table) : []
  const edit = `/medidas/${person.id}/editar`

  return (
    <section className={`${card} space-y-3 p-5`} aria-label="Talle">
      <h2 className="text-lg font-semibold">Talle</h2>
      {text && (
        <div>
          <p className="text-2xl font-semibold">{text}</p>
          <p className="text-sm text-muted">
            Recomendado según sus medidas, con la tabla de{' '}
            {TABLE_LABELS[table!].toLowerCase()}.
          </p>
        </div>
      )}
      {size && (
        <p className={text ? '' : 'text-2xl font-semibold'}>
          {text ? `A ojo: ${size}` : `${size} `}
          {!text && (
            <span className="text-sm font-normal text-muted">a ojo</span>
          )}
        </p>
      )}
      {advice && advice.parts.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-sm">
          {advice.parts.map((p) => (
            <li
              key={p.key}
              className="rounded-full border border-line bg-bg/50 px-3 py-1"
            >
              {keyLabel(p.key, table!)} {num(p.cm)} cm:{' '}
              <strong>{p.size ?? 'fuera de la tabla'}</strong>
            </li>
          ))}
        </ul>
      )}
      {usual.length > 0 && (
        <p className="text-sm text-muted">
          Suele medir{' '}
          {usual
            .map(
              (u) =>
                `${keyLabel(u.key, table!).toLowerCase()} ${u.from}–${u.to}`,
            )
            .join(', ')}{' '}
          cm.
        </p>
      )}
      {usable && !table && (
        <div className="space-y-2">
          <p>¿Con qué tabla te recomiendo un talle?</p>
          <div className="flex flex-wrap gap-2">
            {SIZE_TABLES.map((t) => (
              <button
                key={t}
                type="button"
                className={buttonSecondary}
                disabled={busy}
                onClick={() => onTable(t)}
              >
                {TABLE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
      )}
      {!usable && (
        <p className="text-sm text-muted">
          {size
            ? 'Con el busto, la cintura o la cadera te puedo recomendar un talle.'
            : 'Si no puedes tomarle las medidas, '}
          {!size && (
            <Link to={edit} className="text-brand underline">
              pon un talle a ojo
            </Link>
          )}
          {!size && '.'}
        </p>
      )}
      {(text || usual.length > 0) && (
        <p className="text-sm text-muted">
          Es orientativo (norma europea EN 13402). Cada patrón trae su tabla:
          compárala antes de cortar.
        </p>
      )}
    </section>
  )
}
