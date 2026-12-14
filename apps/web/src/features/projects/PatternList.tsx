// The patterns of a project: name, link, size, adjustments and documents, with
// a viewer. Used on the project's page and when creating one.
import { useId, useState } from 'react'
import { ExternalLink, Eye, FileText, FileUp, X } from 'lucide-react'
import { buttonSecondary, input } from '../../components/classes.ts'
import AddSection from '../../components/AddSection.tsx'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import DocumentViewer from './DocumentViewer.tsx'
import { newPattern, renamed, uploadDocument } from './patterns.ts'
import { Remove, SavedInput } from './RowInputs.tsx'
import {
  MAX_PATTERN_FILES,
  type PatternFile,
  type ProjectPattern,
} from './types.ts'

const MAX_PATTERNS = 5

type Change = (current: ProjectPattern[]) => ProjectPattern[]

function UploadButton({
  label,
  uploading,
  disabled,
  onFile,
}: {
  label: string
  uploading: boolean
  disabled: boolean
  onFile: (file: File) => void
}) {
  return (
    <label
      className={`${buttonSecondary} cursor-pointer whitespace-nowrap focus-within:outline-2 focus-within:outline-brand ${disabled ? 'pointer-events-none opacity-50' : ''}`}
    >
      <FileUp className="size-4" aria-hidden />
      {uploading ? 'Subiendo…' : 'Subir documento'}
      <input
        type="file"
        aria-label={label}
        accept="application/pdf,image/*"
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
  const [uploading, setUploading] = useState<number | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<{
    at: number
    file?: PatternFile
  } | null>(null)

  const edit = (at: number, change: (p: ProjectPattern) => ProjectPattern) =>
    onChange((l) => l.map((p, i) => (i === at ? change(p) : p)))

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
    else onChange((l) => l.filter((_, i) => i !== at))
    setRemoving(null)
  }

  const waiting = busy || uploading !== null
  return (
    <div className="space-y-4">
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
          <ul className="space-y-4">
            {patterns.map((p, i) => {
              const open = p.files.find((f) => f.id === viewing)
              return (
                <li
                  key={i}
                  className="space-y-3 border-b border-line pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-start gap-2">
                    <SavedInput
                      label="Patrón"
                      className="min-w-48 flex-[2]"
                      value={p.name}
                      maxLength={500}
                      onSave={(v) => {
                        if (!v.trim()) return false
                        edit(i, (cur) => renamed(cur, v.trim()))
                      }}
                    />
                    <SavedInput
                      label="Talle"
                      className="w-24"
                      value={p.size}
                      maxLength={40}
                      onSave={(v) => edit(i, (cur) => ({ ...cur, size: v }))}
                    />
                    <SavedInput
                      label="Ajustes"
                      className="min-w-48 flex-[3]"
                      value={p.notes}
                      maxLength={1000}
                      onSave={(v) => edit(i, (cur) => ({ ...cur, notes: v }))}
                    />
                    <Remove
                      label={`Quitar el patrón ${p.name}`}
                      busy={waiting}
                      onClick={() =>
                        p.files.length ? setRemoving({ at: i }) : remove(i)
                      }
                    />
                  </div>
                  <div className="flex flex-wrap items-end gap-2">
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
                        edit(i, (cur) => ({ ...cur, url }))
                      }}
                    />
                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonSecondary}
                      >
                        <ExternalLink className="size-4" aria-hidden />
                        Abrir link
                      </a>
                    )}
                    {p.files.length < MAX_PATTERN_FILES && (
                      <UploadButton
                        label={`Subir documento de ${p.name}`}
                        uploading={uploading === i}
                        disabled={waiting}
                        onFile={(file) => void attach(i, file)}
                      />
                    )}
                  </div>
                  {p.files.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {p.files.map((f) => (
                        <li
                          key={f.id}
                          className={`flex max-w-full items-center rounded-lg border ${open === f ? 'border-brand bg-brand-soft text-brand' : 'border-line'}`}
                        >
                          <button
                            type="button"
                            aria-pressed={open === f}
                            aria-label={`Ver ${f.name}`}
                            className="flex min-w-0 items-center gap-2 px-3 py-2 hover:text-brand"
                            onClick={() => setViewing(open === f ? null : f.id)}
                          >
                            <FileText className="size-4 shrink-0" aria-hidden />
                            <span className="truncate">{f.name}</span>
                            <Eye className="size-4 shrink-0" aria-hidden />
                          </button>
                          <button
                            type="button"
                            aria-label={`Quitar ${f.name}`}
                            title="Quitar"
                            className="p-2 hover:text-red-700"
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
