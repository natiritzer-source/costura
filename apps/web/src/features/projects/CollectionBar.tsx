// Collections above the project list (CO-44): choose one, and manage them:
// create, rename, order, hide and delete.
import { useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, FolderCog } from 'lucide-react'
import { buttonSecondary, card, iconButton } from '../../components/classes.ts'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import {
  createCollection,
  deleteCollection,
  moved,
  toCollectionInput,
  updateCollection,
  type Collection,
} from './collections.ts'
import { AddLine } from './ProjectLists.tsx'
import { Remove, SavedInput } from './RowInputs.tsx'
import type { Project } from './types.ts'

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-sm font-medium ${on ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-card text-ink hover:bg-brand-soft'}`

export default function CollectionBar({
  collections,
  projects,
  value,
  onChange,
  reload,
}: {
  collections: Collection[]
  projects: Pick<Project, 'collectionId'>[]
  value: string
  onChange: (value: string) => void
  reload: () => Promise<unknown>
}) {
  const [managing, setManaging] = useState(false)
  const [showHidden, setShowHidden] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Collection | null>(null)
  const count = (id: string | null) =>
    projects.filter((p) => p.collectionId === id).length
  const hiddenCount = collections.filter((c) => c.hidden).length
  const shown = collections.filter(
    (c) => !c.hidden || showHidden || c.id === value,
  )

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await reload()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const save = (c: Collection, change: Partial<Collection>) =>
    run(() => updateCollection(c.id, { ...toCollectionInput(c), ...change }))
  const move = (c: Collection, step: -1 | 1) =>
    run(async () => {
      for (const m of moved(collections, c.id, step)) {
        const target = collections.find((x) => x.id === m.id)!
        await updateCollection(m.id, {
          ...toCollectionInput(target),
          order: m.order,
        })
      }
    })

  return (
    <div className="space-y-3">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Colecciones"
      >
        <button
          type="button"
          className={chip(value === '')}
          aria-pressed={value === ''}
          onClick={() => onChange('')}
        >
          Todas
        </button>
        {shown.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`${chip(value === c.id)} ${c.hidden ? 'border-dashed' : ''}`}
            aria-pressed={value === c.id}
            onClick={() => onChange(c.id)}
          >
            {c.name} <span className="text-muted">{count(c.id)}</span>
            {c.hidden && <span className="sr-only"> (oculta)</span>}
          </button>
        ))}
        {collections.length > 0 && (
          <button
            type="button"
            className={chip(value === 'none')}
            aria-pressed={value === 'none'}
            onClick={() => onChange('none')}
          >
            Sin colección <span className="text-muted">{count(null)}</span>
          </button>
        )}
        {hiddenCount > 0 && (
          <button
            type="button"
            className="px-1 text-sm text-brand underline"
            onClick={() => setShowHidden((s) => !s)}
          >
            {showHidden ? 'No ver ocultas' : `Ver ocultas (${hiddenCount})`}
          </button>
        )}
        <button
          type="button"
          className={`${chip(managing)} inline-flex items-center gap-1.5`}
          aria-expanded={managing}
          onClick={() => setManaging((m) => !m)}
        >
          <FolderCog className="size-4" aria-hidden />
          {collections.length ? 'Colecciones' : 'Crear colecciones'}
        </button>
      </div>

      {managing && (
        <section
          className={`${card} space-y-3 p-4`}
          aria-label="Administrar colecciones"
        >
          <p className="text-sm text-muted">
            Agrupa tus proyectos como carpetas: por temporada, por persona… Las
            ocultas no aparecen en «Todas». Mueves un proyecto desde su página.
          </p>
          <ul className="space-y-2">
            {collections.map((c, i) => (
              <li key={c.id} className="flex flex-wrap items-end gap-2">
                <SavedInput
                  label={`Colección ${i + 1}`}
                  className="min-w-40 flex-1"
                  value={c.name}
                  maxLength={60}
                  onSave={(name) => {
                    if (!name.trim()) return false
                    void save(c, { name: name.trim() })
                  }}
                />
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Subir ${c.name}`}
                  title="Subir"
                  disabled={busy || i === 0}
                  onClick={() => void move(c, -1)}
                >
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Bajar ${c.name}`}
                  title="Bajar"
                  disabled={busy || i === collections.length - 1}
                  onClick={() => void move(c, 1)}
                >
                  <ArrowDown className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={
                    c.hidden ? `Mostrar ${c.name}` : `Ocultar ${c.name}`
                  }
                  title={c.hidden ? 'Mostrar' : 'Ocultar'}
                  aria-pressed={c.hidden}
                  disabled={busy}
                  onClick={() => void save(c, { hidden: !c.hidden })}
                >
                  {c.hidden ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
                <Remove
                  label={`Borrar ${c.name}`}
                  busy={busy}
                  onClick={() => setRemoving(c)}
                />
              </li>
            ))}
          </ul>
          <AddLine
            label="Nueva colección"
            placeholder="Por ejemplo «Verano 2027»"
            busy={busy}
            onAdd={(name) =>
              void run(() =>
                createCollection({
                  name,
                  hidden: false,
                  order: collections.length
                    ? Math.max(...collections.map((c) => c.order)) + 1
                    : 0,
                }),
              )
            }
          />
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setManaging(false)}
          >
            Listo
          </button>
        </section>
      )}

      <ConfirmDialog
        open={removing !== null}
        title={`¿Borrar ${removing?.name ?? ''}?`}
        message={`Se borra la colección. ${
          removing && count(removing.id)
            ? `${count(removing.id) === 1 ? 'Su proyecto queda' : `Sus ${count(removing.id)} proyectos quedan`} sin colección.`
            : 'No tiene proyectos.'
        }`}
        confirmLabel="Borrar colección"
        busy={busy}
        error={null}
        onConfirm={() => {
          const c = removing
          if (!c) return
          void run(async () => {
            await deleteCollection(c.id)
            if (value === c.id) onChange('')
          }).then(() => setRemoving(null))
        }}
        onCancel={() => setRemoving(null)}
      />
    </div>
  )
}
