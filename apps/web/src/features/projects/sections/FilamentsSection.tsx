// The filaments of a 3D project (CO-87): spools from the stash or to buy,
// grams needed and used. What is to buy goes to the wishlist (CO-93).
import { Disc3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import AddSection from '../../../components/AddSection.tsx'
import { ErrorMessage } from '../../../components/ui.tsx'
import { itemBox, itemThumb } from '../../../components/classes.ts'
import { materialLabel } from '../../filaments/catalog.ts'
import { Swatch } from '../../filaments/FilamentCard.tsx'
import SpoolArt from '../../filaments/SpoolArt.tsx'
import { filamentTitle, weightText } from '../../filaments/format.ts'
import { gramsLeft } from '../../filaments/stock.ts'
import type { Filament } from '../../filaments/types.ts'
import type { Wish } from '../../wishes/types.ts'
import { SiteLink } from '../LinkedTools.tsx'
import { filamentRow } from '../print3d.ts'
import { Remove, SavedInput } from '../RowInputs.tsx'
import StashPicker, { StashPanel, type Choice } from '../StashPicker.tsx'
import { Thumb } from '../Thumb.tsx'
import { remaining, shortage, usedGrams } from '../usage.ts'
import { useCovers } from '../useCovers.ts'
import { MaterialPart, type SectionProps } from './shared.tsx'
import { amount, numberText, replace } from './numbers.ts'
import { useAddWish, wishName } from './wishes.ts'
import { BoughtButton, WishName, WishStatus } from './wishRows.tsx'

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 1 })

