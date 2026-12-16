// The project's workspace: patterns, fabrics and notions from
// the stash or still to buy, other materials, what is needed, used and missing,
// and what the materials cost. Every change is saved right away.
import { useId, useState, type ReactNode } from 'react'
import { Layers, Package, Shapes } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  buttonSecondary,
  card,
  input,
  itemBox,
} from '../../components/classes.ts'
import AddSection from '../../components/AddSection.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import { parsePrice } from '../../components/commonDraft.ts'
import { formatPrice } from '../../components/format.ts'
import { fabricTitle, typeLabel } from '../fabrics/format.ts'
import { stockMeters } from '../fabrics/stock.ts'
import type { Fabric } from '../fabrics/types.ts'
import {
  amountText,
  mainUnit,
  notionTitle,
  withUsed,
} from '../notions/format.ts'
import type { Notion } from '../notions/types.ts'
import {
  AdjustCover,
  CoverButton,
  EditButton,
  NameAndLink,
  SiteLink,
} from './LinkedTools.tsx'
import PatternList from './PatternList.tsx'
import { Remove, SavedInput } from './RowInputs.tsx'
import { Thumb } from './Thumb.tsx'
import { fabricRow, notionRow, otherRow, wantedFrom } from './rows.ts'
import StashPicker, { StashPanel, type Choice } from './StashPicker.tsx'
import type { Linked, Project, ProjectInput } from './types.ts'
import { useCovers } from './useCovers.ts'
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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${card} space-y-4 p-5`} aria-label={title}>
      {children}
    </section>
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
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState<{ row: string; text: string } | null>(null)
  useCovers(project.fabrics, (change) =>
    save((cur) => ({ fabrics: change(cur.fabrics) })),
  )
  useCovers(project.notions, (change) =>
    save((cur) => ({ notions: change(cur.notions) })),
  )
  useCovers(project.others, (change) =>
    save((cur) => ({ others: change(cur.others) })),
  )
  const closeEditing = () => {
    setEditing(null)
    setError(null)
  }
  // Picture and link of a row: two buttons for its line, and what the pencil
  // opens, below. What is linked to the stash has its own name and photos.
  function linkTools(
    row: string,
    item: Linked & { name: string },
    set: (change: <T extends Linked & { name: string }>(cur: T) => T) => void,
    inStash = false,
  ) {
    const failed = (text: string | null) =>
      setError(text === null ? null : { row, text })
    return {
      buttons: (!inStash || item.url) && (
        <>
          {!inStash && (
            <CoverButton
              name={item.name}
              disabled={busy}
              onCover={(cover) => set((cur) => ({ ...cur, cover }))}
            />
          )}
          <EditButton
            label={`Editar ${item.name}`}
            title={inStash ? 'Editar el link' : 'Editar nombre y link'}
            open={editing === row}
            onClick={() => setEditing(editing === row ? null : row)}
          />
        </>
      ),
      panel: (
        <>
          {editing === row && (
            <div className="flex flex-wrap items-end gap-2">
              <NameAndLink
                item={item}
                nameLabel={inStash ? undefined : 'Nombre'}
                linkLabel="Link de la tienda"
                onChange={set}
                onError={failed}
              />
              {!inStash && (
                <AdjustCover
                  name={item.name}
                  cover={item.cover}
                  disabled={busy}
                  onCover={(cover) => set((cur) => ({ ...cur, cover }))}
                />
              )}
            </div>
          )}
          {error?.row === row && <ErrorMessage>{error.text}</ErrorMessage>}
        </>
      ),
    }
  }
  const [patternName, setPatternName] = useState('')
  const [otherName, setOtherName] = useState('')
  const otherId = useId()
  const all = [...projects.filter((p) => p.id !== project.id), project]
  const fabricLeft = (f: Fabric) =>
    remaining(stockMeters(f), usedMeters(f.id, all))?.left ?? null
  const notionLeft = (n: Notion) => {
    const main = mainUnit(n).key
    return main === 'fullness' || n[main] === null
      ? null
      : Math.max(0, n[main] - usedAmount(n.id, all))
  }

  const fabricChoices: Choice[] = fabrics
    .filter(
      (f) =>
        !f.archived &&
        !f.wish &&
        !project.fabrics.some((x) => x.fabricId === f.id),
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

  const cost = materialsCost(project, fabrics, notions)
  const create = (kind: 'telas/nueva' | 'merceria/nueva') =>
    `/${kind}?proyecto=${project.id}`

  return (
    <>
      <Section title="Patrones">
        <PatternList
          patterns={project.patterns}
          draft={patternName}
          onDraft={setPatternName}
          busy={busy}
          onChange={(change) =>
            save((cur) => ({ patterns: change(cur.patterns) }))
          }
        />
      </Section>

      <Section title="Telas">
        <AddSection
          title="Telas"
          addLabel="Agregar tela"
          busy={busy}
          has={project.fabrics.length > 0}
          canAdd={project.fabrics.length < 20}
          hint="Agrega las telas que vas a usar, incluida la entretela y el forro, y cuántos metros necesitas."
          form={(close) => (
            <StashPanel
              onClose={() => close?.()}
              empty="No tienes telas cargadas."
              choices={fabricChoices}
              busy={busy}
              onPick={(fabricId) =>
                save((cur) => ({
                  fabrics: [...cur.fabrics, fabricRow({ fabricId })],
                }))
              }
              onWanted={(wanted) =>
                save((cur) => ({
                  fabrics: [...cur.fabrics, fabricRow(wantedFrom(wanted))],
                }))
              }
              createTo={create('telas/nueva')}
              createLabel="Crear tela nueva"
            />
          )}
        >
          <ul className="space-y-3">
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
              const tools = linkTools(
                `fabrics-${i}`,
                { name, url: row.url, cover: row.cover },
                (change) =>
                  save((cur) => {
                    const now = cur.fabrics[i]
                    const { name: wanted, ...rest } = change({
                      name: now.wanted,
                      url: now.url,
                      cover: now.cover,
                    })
                    return {
                      fabrics: replace(cur.fabrics, i, {
                        ...now,
                        ...rest,
                        wanted,
                      }),
                    }
                  }),
                row.fabricId !== null,
              )
              return (
                <li
                  key={row.fabricId ?? `wanted-${i}`}
                  className={`${itemBox} space-y-2`}
                >
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                    <div className="flex basis-full items-center gap-3 self-center @2xl:min-w-36 @2xl:flex-1 @2xl:basis-0">
                      <Thumb
                        photo={fabric?.photos[0]?.thumb ?? row.cover}
                        icon={Layers}
                      />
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
                        </p>
                        <SiteLink name={name} url={row.url} />
                        {fabric && (
                          <p className="text-sm text-muted">
                            {[
                              typeLabel(fabric.type),
                              fabric.widthCm
                                ? `${fabric.widthCm} cm de ancho`
                                : '',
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
                                  (row.neededMeters ?? 0) -
                                    (row.usedMeters ?? 0),
                                )
                          }
                          missing={
                            !fabric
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
                    <SavedInput
                      label="Para qué"
                      className="basis-full @lg:min-w-32 @lg:flex-1 @lg:basis-0"
                      value={row.use}
                      maxLength={200}
                      onSave={(v) => set({ use: v })}
                    />
                    <SavedInput
                      label="Necesito (m)"
                      className="min-w-24 flex-1 @lg:w-24 @lg:flex-none"
                      inputMode="decimal"
                      value={numberText(row.neededMeters)}
                      onSave={(v) => amount(v, (n) => set({ neededMeters: n }))}
                    />
                    <SavedInput
                      label="Usé (m)"
                      className="min-w-24 flex-1 @lg:w-24 @lg:flex-none"
                      inputMode="decimal"
                      value={numberText(row.usedMeters)}
                      onSave={(v) => amount(v, (n) => set({ usedMeters: n }))}
                    />
                    <div className="ml-auto flex gap-3">
                      {tools.buttons}
                      <Remove
                        label={`Quitar ${name}`}
                        busy={busy}
                        onClick={() => {
                          closeEditing()
                          save((cur) => ({
                            fabrics: cur.fabrics.filter((_, j) => j !== i),
                          }))
                        }}
                      />
                    </div>
                  </div>
                  {tools.panel}
                  {!row.fabricId && (
                    <StashPicker
                      label="Vincular a una tela tuya"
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
        </AddSection>
      </Section>

      <Section title="Mercería">
        <AddSection
          title="Mercería"
          addLabel="Agregar mercería"
          busy={busy}
          has={project.notions.length > 0}
          canAdd={project.notions.length < 40}
          hint="Cierres, botones, hilo, elástico: agrega lo que lleva y cuánto."
          form={(close) => (
            <StashPanel
              onClose={() => close?.()}
              empty="No tienes mercería cargada."
              choices={notionChoices}
              busy={busy}
              onPick={(notionId) =>
                save((cur) => ({
                  notions: [...cur.notions, notionRow({ notionId })],
                }))
              }
              onWanted={(wanted) =>
                save((cur) => ({
                  notions: [...cur.notions, notionRow(wantedFrom(wanted))],
                }))
              }
              createTo={create('merceria/nueva')}
              createLabel="Crear mercería nueva"
            />
          )}
        >
          <ul className="space-y-3">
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
              const tools = linkTools(
                `notions-${i}`,
                { name, url: row.url, cover: row.cover },
                (change) =>
                  save((cur) => {
                    const now = cur.notions[i]
                    const { name: wanted, ...rest } = change({
                      name: now.wanted,
                      url: now.url,
                      cover: now.cover,
                    })
                    return {
                      notions: replace(cur.notions, i, {
                        ...now,
                        ...rest,
                        wanted,
                      }),
                    }
                  }),
                row.notionId !== null,
              )
              return (
                <li
                  key={row.notionId ?? `wanted-${i}`}
                  className={`${itemBox} space-y-2`}
                >
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                    <div className="flex basis-full items-center gap-3 self-center @2xl:min-w-36 @2xl:flex-1 @2xl:basis-0">
                      <Thumb
                        photo={notion?.photos[0]?.thumb ?? row.cover}
                        icon={Package}
                      />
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
                        </p>
                        <SiteLink name={name} url={row.url} />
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
                                    (row.neededAmount ?? 0) -
                                      (row.usedAmount ?? 0),
                                  )
                            }
                            missing={
                              !notion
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
                    {!spool && (
                      <>
                        <SavedInput
                          label={`Necesito${unitText ? ` (${unitText})` : ''}`}
                          className="min-w-24 flex-1 @lg:w-36 @lg:flex-none"
                          inputMode="decimal"
                          value={numberText(row.neededAmount)}
                          onSave={(v) =>
                            amount(v, (n) => set({ neededAmount: n }))
                          }
                        />
                        <SavedInput
                          label={`Usé${unitText ? ` (${unitText})` : ''}`}
                          className="min-w-24 flex-1 @lg:w-36 @lg:flex-none"
                          inputMode="decimal"
                          value={numberText(row.usedAmount)}
                          onSave={(v) =>
                            amount(v, (n) => set({ usedAmount: n }))
                          }
                        />
                      </>
                    )}
                    <div className="ml-auto flex gap-3">
                      {tools.buttons}
                      <Remove
                        label={`Quitar ${name}`}
                        busy={busy}
                        onClick={() => {
                          closeEditing()
                          save((cur) => ({
                            notions: cur.notions.filter((_, j) => j !== i),
                          }))
                        }}
                      />
                    </div>
                  </div>
                  {tools.panel}
                  {!row.notionId && (
                    <StashPicker
                      label="Vincular a mercería tuya"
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
        </AddSection>
      </Section>

      <Section title="Otros materiales">
        <AddSection
          title="Otros materiales"
          addLabel="Agregar material"
          onCancel={() => setOtherName('')}
          busy={busy}
          has={project.others.length > 0}
          canAdd={project.others.length < 30}
          hint="Guata, relleno, pintura para tela… lo que no está en Telas ni en Mercería."
          formWhenEmpty
          form={(close) => (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!otherName.trim()) return
                save((cur) => ({
                  others: [...cur.others, otherRow(otherName)],
                }))
                setOtherName('')
                close?.()
              }}
            >
              <label htmlFor={otherId} className="sr-only">
                Nombre del material
              </label>
              <input
                id={otherId}
                autoFocus={!!close}
                className={`${input} min-w-48 flex-1`}
                value={otherName}
                maxLength={500}
                placeholder="Nombre o link, por ejemplo «Guata»"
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
        >
          <ul className="space-y-3">
            {project.others.map((o, i) => {
              const tools = linkTools(`others-${i}`, o, (change) =>
                save((cur) => ({
                  others: replace(cur.others, i, change(cur.others[i])),
                })),
              )
              return (
                <li key={i} className={`${itemBox} space-y-2`}>
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                    <div className="flex basis-full items-center gap-3 self-center @lg:min-w-36 @lg:flex-1 @lg:basis-0">
                      <Thumb photo={o.cover} icon={Shapes} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium wrap-break-word">{o.name}</p>
                        <SiteLink name={o.name} url={o.url} />
                      </div>
                    </div>
                    <SavedInput
                      label="Cantidad"
                      className="min-w-20 flex-1 @lg:w-24 @lg:flex-none"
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
                      className="min-w-20 flex-1 @lg:w-24 @lg:flex-none"
                      inputMode="decimal"
                      value={
                        o.price === null
                          ? ''
                          : String(o.price).replace('.', ',')
                      }
                      onSave={(v) => {
                        const price = parsePrice(v)
                        if (price !== null && Number.isNaN(price)) return false
                        save((cur) => ({
                          others: replace(cur.others, i, {
                            ...cur.others[i],
                            price,
                          }),
                        }))
                      }}
                    />
                    <div className="ml-auto flex gap-3">
                      {tools.buttons}
                      <Remove
                        label={`Quitar ${o.name}`}
                        busy={busy}
                        onClick={() => {
                          closeEditing()
                          save((cur) => ({
                            others: cur.others.filter((_, j) => j !== i),
                          }))
                        }}
                      />
                    </div>
                  </div>
                  {tools.panel}
                </li>
              )
            })}
          </ul>
        </AddSection>
      </Section>

      <Section title="Costo de materiales">
        <h2 className="text-lg font-semibold">Costo de materiales</h2>
        <p className="text-2xl font-semibold">{formatPrice(cost.total)}</p>
        <p className="text-sm text-muted">
          Lo que usaste de cada tela y mercería, según lo que pagaste por ella,
          más los otros materiales.
          {cost.missing > 0 &&
            ` No cuenta ${cost.missing === 1 ? '1 material' : `${cost.missing} materiales`} sin precio o sin cantidad comprada.`}
        </p>
      </Section>
    </>
  )
}
