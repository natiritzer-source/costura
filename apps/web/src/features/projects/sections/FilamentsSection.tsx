// The filaments of a 3D project (CO-87): spools from the stash or to buy,
// grams needed and used.
import { Disc3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import AddSection from '../../../components/AddSection.tsx'
import { itemBox } from '../../../components/classes.ts'
import { materialLabel } from '../../filaments/catalog.ts'
import { Swatch } from '../../filaments/FilamentCard.tsx'
import SpoolArt from '../../filaments/SpoolArt.tsx'
import { filamentTitle, weightText } from '../../filaments/format.ts'
import { gramsLeft } from '../../filaments/stock.ts'
import type { Filament } from '../../filaments/types.ts'
import { filamentRow } from '../print3d.ts'
import { Remove, SavedInput } from '../RowInputs.tsx'
import StashPicker, { StashPanel, type Choice } from '../StashPicker.tsx'
import { Thumb } from '../Thumb.tsx'
import { remaining, shortage, usedGrams } from '../usage.ts'
import { useCovers } from '../useCovers.ts'
import { wantedFrom } from '../rows.ts'
import { Section, type SectionProps } from './shared.tsx'
import { amount, numberText, replace } from './numbers.ts'

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 1 })

export default function FilamentsSection({
  project,
  projects,
  filaments,
  busy,
  save,
}: SectionProps & { filaments: Filament[] }) {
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
    <Section title="Filamentos">
      <AddSection
        title="Filamentos"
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
            busy={busy}
            onPick={(filamentId) =>
              save((cur) => ({
                filaments: [...cur.filaments, filamentRow({ filamentId })],
              }))
            }
            onWanted={(wanted) =>
              save((cur) => ({
                filaments: [...cur.filaments, filamentRow(wantedFrom(wanted))],
              }))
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
            const name = spool
              ? filamentTitle(spool)
              : row.filamentId
                ? 'Filamento eliminado'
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
                key={row.filamentId ?? `wanted-${i}`}
                className={`${itemBox} space-y-2`}
              >
                <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                  <div className="flex basis-full items-center gap-3 self-center @2xl:min-w-36 @2xl:flex-1 @2xl:basis-0">
                    {spool ? (
                      <span className="size-14 shrink-0 overflow-hidden rounded-md border border-line">
                        <SpoolArt hex={spool.colorHex} className="size-full" />
                      </span>
                    ) : (
                      <Thumb photo={row.cover} icon={Disc3} />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-medium">
                        {spool && <Swatch hex={spool.colorHex} size="size-4" />}
                        {spool ? (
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
                      {!spool && row.filamentId === null ? (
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
                {!row.filamentId && (
                  <StashPicker
                    label="Vincular a una bobina tuya"
                    empty="No tienes bobinas para vincular."
                    choices={choices}
                    busy={busy}
                    onPick={(filamentId) => set({ filamentId, wanted: '' })}
                  />
                )}
              </li>
            )
          })}
        </ul>
      </AddSection>
    </Section>
  )
}
