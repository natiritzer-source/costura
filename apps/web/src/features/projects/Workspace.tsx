// The project's workspace: patterns (as text for now), fabrics and notions from
// the stash or still to buy, other materials, what is needed, used and missing,
// and what the materials cost. Every change is saved right away.
import { useId, useState, type ReactNode } from 'react'
import { Layers, Link2, Package, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  buttonSecondary,
  card,
  iconButton,
  input,
} from '../../components/classes.ts'
import type { Photo } from '../../components/common.ts'
import { parsePrice } from '../../components/commonDraft.ts'
import { formatPrice } from '../../components/format.ts'
import { fileUrl } from '../../lib/api.ts'
import { fabricTitle, typeLabel } from '../fabrics/format.ts'
import type { Fabric } from '../fabrics/types.ts'
import {
  amountText,
  mainUnit,
  notionTitle,
  withUsed,
} from '../notions/format.ts'
import type { Notion } from '../notions/types.ts'
import { fabricRow, notionRow } from './rows.ts'
import StashPicker, { type Choice } from './StashPicker.tsx'
import type { Project, ProjectInput } from './types.ts'
import {
  materialsCost,
  remaining,
  shortage,
  usedAmount,
  usedMeters,
} from './usage.ts'

type Props = {
  project: Project
  // Every project, this one included, for what is left of each item.
  projects: Project[]
  fabrics: Fabric[]
  notions: Notion[]
  busy: boolean
  // Builds the change from the last saved project, so quick edits add up.
  save: (change: (current: Project) => Partial<ProjectInput>) => void
}

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 2 })
const numberText = (n: number | null) =>
  n === null ? '' : String(n).replace('.', ',')
const parseNumber = (s: string) =>
  s.trim() === '' ? null : Number(s.trim().replace(',', '.'))
const replace = <T,>(list: T[], i: number, row: T) =>
  list.map((r, j) => (j === i ? row : r))
// A number field: refuses what is not a number by putting the old value back.
const amount = (text: string, apply: (n: number | null) => void) => {
  const n = parseNumber(text)
  if (n !== null && (Number.isNaN(n) || n < 0)) return false
  apply(n)
}

