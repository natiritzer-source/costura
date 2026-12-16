// The workspace of a 3D printing project (CO-74): models and their files, the
// pieces to print, filament from the stash or to buy, how it is printed and
// what the filament cost. Every change is saved right away.
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Box, Disc3, Download, FileBox, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import AddSection from '../../components/AddSection.tsx'
import {
  buttonSecondary,
  card,
  iconButton,
  input,
  itemBox,
} from '../../components/classes.ts'
import { formatPrice } from '../../components/format.ts'
import { ErrorMessage } from '../../components/ui.tsx'
import { fileUrl } from '../../lib/api.ts'
import { materialLabel } from '../filaments/catalog.ts'
import { Swatch } from '../filaments/FilamentCard.tsx'
import SpoolArt from '../filaments/SpoolArt.tsx'
import { filamentTitle, weightText } from '../filaments/format.ts'
import { gramsLeft } from '../filaments/stock.ts'
import type { Filament } from '../filaments/types.ts'
import {
  EditButton,
  NameAndLink,
  SiteLink,
  UploadButton,
} from './LinkedTools.tsx'
import {
  filamentCost,
  filamentRow,
  newModel,
  newPiece,
  PIECE_LABELS,
  piecesText,
  uploadModelFile,
} from './print3d.ts'
import { Remove, SavedInput } from './RowInputs.tsx'
import StashPicker, { StashPanel, type Choice } from './StashPicker.tsx'
import { Thumb } from './Thumb.tsx'
import { PIECE_STATES, type Project, type ProjectInput } from './types.ts'
import { remaining, shortage, usedGrams } from './usage.ts'
import { useCovers } from './useCovers.ts'
import { wantedFrom } from './rows.ts'

type Props = {
  project: Project
  // Every project, this one included, for what is left of each spool.
  projects: Project[]
  filaments: Filament[]
  busy: boolean
  save: (change: (current: Project) => Partial<ProjectInput>) => void
}

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 1 })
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

// A name or link typed, and «Agregar»; for models and pieces.
function AddForm({
  label,
  placeholder,
  busy,
  onAdd,
  extra,
}: {
  label: string
  placeholder: string
  busy: boolean
  onAdd: (text: string) => void
  extra?: ReactNode
}) {
  const id = useId()
  const [text, setText] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    onAdd(text.trim())
    setText('')
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <div className="min-w-48 flex-1">
        <label htmlFor={id} className="text-sm text-muted">
          {label}
        </label>
        <input
          id={id}
          className={input}
          value={text}
          maxLength={500}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <button type="submit" className={buttonSecondary} disabled={busy}>
        Agregar
      </button>
      {extra}
    </form>
  )
}

