// Notions of a sewing or knitting project: from the stash or to buy (CO-87).
// What is to buy goes to the wishlist (CO-93).
import { Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { itemBox, itemThumb } from '../../../components/classes.ts'
import AddSection from '../../../components/AddSection.tsx'
import { ErrorMessage } from '../../../components/ui.tsx'
import {
  amountText,
  mainUnit,
  notionTitle,
  withUsed,
} from '../../notions/format.ts'
import type { Notion } from '../../notions/types.ts'
import type { Wish } from '../../wishes/types.ts'
import { SiteLink } from '../LinkedTools.tsx'
import { Remove, SavedInput } from '../RowInputs.tsx'
import { Thumb } from '../Thumb.tsx'
import { notionRow } from '../rows.ts'
import StashPicker, { StashPanel, type Choice } from '../StashPicker.tsx'
import { useCovers } from '../useCovers.ts'
import { shortage, usedAmount } from '../usage.ts'
import { MaterialPart, Status, type SectionProps } from './shared.tsx'
import { amount, numberText, replace } from './numbers.ts'
import { useLinkTools } from './useLinkTools.tsx'
import { useAddWish, wishName } from './wishes.ts'
import {
  BoughtButton,
  WishName,
  WishPhotoButton,
  WishStatus,
} from './wishRows.tsx'

export default function NotionsSection({
  project,
  projects,
  busy,
  save,
  notions,
  wishes,
  createTo,
  onWishSaved,
}: SectionProps & {
  notions: Notion[]
  wishes: Wish[]
  // «Crear mercería nueva», only for a saved project without changes.
  createTo?: string
  // A wish made or changed here, so the screen knows it.
  onWishSaved: (w: Wish) => void
}) {
  const { linkTools, closeEditing } = useLinkTools(busy)
  const toWishlist = useAddWish('notion', onWishSaved)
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
      <MaterialPart title="Mercería">
        <AddSection
          title="Mercería"
          level="h3"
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
              busy={busy || toWishlist.adding}
              onPick={(notionId) =>
                save((cur) => ({
                  notions: [...cur.notions, notionRow({ notionId })],
                }))
              }
              onWanted={(typed) =>
                void toWishlist.add(typed).then(
                  (wish) =>
                    wish &&
                    save((cur) => ({
                      notions: [...cur.notions, notionRow({ wishId: wish.id })],
                    })),
                )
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
              const wished = row.wishId !== null
              const wish = wished
                ? wishes.find((w) => w.id === row.wishId)
                : undefined
              const name = notion
                ? notionTitle(notion)
                : row.notionId
                  ? 'Mercería eliminada'
                  : wished
                    ? wishName(wish)
                    : row.wanted
              const unit = notion ? mainUnit(notion) : null
              const spool = unit?.key === 'fullness'
              const left = notion ? notionLeft(notion) : null
              const unitText = wished
                ? 'unidades'
                : unit && !spool
                  ? unit.unit
                  : ''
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
                  key={row.notionId ?? row.wishId ?? `wanted-${i}`}
                  className={`${itemBox} space-y-2`}
                >
                  <div className={itemThumb}>
                    <Thumb
                      photo={
                        notion?.photos[0]?.thumb ??
                        (wished ? wish?.cover : row.cover)
                      }
                      icon={Package}
                    />
                  </div>
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2 @2xl:pr-17">
                    <div className="min-h-14 basis-full content-center self-center pr-17 @2xl:min-w-36 @2xl:flex-1 @2xl:basis-0 @2xl:pr-0">
                      <div className="min-w-0">
                        <p className="font-medium">
                          {wished ? (
                            <WishName wish={wish} />
                          ) : notion ? (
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
                        <SiteLink
                          name={name}
                          url={wished ? (wish?.url ?? '') : row.url}
                        />
                        {wished ? (
                          <WishStatus
                            wish={wish}
                            unit="unidades"
                            toBuy={
                              row.neededAmount === null
                                ? null
                                : Math.max(
                                    0,
                                    row.neededAmount - (row.usedAmount ?? 0),
                                  )
                            }
                          />
                        ) : spool ? (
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
                            notions: cur.notions.filter((_, j) => j !== i),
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
                  {!row.notionId && (
                    <StashPicker
                      label="Vincular a mercería tuya"
                      empty="No tienes mercería para vincular."
                      choices={notionChoices}
                      busy={busy}
                      onPick={(notionId) =>
                        set({ notionId, wishId: null, wanted: '' })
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
