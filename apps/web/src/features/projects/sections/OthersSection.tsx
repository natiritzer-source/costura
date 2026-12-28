// Other materials, the same in every kind of project (CO-87).
import { useId, useState } from 'react'
import { Shapes } from 'lucide-react'
import {
  buttonSecondary,
  input,
  itemBox,
  itemThumb,
} from '../../../components/classes.ts'
import AddSection from '../../../components/AddSection.tsx'
import { parsePrice } from '../../../components/commonDraft.ts'
import { SiteLink } from '../LinkedTools.tsx'
import { Remove, SavedInput } from '../RowInputs.tsx'
import { Thumb } from '../Thumb.tsx'
import { otherRow } from '../rows.ts'
import { useCovers } from '../useCovers.ts'
import { useEditing, useReportTyped } from '../editing.ts'
import { findCover } from '../patterns.ts'
import { MaterialPart, type SectionProps } from './shared.tsx'
import { replace } from './numbers.ts'
import { useLinkTools } from './useLinkTools.tsx'

export default function OthersSection({
  project,
  busy,
  save,
}: Omit<SectionProps, 'projects'>) {
  const { linkTools, closeEditing } = useLinkTools(busy)
  useCovers(project.others, (change) =>
    save((cur) => ({ others: change(cur.others) })),
  )
  const [otherName, setOtherName] = useState('')
  useReportTyped('other', otherName)
  const otherId = useId()
  const editing = useEditing()

  return (
    <>
      <MaterialPart title="Otros materiales">
        <AddSection
          title="Otros materiales"
          level="h3"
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
                const row = otherRow(otherName)
                save((cur) => ({ others: [...cur.others, row] }))
                // While editing, `useCovers` looks for the picture.
                if (!editing && row.url)
                  findCover(row.url)
                    .then((cover) =>
                      save((cur) => ({
                        others: cur.others.map((o) =>
                          o.url === row.url && o.cover === null
                            ? { ...o, cover }
                            : o,
                        ),
                      })),
                    )
                    .catch(() => undefined)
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
                  <div className={itemThumb}>
                    <Thumb photo={o.cover} icon={Shapes} />
                  </div>
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2 @lg:pr-17">
                    <div className="min-h-14 basis-full content-center self-center pr-17 @lg:min-w-36 @lg:flex-1 @lg:basis-0 @lg:pr-0">
                      <div className="min-w-0">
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
      </MaterialPart>
    </>
  )
}
