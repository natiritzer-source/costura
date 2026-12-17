// Notions of a sewing or knitting project: from the stash or to buy (CO-87).
import { Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { itemBox } from '../../../components/classes.ts'
import AddSection from '../../../components/AddSection.tsx'
import {
  amountText,
  mainUnit,
  notionTitle,
  withUsed,
} from '../../notions/format.ts'
import type { Notion } from '../../notions/types.ts'
import { SiteLink } from '../LinkedTools.tsx'
import { Remove, SavedInput } from '../RowInputs.tsx'
import { Thumb } from '../Thumb.tsx'
import { notionRow, wantedFrom } from '../rows.ts'
import StashPicker, { StashPanel, type Choice } from '../StashPicker.tsx'
import { useCovers } from '../useCovers.ts'
import { shortage, usedAmount } from '../usage.ts'
import { Section, Status, type SectionProps } from './shared.tsx'
import { amount, numberText, replace } from './numbers.ts'
import { useLinkTools } from './useLinkTools.tsx'

export default function NotionsSection({
  project,
  projects,
  busy,
  save,
  notions,
  createTo,
}: SectionProps & {
  notions: Notion[]
  // «Crear mercería nueva», only for a saved project without changes.
  createTo?: string
}) {
  const { linkTools, closeEditing } = useLinkTools(busy)
  useCovers(project.notions, (change) =>
    save((cur) => ({ notions: change(cur.notions) })),
  )
  const all = [...projects.filter((p) => p.id !== project.id), project]
  const notionLeft = (n: Notion) => {
    const main = mainUnit(n).key
    return main === 'fullness' || n[main] === null
      ? null
      : Math.max(0, n[main] - usedAmount(n.id, all))
  }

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

  return (
    <>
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
              createTo={createTo}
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
    </>
  )
}
