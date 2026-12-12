// The project's workspace: patterns (as text for now), fabrics and notions from
// the stash, and how much of each was used. Every change is saved right away.
import { useId, useState, type ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  buttonSecondary,
  card,
  iconButton,
  input,
} from '../../components/classes.ts'
import { fabricTitle, sizeText, typeLabel } from '../fabrics/format.ts'
import type { Fabric } from '../fabrics/types.ts'
import { amountText, mainUnit, notionTitle } from '../notions/format.ts'
import type { Notion } from '../notions/types.ts'
import StashPicker from './StashPicker.tsx'
import type { Project, ProjectInput } from './types.ts'

type Props = {
  project: Project
  fabrics: Fabric[]
  notions: Notion[]
  busy: boolean
  save: (change: Partial<ProjectInput>) => void
}

const numberText = (n: number | null) =>
  n === null ? '' : String(n).replace('.', ',')
const parseNumber = (s: string) =>
  s.trim() === '' ? null : Number(s.trim().replace(',', '.'))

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

export default function Workspace({
  project,
  fabrics,
  notions,
  busy,
  save,
}: Props) {
  const [patternName, setPatternName] = useState('')
  const patternId = useId()
  const replace = <T,>(list: T[], i: number, row: T) =>
    list.map((r, j) => (j === i ? row : r))
  // A number field: refuses what is not a number by putting the old value back.
  const amount = (text: string, apply: (n: number | null) => void) => {
    const n = parseNumber(text)
    if (n !== null && (Number.isNaN(n) || n < 0)) return false
    apply(n)
  }

  const fabricChoices = fabrics
    .filter(
      (f) => !f.archived && !project.fabrics.some((x) => x.fabricId === f.id),
    )
    .map((f) => ({
      id: f.id,
      title: fabricTitle(f),
      detail: [typeLabel(f.type), sizeText(f)].filter(Boolean).join(' · '),
    }))
  const notionChoices = notions
    .filter(
      (n) => !n.archived && !project.notions.some((x) => x.notionId === n.id),
    )
    .map((n) => ({ id: n.id, title: notionTitle(n), detail: amountText(n) }))

  return (
    <>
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
                    ? save({
                        patterns: replace(project.patterns, i, {
                          ...p,
                          name: v.trim(),
                        }),
                      })
                    : false
                }
              />
              <SavedInput
                label="Talle"
                className="w-24"
                value={p.size}
                maxLength={40}
                onSave={(v) =>
                  save({
                    patterns: replace(project.patterns, i, { ...p, size: v }),
                  })
                }
              />
              <SavedInput
                label="Ajustes"
                className="min-w-48 flex-[3]"
                value={p.notes}
                maxLength={1000}
                onSave={(v) =>
                  save({
                    patterns: replace(project.patterns, i, { ...p, notes: v }),
                  })
                }
              />
              <Remove
                label={`Quitar el patrón ${p.name}`}
                busy={busy}
                onClick={() =>
                  save({ patterns: project.patterns.filter((_, j) => j !== i) })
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
              save({
                patterns: [
                  ...project.patterns,
                  { name: patternName.trim(), size: '', notes: '' },
                ],
              })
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
        <ul className="space-y-3">
          {project.fabrics.map((row, i) => {
            const fabric = fabrics.find((f) => f.id === row.fabricId)
            return (
              <li
                key={row.fabricId}
                className="space-y-2 border-b border-line pb-3 last:border-0"
              >
                {fabric ? (
                  <Link
                    to={`/telas/${fabric.id}`}
                    className="font-medium text-brand underline"
                  >
                    {fabricTitle(fabric)}
                  </Link>
                ) : (
                  <p className="font-medium text-muted">Tela eliminada</p>
                )}
                <div className="flex flex-wrap items-start gap-2">
                  <SavedInput
                    label="Para qué"
                    className="min-w-48 flex-1"
                    value={row.use}
                    maxLength={200}
                    onSave={(v) =>
                      save({
                        fabrics: replace(project.fabrics, i, {
                          ...row,
                          use: v,
                        }),
                      })
                    }
                  />
                  <SavedInput
                    label="Metros usados"
                    className="w-32"
                    inputMode="decimal"
                    value={numberText(row.usedMeters)}
                    onSave={(v) =>
                      amount(v, (n) =>
                        save({
                          fabrics: replace(project.fabrics, i, {
                            ...row,
                            usedMeters: n,
                          }),
                        }),
                      )
                    }
                  />
                  <Remove
                    label={`Quitar ${fabric ? fabricTitle(fabric) : 'la tela eliminada'}`}
                    busy={busy}
                    onClick={() =>
                      save({
                        fabrics: project.fabrics.filter((_, j) => j !== i),
                      })
                    }
                  />
                </div>
              </li>
            )
          })}
        </ul>
        {project.fabrics.length < 20 && (
          <StashPicker
            label="Agregar tela"
            empty="No tienes telas para agregar. Cárgalas en Telas."
            choices={fabricChoices}
            busy={busy}
            onPick={(fabricId) =>
              save({
                fabrics: [
                  ...project.fabrics,
                  { fabricId, use: '', usedMeters: null },
                ],
              })
            }
          />
        )}
      </Section>

      <Section title="Mercería">
        <ul className="space-y-3">
          {project.notions.map((row, i) => {
            const notion = notions.find((n) => n.id === row.notionId)
            const unit = notion ? mainUnit(notion) : null
            return (
              <li
                key={row.notionId}
                className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3 last:border-0"
              >
                <div className="min-w-48 flex-1">
                  {notion ? (
                    <Link
                      to={`/merceria/${notion.id}`}
                      className="font-medium text-brand underline"
                    >
                      {notionTitle(notion)}
                    </Link>
                  ) : (
                    <p className="font-medium text-muted">Mercería eliminada</p>
                  )}
                </div>
                {unit?.key === 'fullness' ? (
                  <p className="text-sm text-muted">
                    Lo que queda se anota en el carretel.
                  </p>
                ) : (
                  <SavedInput
                    label={`Cantidad usada${unit ? ` (${unit.unit})` : ''}`}
                    className="w-40"
                    inputMode="decimal"
                    value={numberText(row.usedAmount)}
                    onSave={(v) =>
                      amount(v, (n) =>
                        save({
                          notions: replace(project.notions, i, {
                            ...row,
                            usedAmount: n,
                          }),
                        }),
                      )
                    }
                  />
                )}
                <Remove
                  label={`Quitar ${notion ? notionTitle(notion) : 'la mercería eliminada'}`}
                  busy={busy}
                  onClick={() =>
                    save({ notions: project.notions.filter((_, j) => j !== i) })
                  }
                />
              </li>
            )
          })}
        </ul>
        {project.notions.length < 40 && (
          <StashPicker
            label="Agregar mercería"
            empty="No tienes mercería para agregar. Cárgala en Mercería."
            choices={notionChoices}
            busy={busy}
            onPick={(notionId) =>
              save({
                notions: [...project.notions, { notionId, usedAmount: null }],
              })
            }
          />
        )}
      </Section>
    </>
  )
}
