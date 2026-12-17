// Fabrics of a sewing or knitting project: from the stash or to buy (CO-87).
import { Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import { itemBox } from '../../../components/classes.ts'
import AddSection from '../../../components/AddSection.tsx'
import { fabricTitle, typeLabel } from '../../fabrics/format.ts'
import { stockMeters } from '../../fabrics/stock.ts'
import type { Fabric } from '../../fabrics/types.ts'
import { SiteLink } from '../LinkedTools.tsx'
import { Remove, SavedInput } from '../RowInputs.tsx'
import { Thumb } from '../Thumb.tsx'
import { fabricRow, wantedFrom } from '../rows.ts'
import StashPicker, { StashPanel, type Choice } from '../StashPicker.tsx'
import { useCovers } from '../useCovers.ts'
import { remaining, shortage, usedMeters } from '../usage.ts'
import { Section, Status, type SectionProps } from './shared.tsx'
import { amount, num, numberText, replace } from './numbers.ts'
import { useLinkTools } from './useLinkTools.tsx'

export default function FabricsSection({
  project,
  projects,
  busy,
  save,
  fabrics,
  createTo,
}: SectionProps & {
  fabrics: Fabric[]
  // «Crear tela nueva», only for a saved project without changes.
  createTo?: string
}) {
  const { linkTools, closeEditing } = useLinkTools(busy)
  useCovers(project.fabrics, (change) =>
    save((cur) => ({ fabrics: change(cur.fabrics) })),
  )
  const all = [...projects.filter((p) => p.id !== project.id), project]
  const fabricLeft = (f: Fabric) =>
    remaining(stockMeters(f), usedMeters(f.id, all))?.left ?? null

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

  return (
    <>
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
              createTo={createTo}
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
    </>
  )
}
