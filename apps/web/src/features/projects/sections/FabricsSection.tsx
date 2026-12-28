// Fabrics of a sewing or knitting project: from the stash or to buy (CO-87).
// A fabric to buy goes to the wishlist (CO-93).
import { Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import { itemBox, itemThumb } from '../../../components/classes.ts'
import AddSection from '../../../components/AddSection.tsx'
import { ErrorMessage } from '../../../components/ui.tsx'
import { fabricTitle, typeLabel } from '../../fabrics/format.ts'
import type { Fabric } from '../../fabrics/types.ts'
import type { Wish } from '../../wishes/types.ts'
import { SiteLink } from '../LinkedTools.tsx'
import { fabricLeft, toBuyMeters } from '../lists.ts'
import { Remove, SavedInput } from '../RowInputs.tsx'
import { Thumb } from '../Thumb.tsx'
import { fabricRow } from '../rows.ts'
import StashPicker, { StashPanel, type Choice } from '../StashPicker.tsx'
import { useCovers } from '../useCovers.ts'
import { shortage } from '../usage.ts'
import { MaterialPart, Status, type SectionProps } from './shared.tsx'
import { amount, num, numberText, replace } from './numbers.ts'
import { useLinkTools } from './useLinkTools.tsx'
import { useAddWish, wishName } from './wishes.ts'
import {
  BoughtButton,
  WishName,
  WishPhotoButton,
  WishStatus,
} from './wishRows.tsx'

export default function FabricsSection({
  project,
  projects,
  busy,
  save,
  fabrics,
  wishes,
  createTo,
  onWishSaved,
}: SectionProps & {
  fabrics: Fabric[]
  wishes: Wish[]
  // «Crear tela nueva», only for a saved project without changes.
  createTo?: string
  // A wish made or changed here, so the screen knows it.
  onWishSaved: (w: Wish) => void
}) {
  const { linkTools, closeEditing } = useLinkTools(busy)
  const toWishlist = useAddWish('fabric', onWishSaved)
  useCovers(project.fabrics, (change) =>
    save((cur) => ({ fabrics: change(cur.fabrics) })),
  )
  const all = [...projects.filter((p) => p.id !== project.id), project]
  const leftOf = (f: Fabric) => fabricLeft(f, all)

  // To buy: it goes to the wishlist, and the project uses it from there.
  const addWanted = async (typed: string) => {
    const wish = await toWishlist.add(typed)
    if (wish)
      save((cur) => ({
        fabrics: [...cur.fabrics, fabricRow({ wishId: wish.id })],
      }))
  }

  const fabricChoices: Choice[] = fabrics
    .filter(
      (f) => !f.archived && !project.fabrics.some((x) => x.fabricId === f.id),
    )
    .map((f) => {
      const left = leftOf(f)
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
      <MaterialPart title="Telas">
        <AddSection
          title="Telas"
          level="h3"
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
              busy={busy || toWishlist.adding}
              onPick={(fabricId) =>
                save((cur) => ({
                  fabrics: [...cur.fabrics, fabricRow({ fabricId })],
                }))
              }
              onWanted={(wanted) => void addWanted(wanted)}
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
              const wished = row.wishId !== null
              const wish = wished
                ? wishes.find((w) => w.id === row.wishId)
                : undefined
              const name = fabric
                ? fabricTitle(fabric)
                : row.fabricId
                  ? 'Tela eliminada'
                  : wished
                    ? wishName(wish)
                    : row.wanted
              const left = fabric ? leftOf(fabric) : null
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
                  key={row.fabricId ?? row.wishId ?? `wanted-${i}`}
                  className={`${itemBox} space-y-2`}
                >
                  <div className={itemThumb}>
                    <Thumb
                      photo={
                        fabric?.photos[0]?.thumb ??
                        (wished ? wish?.cover : row.cover)
                      }
                      icon={Layers}
                    />
                  </div>
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2 @2xl:pr-17">
                    <div className="min-h-14 basis-full content-center self-center pr-17 @2xl:min-w-36 @2xl:flex-1 @2xl:basis-0 @2xl:pr-0">
                      <div className="min-w-0">
                        <p className="font-medium">
                          {wished ? (
                            <WishName wish={wish} />
                          ) : fabric ? (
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
                        <SiteLink
                          name={name}
                          url={wished ? (wish?.url ?? '') : row.url}
                        />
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
                        {wished ? (
                          <WishStatus
                            wish={wish}
                            unit="m"
                            toBuy={toBuyMeters(row)}
                          />
                        ) : (
                          <Status
                            unit="m"
                            left={left}
                            toBuy={
                              row.fabricId ? null : (toBuyMeters(row) ?? 0)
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
                        )}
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
                      {wished ? (
                        <WishPhotoButton
                          wish={wish}
                          busy={busy}
                          onWishSaved={onWishSaved}
                        />
                      ) : (
                        tools.buttons
                      )}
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
                  <BoughtButton
                    wish={wish}
                    busy={busy}
                    onWishSaved={onWishSaved}
                  />
                  {!row.fabricId && (
                    <StashPicker
                      label="Vincular a una tela tuya"
                      empty="No tienes telas para vincular."
                      choices={fabricChoices}
                      busy={busy}
                      onPick={(fabricId) =>
                        set({ fabricId, wishId: null, wanted: '' })
                      }
                    />
                  )}
                </li>
              )
            })}
          </ul>
        </AddSection>
        {toWishlist.error && <ErrorMessage>{toWishlist.error}</ErrorMessage>}
      </MaterialPart>
    </>
  )
}
