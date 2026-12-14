// The patterns of a project: name, link, size, adjustments and documents, with
// a viewer. Used on the project's page and when creating one.
import { useId, useState } from 'react'
import {
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  Globe,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Scroll,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  buttonSecondary,
  iconButton,
  input,
  itemBox,
} from '../../components/classes.ts'
import AddSection from '../../components/AddSection.tsx'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import DocumentViewer from './DocumentViewer.tsx'
import {
  isPdf,
  newPattern,
  renamed,
  siteOf,
  uploadCover,
  uploadDocument,
  withUrl,
} from './patterns.ts'
import { Remove, SavedInput } from './RowInputs.tsx'
import { FileThumb, Thumb } from './Thumb.tsx'
import {
  MAX_PATTERN_FILES,
  type PatternFile,
  type ProjectPattern,
} from './types.ts'
import { useCovers } from './useCovers.ts'

const MAX_PATTERNS = 5

type Change = (current: ProjectPattern[]) => ProjectPattern[]

function UploadButton({
  label,
  text,
  icon: Icon = FileUp,
  accept = 'application/pdf,image/*',
  uploading,
  disabled,
  onFile,
}: {
  label: string
  // Without it the button is only its icon, and says «Subir doc» on hover.
  text?: string
  icon?: LucideIcon
  accept?: string
  uploading: boolean
  disabled: boolean
  onFile: (file: File) => void
}) {
  return (
    <label
      className={`group relative cursor-pointer whitespace-nowrap focus-within:outline-2 focus-within:outline-brand ${text ? buttonSecondary : iconButton} ${disabled ? 'pointer-events-none opacity-50' : ''}`}
    >
      {uploading ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : (
        <Icon className="size-4" aria-hidden />
      )}
      {text ?? (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-xs font-medium text-card opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        >
          Subir doc
        </span>
      )}
      <input
        type="file"
        aria-label={label}
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onFile(file)
        }}
      />
    </label>
  )
}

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

  async function chooseCover(at: number, file: File) {
    setUploading(at)
    onUploading?.(true)
    setError(null)
    try {
      const cover = await uploadCover(file)
      edit(at, (p) => ({ ...p, cover }))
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
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                    <div className="flex basis-full items-center gap-3 self-center @lg:min-w-48 @lg:flex-1 @lg:basis-0">
                      {!p.cover && p.files[0] ? (
                        <FileThumb file={p.files[0]} icon={FileText} />
                      ) : (
                        <Thumb photo={p.cover} icon={p.url ? Globe : Scroll} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium wrap-break-word">{p.name}</p>
                        {p.url && (
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Abrir el link de ${p.name}`}
                            className="inline-flex max-w-full items-center gap-1 text-sm text-brand underline"
                          >
                            <span className="truncate">{siteOf(p.url)}</span>
                            <ExternalLink
                              className="size-3.5 shrink-0"
                              aria-hidden
                            />
                          </a>
                        )}
                      </div>
                    </div>
                    <SavedInput
                      label="Talle"
                      className="w-20"
                      value={p.size}
                      maxLength={40}
                      onSave={(v) => edit(i, (cur) => ({ ...cur, size: v }))}
                    />
                    <div className="ml-auto flex gap-3">
                      {p.files.length < MAX_PATTERN_FILES && (
                        <UploadButton
                          label={`Subir documento de ${p.name}`}
                          uploading={uploading === i}
                          disabled={waiting}
                          onFile={(file) => void attach(i, file)}
                        />
                      )}
                      <button
                        type="button"
                        className={iconButton}
                        aria-label={`Editar el patrón ${p.name}`}
                        aria-expanded={editing === i}
                        title="Editar nombre, link y miniatura"
                        onClick={() => setEditing(editing === i ? null : i)}
                      >
                        <Pencil className="size-4" aria-hidden />
                      </button>
                      <Remove
                        label={`Quitar el patrón ${p.name}`}
                        busy={waiting}
                        onClick={() =>
                          p.files.length ? setRemoving({ at: i }) : remove(i)
                        }
                      />
                    </div>
                  </div>
                  <SavedInput
                    label="Ajustes"
                    multiline
                    value={p.notes}
                    maxLength={1000}
                    onSave={(v) => edit(i, (cur) => ({ ...cur, notes: v }))}
                  />
                  {editing === i && (
                    <div className="flex flex-wrap items-end gap-2">
                      <SavedInput
                        label="Nombre del patrón"
                        className="min-w-48 flex-1"
                        value={p.name}
                        maxLength={500}
                        onSave={(v) => {
                          if (!v.trim()) return false
                          edit(i, (cur) => renamed(cur, v.trim()))
                        }}
                      />
                      <SavedInput
                        label="Link del patrón"
                        className="min-w-48 flex-1"
                        value={p.url}
                        maxLength={500}
                        onSave={(v) => {
                          const url = v.trim()
                          if (url && !/^https?:\/\/\S+$/i.test(url)) {
                            setError(
                              'El link tiene que empezar con http:// o https://.',
                            )
                            return false
                          }
                          setError(null)
                          edit(i, (cur) => withUrl(cur, url))
                        }}
                      />
                      <UploadButton
                        label={`Elegir miniatura de ${p.name}`}
                        text="Elegir miniatura"
                        icon={ImagePlus}
                        accept="image/*"
                        uploading={uploading === i}
                        disabled={waiting}
                        onFile={(file) => void chooseCover(i, file)}
                      />
                    </div>
                  )}
                  {p.files.length > 0 && (
                    <ul className="flex flex-wrap items-center gap-2">
                      {p.files.map((f) => (
                        <li
                          key={f.id}
                          className={`flex max-w-full items-center rounded-lg border bg-card ${open === f ? 'border-brand text-brand' : 'border-line'}`}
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