// A text input that saves when it loses focus, if it changed.
function SavedInput({
  label,
  value,
  onSave,
  inputMode,
  maxLength,
  className = '',
}: {
  label: string
  value: string
  onSave: (v: string) => boolean | void
  inputMode?: 'decimal'
  maxLength?: number
  className?: string
}) {
  const id = useId()
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(value)
  }
  return (
    <div className={`space-y-1 ${className}`}>
      <label htmlFor={id} className="text-sm text-muted">
        {label}
      </label>
      <input
        id={id}
        className={input}
        value={text}
        inputMode={inputMode}
        maxLength={maxLength}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text !== value && onSave(text) === false) setText(value)
        }}
        onKeyDown={(e) =>
          e.key === 'Enter' && (e.target as HTMLInputElement).blur()
        }
      />
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${card} space-y-4 p-5`} aria-label={title}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Remove({
  label,
  onClick,
  busy,
}: {
  label: string
  onClick: () => void
  busy: boolean
}) {
  return (
    <button
      type="button"
      className={`${iconButton} self-end`}
      aria-label={label}
      title="Quitar"
      onClick={onClick}
      disabled={busy}
    >
      <Trash2 className="size-4" aria-hidden />
    </button>
  )
}

function Thumb({
  photo,
  icon: Icon,
}: {
  photo: Photo | undefined
  icon: typeof Layers
}) {
  return photo ? (
    <img
      src={fileUrl(photo.thumb)}
      alt=""
      className="size-12 shrink-0 rounded-md object-cover"
    />
  ) : (
    <span
      className="flex size-12 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand/60"
      aria-hidden
    >
      <Icon className="size-5" />
    </span>
  )
}

// «Opción» / «Elegida» switch for a row.
function OptionToggle({
  option,
  busy,
  onChange,
}: {
  option: boolean
  busy: boolean
  onChange: (option: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2 self-end pb-2 text-sm">
      <input
        type="checkbox"
        className="size-4 accent-brand"
        checked={option}
        disabled={busy}
        onChange={(e) => onChange(e.target.checked)}
      />
      Solo una opción
    </label>
  )
}

// What the row says about having enough: missing, to buy, or what is left.
function Status({
  missing,
  toBuy,
  left,
  unit,
}: {
  missing: number | null
  toBuy: number | null
  left: number | null
  unit: string
}) {
  if (toBuy !== null)
    return (
      <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
        Por comprar{toBuy ? `: ${num(toBuy)} ${unit}` : ''}
      </p>
    )
  if (missing)
    return (
      <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
        Te faltan {num(missing)} {unit}
      </p>
    )
  if (missing === 0) return <p className="text-sm text-brand">Te alcanza</p>
  if (left !== null)
    return (
      <p className="text-sm text-muted">
        Quedan {num(left)} {unit}
      </p>
    )
  return null
}

export default function Workspace({
  project,
  projects,
  fabrics,
  notions,
  busy,
  save,
}: Props) {
  const [patternName, setPatternName] = useState('')
  const [otherName, setOtherName] = useState('')
  const patternId = useId()
  const otherId = useId()
  // While it is an idea, what you add is a candidate.
  const asOption = project.status === 'idea'
  const all = [...projects.filter((p) => p.id !== project.id), project]
  const fabricLeft = (f: Fabric) =>
    remaining(f.meters, usedMeters(f.id, all))?.left ?? null
  const notionLeft = (n: Notion) => {
    const main = mainUnit(n).key
    return main === 'fullness' || n[main] === null
      ? null
      : Math.max(0, n[main] - usedAmount(n.id, all))
  }

  const fabricChoices: Choice[] = fabrics
    .filter(
      (f) => !f.archived && !project.fabrics.some((x) => x.fabricId === f.id),
    )
    .map((f) => {
      const left = fabricLeft(f)
      return {
        id: f.id,
        title: fabricTitle(f),
        detail: [
          typeLabel(f.type),
          f.widthCm ? `${f.widthCm} cm de ancho` : '',
          left !== null ? `quedan ${num(left)} m` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        photo: f.photos[0],
      }
    })
  const notionChoices: Choice[] = notions
    .filter(
      (n) => !n.archived && !project.notions.some((x) => x.notionId === n.id),
    )
    .map((n) => ({
      id: n.id,
      title: notionTitle(n),
      detail: amountText(withUsed(n, usedAmount(n.id, all))),
      photo: n.photos[0],
    }))

  const options =
    project.fabrics.filter((f) => f.option).length +
    project.notions.filter((n) => n.option).length
  const cost = materialsCost(project, fabrics, notions)
  const create = (kind: 'telas/nueva' | 'merceria/nueva') =>
    `/${kind}?proyecto=${project.id}`

  return (
    <>
      {options > 0 && !asOption && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950">
          <p>
            {options === 1
              ? 'Queda 1 opción sin elegir.'
              : `Quedan ${options} opciones sin elegir.`}{' '}
            Las opciones no cuentan para lo que te falta ni para el costo.
          </p>
          <button
            type="button"
            className={buttonSecondary}
            disabled={busy}
            onClick={() =>
              save((cur) => ({
                fabrics: cur.fabrics.filter((f) => !f.option),
                notions: cur.notions.filter((n) => !n.option),
              }))
            }
          >
            Quitar las opciones
          </button>
        </div>
      )}

      <Section title="Patrones">
        {project.patterns.length === 0 && (
          <p className="text-sm text-muted">
            Anota el patrón que vas a usar, su talle y los ajustes.
          </p>
        )}
        <ul className="space-y-3">
          {project.patterns.map((p, i) => (
            <li
              key={i}
              className="flex flex-wrap items-start gap-2 border-b border-line pb-3 last:border-0"
            >
              <SavedInput
                label="Patrón"
                className="min-w-48 flex-[2]"
                value={p.name}
                maxLength={120}
                onSave={(v) =>
                  v.trim()
                    ? save((cur) => ({
                        patterns: replace(cur.patterns, i, {
                          ...cur.patterns[i],
                          name: v.trim(),
                        }),
                      }))
                    : false
                }
              />
              <SavedInput
                label="Talle"
                className="w-24"
                value={p.size}
                maxLength={40}
                onSave={(v) =>
                  save((cur) => ({
                    patterns: replace(cur.patterns, i, {
                      ...cur.patterns[i],
                      size: v,
                    }),
                  }))
                }
              />
              <SavedInput
                label="Ajustes"
                className="min-w-48 flex-[3]"
                value={p.notes}
                maxLength={1000}
                onSave={(v) =>
                  save((cur) => ({
                    patterns: replace(cur.patterns, i, {
                      ...cur.patterns[i],
                      notes: v,
                    }),
                  }))
                }
              />
              <Remove
                label={`Quitar el patrón ${p.name}`}
                busy={busy}
                onClick={() =>
                  save((cur) => ({
                    patterns: cur.patterns.filter((_, j) => j !== i),
                  }))
                }
              />
            </li>
          ))}
        </ul>
        {project.patterns.length < 5 && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!patternName.trim()) return
              save((cur) => ({
                patterns: [
                  ...cur.patterns,
                  { name: patternName.trim(), size: '', notes: '' },
                ],
              }))
              setPatternName('')
            }}
          >
            <label htmlFor={patternId} className="sr-only">
              Nombre del patrón
            </label>
            <input
              id={patternId}
              className={input}
              value={patternName}
              maxLength={120}
              placeholder="Nombre del patrón, por ejemplo «Wiksten Shift»"
              onChange={(e) => setPatternName(e.target.value)}
            />
            <button
              type="submit"
              className={`${buttonSecondary} whitespace-nowrap`}
              disabled={busy || !patternName.trim()}
            >
              Agregar patrón
            </button>
          </form>
        )}
      </Section>

      <Section title="Telas">
        {project.fabrics.length === 0 && (
          <p className="text-sm text-muted">
            Agrega las telas que vas a usar, incluida la entretela y el forro, y
            cuántos metros necesitas.
          </p>
        )}
        <ul className="space-y-4">
          {project.fabrics.map((row, i) => {
            const fabric = row.fabricId
              ? fabrics.find((f) => f.id === row.fabricId)
              : undefined
            const name = fabric
              ? fabricTitle(fabric)
              : row.fabricId
                ? 'Tela eliminada'
                : row.wanted
            const left = fabric ? fabricLeft(fabric) : null
            const set = (change: Partial<typeof row>) =>
              save((cur) => ({
                fabrics: replace(cur.fabrics, i, {
                  ...cur.fabrics[i],
                  ...change,
                }),
              }))
            return (
              <li
                key={row.fabricId ?? `wanted-${i}`}
                className="space-y-2 border-b border-line pb-4 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <Thumb photo={fabric?.photos[0]} icon={Layers} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {fabric ? (
                        <Link
                          to={`/telas/${fabric.id}`}
                          className="text-brand underline"
                        >
                          {name}
                        </Link>
                      ) : (
                        <span className={row.fabricId ? 'text-muted' : ''}>
                          {name}
                        </span>
                      )}
                      {row.option && (
                        <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                          Opción
                        </span>
                      )}
                    </p>
                    {fabric && (
                      <p className="text-sm text-muted">
                        {[
                          typeLabel(fabric.type),
                          fabric.widthCm ? `${fabric.widthCm} cm de ancho` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                    <Status
                      unit="m"
                      left={left}
                      toBuy={
                        row.fabricId
                          ? null
                          : Math.max(
                              0,
                              (row.neededMeters ?? 0) - (row.usedMeters ?? 0),
                            )
                      }
                      missing={
                        row.option || !fabric
                          ? null
                          : shortage(
                              row.neededMeters,
                              row.usedMeters ?? 0,
                              left,
                            )
                      }
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <SavedInput
                    label="Para qué"
                    className="min-w-40 flex-1"
                    value={row.use}
                    maxLength={200}
                    onSave={(v) => set({ use: v })}
                  />
                  <SavedInput
                    label="Necesito (m)"
                    className="w-28"
                    inputMode="decimal"
                    value={numberText(row.neededMeters)}
                    onSave={(v) => amount(v, (n) => set({ neededMeters: n }))}
                  />
                  <SavedInput
                    label="Usé (m)"
                    className="w-28"
                    inputMode="decimal"
                    value={numberText(row.usedMeters)}
                    onSave={(v) => amount(v, (n) => set({ usedMeters: n }))}
                  />
                  <OptionToggle
                    option={row.option}
                    busy={busy}
                    onChange={(option) => set({ option })}
                  />
                  <Remove
                    label={`Quitar ${name}`}
                    busy={busy}
                    onClick={() =>
                      save((cur) => ({
                        fabrics: cur.fabrics.filter((_, j) => j !== i),
                      }))
                    }
                  />
                </div>
                {!row.fabricId && (
                  <StashPicker
                    label={
                      <>
                        <Link2 className="size-4" aria-hidden />
                        Vincular a una tela tuya
                      </>
                    }
                    empty="No tienes telas para vincular."
                    choices={fabricChoices}
                    busy={busy}
                    onPick={(fabricId) => set({ fabricId, wanted: '' })}
                  />
                )}
              </li>
            )
          })}
        </ul>
        {project.fabrics.length < 20 && (
          <StashPicker
            label="Agregar tela"
            empty="No tienes telas cargadas."
            choices={fabricChoices}
            busy={busy}
            onPick={(fabricId) =>
              save((cur) => ({
                fabrics: [
                  ...cur.fabrics,
                  fabricRow({ fabricId, option: asOption }),
                ],
              }))
            }
            onWanted={(wanted) =>
              save((cur) => ({
                fabrics: [
                  ...cur.fabrics,
                  fabricRow({ wanted, option: asOption }),
                ],
              }))
            }
            createTo={create('telas/nueva')}
            createLabel="Crear tela nueva"
          />
        )}
      </Section>

      <Section title="Mercería">
        {project.notions.length === 0 && (
          <p className="text-sm text-muted">
            Cierres, botones, hilo, elástico: agrega lo que lleva y cuánto.
          </p>
        )}
        <ul className="space-y-4">
          {project.notions.map((row, i) => {
            const notion = row.notionId
              ? notions.find((n) => n.id === row.notionId)
              : undefined
            const name = notion
              ? notionTitle(notion)
              : row.notionId
                ? 'Mercería eliminada'
                : row.wanted
            const unit = notion ? mainUnit(notion) : null
            const spool = unit?.key === 'fullness'
            const left = notion ? notionLeft(notion) : null
            const unitText = unit && !spool ? unit.unit : ''
            const set = (change: Partial<typeof row>) =>
              save((cur) => ({
                notions: replace(cur.notions, i, {
                  ...cur.notions[i],
                  ...change,
                }),
              }))
            return (
              <li
                key={row.notionId ?? `wanted-${i}`}
                className="space-y-2 border-b border-line pb-4 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <Thumb photo={notion?.photos[0]} icon={Package} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {notion ? (
                        <Link
                          to={`/merceria/${notion.id}`}
                          className="text-brand underline"
                        >
                          {name}
                        </Link>
                      ) : (
                        <span className={row.notionId ? 'text-muted' : ''}>
                          {name}
                        </span>
                      )}
                      {row.option && (
                        <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                          Opción
                        </span>
                      )}
                    </p>
                    {spool ? (
                      <p className="text-sm text-muted">
                        {amountText(notion!)} · lo que queda se anota en el
                        carretel
                      </p>
                    ) : (
                      <Status
                        unit={unitText}
                        left={left}
                        toBuy={
                          row.notionId
                            ? null
                            : Math.max(
                                0,
                                (row.neededAmount ?? 0) - (row.usedAmount ?? 0),
                              )
                        }
                        missing={
                          row.option || !notion
                            ? null
                            : shortage(
                                row.neededAmount,
                                row.usedAmount ?? 0,
                                left,
                              )
                        }
                      />
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  {!spool && (
                    <>
                      <SavedInput
                        label={`Necesito${unitText ? ` (${unitText})` : ''}`}
                        className="w-32"
                        inputMode="decimal"
                        value={numberText(row.neededAmount)}
                        onSave={(v) =>
                          amount(v, (n) => set({ neededAmount: n }))
                        }
                      />
                      <SavedInput
                        label={`Usé${unitText ? ` (${unitText})` : ''}`}
                        className="w-32"
                        inputMode="decimal"
                        value={numberText(row.usedAmount)}
                        onSave={(v) => amount(v, (n) => set({ usedAmount: n }))}
                      />
                    </>
                  )}
                  <OptionToggle
                    option={row.option}
                    busy={busy}
                    onChange={(option) => set({ option })}
                  />
                  <Remove
                    label={`Quitar ${name}`}
                    busy={busy}
                    onClick={() =>
                      save((cur) => ({
                        notions: cur.notions.filter((_, j) => j !== i),
                      }))
                    }
                  />
                </div>
                {!row.notionId && (
                  <StashPicker
                    label={
                      <>
                        <Link2 className="size-4" aria-hidden />
                        Vincular a mercería tuya
                      </>
                    }
                    empty="No tienes mercería para vincular."
                    choices={notionChoices}
                    busy={busy}
                    onPick={(notionId) => set({ notionId, wanted: '' })}
                  />
                )}
              </li>
            )
          })}
        </ul>
        {project.notions.length < 40 && (
          <StashPicker
            label="Agregar mercería"
            empty="No tienes mercería cargada."
            choices={notionChoices}
            busy={busy}
            onPick={(notionId) =>
              save((cur) => ({
                notions: [
                  ...cur.notions,
                  notionRow({ notionId, option: asOption }),
                ],
              }))
            }
            onWanted={(wanted) =>
              save((cur) => ({
                notions: [
                  ...cur.notions,
                  notionRow({ wanted, option: asOption }),
                ],
              }))
            }
            createTo={create('merceria/nueva')}
            createLabel="Crear mercería nueva"
          />
        )}
      </Section>

      <Section title="Otros materiales">
        {project.others.length === 0 && (
          <p className="text-sm text-muted">
            Guata, relleno, pintura para tela… lo que no está en Telas ni en
            Mercería.
          </p>
        )}
        <ul className="space-y-3">
          {project.others.map((o, i) => (
            <li
              key={i}
              className="flex flex-wrap items-start gap-2 border-b border-line pb-3 last:border-0"
            >
              <SavedInput
                label="Material"
                className="min-w-48 flex-[2]"
                value={o.name}
                maxLength={120}
                onSave={(v) =>
                  v.trim()
                    ? save((cur) => ({
                        others: replace(cur.others, i, {
                          ...cur.others[i],
                          name: v.trim(),
                        }),
                      }))
                    : false
                }
              />
              <SavedInput
                label="Cantidad"
                className="w-32"
                value={o.amount}
                maxLength={40}
                onSave={(v) =>
                  save((cur) => ({
                    others: replace(cur.others, i, {
                      ...cur.others[i],
                      amount: v,
                    }),
                  }))
                }
              />
              <SavedInput
                label="Precio"
                className="w-32"
                inputMode="decimal"
                value={
                  o.price === null ? '' : String(o.price).replace('.', ',')
                }
                onSave={(v) => {
                  const price = parsePrice(v)
                  if (price !== null && Number.isNaN(price)) return false
                  save((cur) => ({
                    others: replace(cur.others, i, { ...cur.others[i], price }),
                  }))
                }}
              />
              <Remove
                label={`Quitar ${o.name}`}
                busy={busy}
                onClick={() =>
                  save((cur) => ({
                    others: cur.others.filter((_, j) => j !== i),
                  }))
                }
              />
            </li>
          ))}
        </ul>
        {project.others.length < 30 && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!otherName.trim()) return
              save((cur) => ({
                others: [
                  ...cur.others,
                  { name: otherName.trim(), amount: '', price: null },
                ],
              }))
              setOtherName('')
            }}
          >
            <label htmlFor={otherId} className="sr-only">
              Nombre del material
            </label>
            <input
              id={otherId}
              className={input}
              value={otherName}
              maxLength={120}
              placeholder="Por ejemplo «Guata»"
              onChange={(e) => setOtherName(e.target.value)}
            />
            <button
              type="submit"
              className={`${buttonSecondary} whitespace-nowrap`}
              disabled={busy || !otherName.trim()}
            >
              Agregar material
            </button>
          </form>
        )}
      </Section>

      <Section title="Costo de materiales">
        <p className="text-2xl font-semibold">{formatPrice(cost.total)}</p>
        <p className="text-sm text-muted">
          Lo que usaste de cada tela y mercería elegida, según lo que pagaste
          por ella, más los otros materiales.
          {cost.missing > 0 &&
            ` No cuenta ${cost.missing === 1 ? '1 material' : `${cost.missing} materiales`} sin precio o sin cantidad comprada.`}
        </p>
      </Section>
    </>
  )
}