export default function FilamentsSection({
  project,
  projects,
  filaments,
  wishes,
  busy,
  save,
  onWishSaved,
}: SectionProps & {
  filaments: Filament[]
  wishes: Wish[]
  // A wish made or changed here, so the screen knows it.
  onWishSaved: (w: Wish) => void
}) {
  const toWishlist = useAddWish('filament', onWishSaved)
  useCovers(project.filaments, (change) =>
    save((cur) => ({ filaments: change(cur.filaments) })),
  )
  const all = [...projects.filter((p) => p.id !== project.id), project]
  const left = (f: Filament) =>
    remaining(gramsLeft(f), usedGrams(f.id, all))?.left ?? null

  const choices: Choice[] = filaments
    .filter(
      (f) =>
        !f.archived && !project.filaments.some((x) => x.filamentId === f.id),
    )
    .map((f) => {
      const l = left(f)
      return {
        id: f.id,
        title: filamentTitle(f),
        detail: [
          f.name ? materialLabel(f.material) : '',
          f.brand,
          l !== null ? `quedan ${weightText(l)}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        photo: f.photos[0],
      }
    })

  return (
    <MaterialPart title="Filamentos">
      <AddSection
        title="Filamentos"
        level="h3"
        addLabel="Agregar filamento"
        busy={busy}
        has={project.filaments.length > 0}
        canAdd={project.filaments.length < 20}
        hint="Elige las bobinas que vas a usar y cuántos gramos necesitas; el programa de la impresora lo calcula al laminar."
        form={(close) => (
          <StashPanel
            onClose={() => close?.()}
            empty="No tienes filamentos cargados."
            choices={choices}
            busy={busy || toWishlist.adding}
            onPick={(filamentId) =>
              save((cur) => ({
                filaments: [...cur.filaments, filamentRow({ filamentId })],
              }))
            }
            onWanted={(typed) =>
              void toWishlist.add(typed).then(
                (wish) =>
                  wish &&
                  save((cur) => ({
                    filaments: [
                      ...cur.filaments,
                      filamentRow({ wishId: wish.id }),
                    ],
                  })),
              )
            }
            createTo="/filamentos/nuevo"
            createLabel="Cargar una bobina nueva"
          />
        )}
      >
        <ul className="space-y-3">
          {project.filaments.map((row, i) => {
            const spool = row.filamentId
              ? filaments.find((f) => f.id === row.filamentId)
              : undefined
            const wished = row.wishId !== null
            const wish = wished
              ? wishes.find((w) => w.id === row.wishId)
              : undefined
            const name = spool
              ? filamentTitle(spool)
              : row.filamentId
                ? 'Filamento eliminado'
                : wished
                  ? wishName(wish)
                  : row.wanted
            const l = spool ? left(spool) : null
            const missing = spool
              ? shortage(row.neededGrams, row.usedGrams ?? 0, l)
              : null
            const set = (change: Partial<typeof row>) =>
              save((cur) => ({
                filaments: replace(cur.filaments, i, {
                  ...cur.filaments[i],
                  ...change,
                }),
              }))
            return (
              <li
                key={row.filamentId ?? row.wishId ?? `wanted-${i}`}
                className={`${itemBox} space-y-2`}
              >
                <div className={itemThumb}>
                  {spool ? (
                    <span className="size-14 shrink-0 overflow-hidden rounded-lg border border-line">
                      <SpoolArt hex={spool.colorHex} className="size-full" />
                    </span>
                  ) : (
                    <Thumb
                      photo={wished ? wish?.cover : row.cover}
                      icon={Disc3}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-2 @2xl:pr-17">
                  <div className="min-h-14 basis-full content-center self-center pr-17 @2xl:min-w-36 @2xl:flex-1 @2xl:basis-0 @2xl:pr-0">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium">
                        {spool && <Swatch hex={spool.colorHex} size="size-4" />}
                        {wished ? (
                          <WishName wish={wish} />
                        ) : spool ? (
                          <Link
                            to={`/filamentos/${spool.id}`}
                            className="text-brand underline"
                          >
                            {name}
                          </Link>
                        ) : (
                          <span className={row.filamentId ? 'text-muted' : ''}>
                            {name}
                          </span>
                        )}
                      </p>
                      {wished && <SiteLink name={name} url={wish?.url ?? ''} />}
                      {wished ? (
                        <WishStatus
                          wish={wish}
                          unit="g"
                          toBuy={
                            row.neededGrams === null
                              ? null
                              : Math.max(
                                  0,
                                  row.neededGrams - (row.usedGrams ?? 0),
                                )
                          }
                        />
                      ) : !spool && row.filamentId === null ? (
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                          Por comprar
                          {row.neededGrams
                            ? `: ${weightText(row.neededGrams)}`
                            : ''}
                        </p>
                      ) : missing ? (
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                          Te faltan {num(missing)} g
                        </p>
                      ) : missing === 0 ? (
                        <p className="text-sm text-brand">Te alcanza</p>
                      ) : l !== null ? (
                        <p className="text-sm text-muted">
                          Quedan {weightText(l)}
                        </p>
                      ) : null}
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
                    label="Necesito (g)"
                    className="min-w-24 flex-1 @lg:w-24 @lg:flex-none"
                    inputMode="decimal"
                    value={numberText(row.neededGrams)}
                    onSave={(v) => amount(v, (n) => set({ neededGrams: n }))}
                  />
                  <SavedInput
                    label="Usé (g)"
                    className="min-w-24 flex-1 @lg:w-24 @lg:flex-none"
                    inputMode="decimal"
                    value={numberText(row.usedGrams)}
                    onSave={(v) => amount(v, (n) => set({ usedGrams: n }))}
                  />
                  <div className="ml-auto">
                    <Remove
                      label={`Quitar ${name}`}
                      busy={busy}
                      onClick={() =>
                        save((cur) => ({
                          filaments: cur.filaments.filter((_, j) => j !== i),
                        }))
                      }
                    />
                  </div>
                </div>
                <BoughtButton
                  wish={wish}
                  busy={busy}
                  onWishSaved={onWishSaved}
                />
                {!row.filamentId && (
                  <StashPicker
                    label="Vincular a una bobina tuya"
                    empty="No tienes bobinas para vincular."
                    choices={choices}
                    busy={busy}
                    onPick={(filamentId) =>
                      set({ filamentId, wishId: null, wanted: '' })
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
  )
}