export default function PrintWorkspace({
  project,
  projects,
  filaments,
  busy,
  save,
}: Props) {
  const [editing, setEditing] = useState<number | null>(null)
  const [uploading, setUploading] = useState<number | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  useCovers(project.models, (change) =>
    save((cur) => ({ models: change(cur.models) })),
  )
  useCovers(project.filaments, (change) =>
    save((cur) => ({ filaments: change(cur.filaments) })),
  )
  const all = [...projects.filter((p) => p.id !== project.id), project]
  const left = (f: Filament) =>
    remaining(gramsLeft(f), usedGrams(f.id, all))?.left ?? null
  const waiting = busy || uploading !== null

  // Uploads one file: into model `at`, or as a new model.
  async function addFile(file: File, at: number | 'new') {
    setError(null)
    setUploading(at)
    try {
      const saved = await uploadModelFile(file)
      save((cur) => ({
        models:
          at === 'new'
            ? [...cur.models, newModel('', saved)]
            : replace(cur.models, at, {
                ...cur.models[at],
                files: [...cur.models[at].files, saved],
              }),
      }))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(null)
    }
  }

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
  const cost = filamentCost(project, filaments)
  const pieces = piecesText(project.pieces)

  return (
    <>
      <Section title="Modelos">
        <AddSection
          title="Modelos"
          addLabel="Agregar modelo"
          busy={waiting}
          has={project.models.length > 0}
          canAdd={project.models.length < 10}
          hint="Pega el link del modelo (Printables, MakerWorld, Thingiverse…) o sube su archivo STL o 3MF."
          form={(close) => (
            <AddForm
              label="Nombre o link del modelo"
              placeholder="https://makerworld.com/…"
              busy={waiting}
              onAdd={(text) => {
                save((cur) => ({ models: [...cur.models, newModel(text)] }))
                close?.()
              }}
              extra={
                <UploadButton
                  label="Subir archivo del modelo"
                  text="Subir archivo"
                  accept=".stl,.3mf,.pdf"
                  uploading={uploading === 'new'}
                  disabled={waiting}
                  onFile={(file) => {
                    void addFile(file, 'new').then(() => close?.())
                  }}
                />
              }
            />
          )}
        >
          <ul className="space-y-3">
            {project.models.map((m, i) => (
              <li key={i} className={`${itemBox} space-y-2`}>
                <div className="flex flex-wrap items-center gap-3">
                  <Thumb photo={m.cover} icon={Box} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{m.name}</p>
                    <SiteLink name={m.name} url={m.url} />
                  </div>
                  <div className="flex gap-2">
                    <UploadButton
                      label={`Subir un archivo a ${m.name}`}
                      tip="Subir archivo"
                      accept=".stl,.3mf,.pdf"
                      uploading={uploading === i}
                      disabled={waiting || m.files.length >= 5}
                      onFile={(file) => void addFile(file, i)}
                    />
                    <EditButton
                      label={`Editar ${m.name}`}
                      title="Editar nombre y link"
                      open={editing === i}
                      onClick={() => setEditing(editing === i ? null : i)}
                    />
                    <Remove
                      label={`Quitar ${m.name}`}
                      busy={waiting}
                      onClick={() => {
                        setEditing(null)
                        save((cur) => ({
                          models: cur.models.filter((_, j) => j !== i),
                        }))
                      }}
                    />
                  </div>
                </div>
                {editing === i && (
                  <div className="flex flex-wrap items-end gap-2">
                    <NameAndLink
                      item={m}
                      nameLabel="Nombre"
                      linkLabel="Link del modelo"
                      onError={setError}
                      onChange={(change) =>
                        save((cur) => ({
                          models: replace(cur.models, i, change(cur.models[i])),
                        }))
                      }
                    />
                  </div>
                )}
                {m.files.length > 0 && (
                  <ul className="divide-y divide-line">
                    {m.files.map((f) => (
                      <li key={f.id} className="flex items-center gap-2 py-1.5">
                        <FileBox className="size-4 text-muted" aria-hidden />
                        <a
                          href={fileUrl(f.id)}
                          download={f.name}
                          className="min-w-0 flex-1 truncate text-brand underline"
                        >
                          {f.name}
                        </a>
                        <a
                          href={fileUrl(f.id)}
                          download={f.name}
                          className={iconButton}
                          aria-label={`Descargar ${f.name}`}
                          title="Descargar"
                        >
                          <Download className="size-4" aria-hidden />
                        </a>
                        <button
                          type="button"
                          className={iconButton}
                          aria-label={`Quitar ${f.name}`}
                          title="Quitar"
                          disabled={waiting}
                          onClick={() =>
                            save((cur) => ({
                              models: replace(cur.models, i, {
                                ...cur.models[i],
                                files: cur.models[i].files.filter(
                                  (x) => x.id !== f.id,
                                ),
                              }),
                            }))
                          }
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </AddSection>
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </Section>

      <Section title="Piezas">
        <AddSection
          title="Piezas"
          addLabel="Agregar pieza"
          busy={busy}
          has={project.pieces.length > 0}
          canAdd={project.pieces.length < 100}
          hint="Las partes que vas a imprimir, para ir marcando cuáles salieron."
          form={() => (
            <AddForm
              label="Nombre de la pieza"
              placeholder="Por ejemplo «Tapa»"
              busy={busy}
              onAdd={(name) =>
                save((cur) => ({ pieces: [...cur.pieces, newPiece(name)] }))
              }
            />
          )}
        >
          {pieces && (
            <p className="text-sm text-muted" aria-live="polite">
              {pieces}
            </p>
          )}
          <ul className="space-y-2">
            {project.pieces.map((p, i) => {
              const set = (change: Partial<typeof p>) =>
                save((cur) => ({
                  pieces: replace(cur.pieces, i, {
                    ...cur.pieces[i],
                    ...change,
                  }),
                }))
              return (
                <li
                  key={p.id}
                  className={`${itemBox} flex flex-wrap items-end gap-2`}
                >
                  <SavedInput
                    label="Pieza"
                    className="min-w-40 flex-1"
                    value={p.name}
                    maxLength={120}
                    onSave={(v) => (v.trim() ? set({ name: v.trim() }) : false)}
                  />
                  <SavedInput
                    label="Cuántas"
                    className="w-20"
                    inputMode="decimal"
                    value={String(p.quantity)}
                    onSave={(v) => {
                      const n = parseNumber(v)
                      if (!n || !Number.isInteger(n) || n < 1) return false
                      set({ quantity: n })
                    }}
                  />
                  <div className="space-y-1">
                    <label
                      htmlFor={`piece-${p.id}`}
                      className="text-sm text-muted"
                    >
                      Estado
                    </label>
                    <select
                      id={`piece-${p.id}`}
                      className={input}
                      value={p.state}
                      disabled={busy}
                      onChange={(e) =>
                        set({
                          state:
                            PIECE_STATES.find((s) => s === e.target.value) ??
                            'todo',
                        })
                      }
                    >
                      {PIECE_STATES.map((s) => (
                        <option key={s} value={s}>
                          {PIECE_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Remove
                    label={`Quitar ${p.name}`}
                    busy={busy}
                    onClick={() =>
                      save((cur) => ({
                        pieces: cur.pieces.filter((_, j) => j !== i),
                      }))
                    }
                  />
                </li>
              )
            })}
          </ul>
        </AddSection>
      </Section>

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
                  filaments: [
                    ...cur.filaments,
                    filamentRow(wantedFrom(wanted)),
                  ],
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
                          <SpoolArt
                            hex={spool.colorHex}
                            className="size-full"
                          />
                        </span>
                      ) : (
                        <Thumb photo={row.cover} icon={Disc3} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 font-medium">
                          {spool && (
                            <Swatch hex={spool.colorHex} size="size-4" />
                          )}
                          {spool ? (
                            <Link
                              to={`/filamentos/${spool.id}`}
                              className="text-brand underline"
                            >
                              {name}
                            </Link>
                          ) : (
                            <span
                              className={row.filamentId ? 'text-muted' : ''}
                            >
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

      <Section title="Impresión">
        <h2 className="text-lg font-semibold">Impresión</h2>
        <div className="flex flex-wrap items-end gap-3">
          <SavedInput
            label="Impresora"
            className="min-w-48 flex-1"
            value={project.printer}
            maxLength={80}
            onSave={(v) => save(() => ({ printer: v.trim() }))}
          />
          <SavedInput
            label="Horas de impresión"
            className="w-40"
            inputMode="decimal"
            value={numberText(project.printHours)}
            onSave={(v) => amount(v, (n) => save(() => ({ printHours: n })))}
          />
        </div>
        <SavedInput
          label="Ajustes (capa, relleno, soportes, placa…)"
          multiline
          value={project.printSettings}
          maxLength={1000}
          onSave={(v) => save(() => ({ printSettings: v }))}
        />
      </Section>

      <Section title="Costo de filamento">
        <h2 className="text-lg font-semibold">Costo de filamento</h2>
        <p className="text-2xl font-semibold">{formatPrice(cost.total)}</p>
        <p className="text-sm text-muted">
          Los gramos usados por el precio de cada bobina.
          {cost.missing > 0 &&
            ` Sin contar ${cost.missing === 1 ? 'una bobina' : `${cost.missing} bobinas`} sin precio o sin peso neto.`}
        </p>
      </Section>
    </>
  )
}
