// The patterns of a project: name, link, size, adjustments and documents, with
// a viewer. Used on the project's page and when creating one.
import { useId, useState } from 'react'
import { Eye, FileText, Globe, Scroll, X } from 'lucide-react'
import {
  buttonSecondary,
  input,
  itemBox,
  itemThumb,
} from '../../components/classes.ts'
import AddSection from '../../components/AddSection.tsx'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import DocumentViewer from './DocumentViewer.tsx'
import {
  AdjustCover,
  CoverButton,
  EditButton,
  NameAndLink,
  SiteLink,
  UploadButton,
} from './LinkedTools.tsx'
import { isPdf, newPattern, uploadDocument } from './patterns.ts'
import { Remove, SavedInput } from './RowInputs.tsx'
import { FileThumb, Thumb } from './Thumb.tsx'
import {
  MAX_PATTERN_FILES,
  MAX_PATTERNS,
  type PatternFile,
  type ProjectPattern,
} from './types.ts'
import { useCovers } from './useCovers.ts'
import { useEditing } from './editing.ts'

type Change = (current: ProjectPattern[]) => ProjectPattern[]

export default function PatternList({
  patterns,
  draft,
  onDraft,
  busy,
  onChange,
  onUploading,
}: {
  patterns: ProjectPattern[]
  draft: string
  onDraft: (text: string) => void
  busy: boolean
  onChange: (change: Change) => void
  onUploading?: (uploading: boolean) => void
}) {
  const id = useId()
  const canEdit = useEditing()
  const [viewing, setViewing] = useState<string | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [uploading, setUploading] = useState<number | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<{
    at: number
    file?: PatternFile
  } | null>(null)

  const edit = (at: number, change: (p: ProjectPattern) => ProjectPattern) =>
    onChange((l) => l.map((p, i) => (i === at ? change(p) : p)))

  useCovers(patterns, onChange)

  function add(close?: () => void) {
    if (!draft.trim()) return
    onChange((l) => [...l, newPattern(draft)])
    onDraft('')
    close?.()
  }

  // Removing or adding rows waits for the upload, so `at` stays the same row.
  async function attach(at: number | 'new', file: File, close?: () => void) {
    setUploading(at)
    onUploading?.(true)
    setError(null)
    try {
      const saved = await uploadDocument(file)
      if (at === 'new') {
        onChange((l) => [...l, newPattern(draft, saved)])
        onDraft('')
        close?.()
      } else edit(at, (p) => ({ ...p, files: [...p.files, saved] }))
      setViewing(saved.id)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(null)
      onUploading?.(false)
    }
  }

  function remove(at: number, file?: PatternFile) {
    if (file)
      edit(at, (p) => ({
        ...p,
        files: p.files.filter((f) => f.id !== file.id),
      }))
    else {
      onChange((l) => l.filter((_, i) => i !== at))
      setEditing(null)
    }
    setRemoving(null)
  }

  const waiting = busy || uploading !== null
  return (
    <div className="flex flex-col gap-4">
      <AddSection
        title="Patrones"
        addLabel="Agregar patrón"
        onCancel={() => onDraft('')}
        busy={waiting}
        has={patterns.length > 0}
        canAdd={patterns.length < MAX_PATTERNS}
        hint="Pega el link del patrón, escribe su nombre o sube el documento (PDF o foto) para verlo aquí mientras trabajas."
        formWhenEmpty
        form={(close) => (
          <div className="flex flex-wrap gap-2">
            <label htmlFor={`${id}-new`} className="sr-only">
              Nombre o link del patrón
            </label>
            <input
              id={`${id}-new`}
              autoFocus={!!close}
              className={`${input} min-w-48 flex-1`}
              value={draft}
              maxLength={500}
              placeholder="Nombre o link del patrón"
              onChange={(e) => onDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                e.preventDefault()
                if (!waiting) add(close)
              }}
            />
            <button
              type="button"
              className={`${buttonSecondary} whitespace-nowrap`}
              disabled={waiting || !draft.trim()}
              onClick={() => add(close)}
            >
              Agregar patrón
            </button>
            <UploadButton
              label="Subir documento de un patrón nuevo"
              uploading={uploading === 'new'}
              disabled={waiting}
              onFile={(file) => void attach('new', file, close)}
            />
          </div>
        )}
      >
        {patterns.length > 0 && (
          <ul className="space-y-3">
            {patterns.map((p, i) => {
              const open = p.files.find((f) => f.id === viewing)
              return (
                <li key={i} className={`${itemBox} space-y-3`}>
                  <div className={itemThumb}>
                    {!p.cover && p.files[0] ? (
                      <FileThumb file={p.files[0]} icon={FileText} />
                    ) : (
                      <Thumb photo={p.cover} icon={p.url ? Globe : Scroll} />
                    )}
                  </div>
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2 @lg:pr-17">
                    <div
                      className={`min-h-14 basis-full self-center pr-17 ${canEdit ? '@lg:min-w-48 @lg:flex-1 @lg:basis-0 @lg:pr-0' : ''}`}
                    >
                      <div className="min-w-0">
                        <p className="font-medium wrap-break-word">{p.name}</p>
                        <SiteLink name={p.name} url={p.url} />
                      </div>
                    </div>
                    <SavedInput
                      label="Talle"
                      className="w-20"
                      value={p.size}
                      maxLength={40}
                      onSave={(v) => edit(i, (cur) => ({ ...cur, size: v }))}
                    />
                    <div className="ml-auto flex gap-3 empty:hidden">
                      {p.files.length < MAX_PATTERN_FILES && (
                        <UploadButton
                          label={`Subir documento de ${p.name}`}
                          uploading={uploading === i}
                          disabled={waiting}
                          onFile={(file) => void attach(i, file)}
                        />
                      )}
                      <EditButton
                        label={`Editar el patrón ${p.name}`}
                        title="Editar nombre, link y miniatura"
                        open={editing === i}
                        onClick={() => setEditing(editing === i ? null : i)}
                      />
                      <Remove
                        label={`Quitar el patrón ${p.name}`}
                        busy={waiting}
                        onClick={() =>
                          p.files.length ? setRemoving({ at: i }) : remove(i)
                        }
                      />
                    </div>
                    <SavedInput
                      label="Ajustes"
                      multiline
                      className={
                        canEdit
                          ? 'basis-full grow @lg:-mr-17'
                          : 'min-w-40 flex-1'
                      }
                      value={p.notes}
                      maxLength={1000}
                      onSave={(v) => edit(i, (cur) => ({ ...cur, notes: v }))}
                    />
                  </div>
                  {editing === i && (
                    <div className="flex flex-wrap items-end gap-2">
                      <NameAndLink
                        item={p}
                        nameLabel="Nombre del patrón"
                        linkLabel="Link del patrón"
                        onChange={(change) => edit(i, change)}
                        onError={setError}
                      />
                      <CoverButton
                        name={p.name}
                        text="Elegir miniatura"
                        disabled={waiting}
                        onCover={(cover) =>
                          edit(i, (cur) => ({ ...cur, cover }))
                        }
                      />
                      <AdjustCover
                        name={p.name}
                        cover={p.cover}
                        disabled={waiting}
                        onCover={(cover) =>
                          edit(i, (cur) => ({ ...cur, cover }))
                        }
                      />
                    </div>
                  )}
                  {p.files.length > 0 && (
                    <ul className="flex flex-wrap items-center gap-2">
                      {p.files.map((f) => (
                        <li
                          key={f.id}
                          className={`flex max-w-full items-center rounded-full border bg-card ${open === f ? 'border-brand text-brand' : 'border-line'}`}
                        >
                          <button
                            type="button"
                            aria-pressed={open === f}
                            aria-label={`Ver ${f.name}`}
                            className="flex min-w-0 items-center gap-3 p-2 text-left hover:text-brand"
                            onClick={() => setViewing(open === f ? null : f.id)}
                          >
                            <FileThumb file={f} icon={FileText} />
                            <span className="min-w-0">
                              <span className="block truncate font-medium">
                                {f.name}
                              </span>
                              <span className="flex items-center gap-1 text-sm text-muted">
                                <Eye className="size-3.5" aria-hidden />
                                {open === f
                                  ? 'Viendo'
                                  : isPdf(f)
                                    ? 'Ver PDF'
                                    : 'Ver foto'}
                              </span>
                            </span>
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              aria-label={`Quitar ${f.name}`}
                              title="Quitar"
                              className="self-start p-2 hover:text-red-700"
                              disabled={waiting}
                              onClick={() => setRemoving({ at: i, file: f })}
                            >
                              <X className="size-4" aria-hidden />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {open && (
                    <DocumentViewer
                      key={open.id}
                      file={open}
                      onClose={() => setViewing(null)}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </AddSection>
      {error && <ErrorMessage>{error}</ErrorMessage>}

      <ConfirmDialog
        open={removing !== null}
        title={
          removing?.file
            ? `¿Quitar ${removing.file.name}?`
            : `¿Quitar el patrón ${removing ? (patterns[removing.at]?.name ?? '') : ''}?`
        }
        message={
          removing?.file
            ? 'El documento se borra de Costura.'
            : 'Se borra junto con sus documentos.'
        }
        confirmLabel="Quitar"
        busy={false}
        error={null}
        onConfirm={() => removing && remove(removing.at, removing.file)}
        onCancel={() => setRemoving(null)}
      />
    </div>
  )
}
