// The models of a 3D project (CO-74) and their STL or 3MF files. A model is
// added by uploading its file (CO-90): the link is the project's. Models saved
// with a link keep it.
import { useState } from 'react'
import { Box, Download, FileBox, Trash2 } from 'lucide-react'
import { AddHeader } from '../../components/AddSection.tsx'
import { iconButton, itemBox } from '../../components/classes.ts'
import { ErrorMessage } from '../../components/ui.tsx'
import { fileUrl } from '../../lib/api.ts'
import {
  EditButton,
  NameAndLink,
  SiteLink,
  UploadButton,
} from './LinkedTools.tsx'
import { newModel, uploadModelFile } from './print3d.ts'
import { Remove } from './RowInputs.tsx'
import { Thumb } from './Thumb.tsx'
import { MAX_MODELS, type PrintModel } from './types.ts'
import { useCovers } from './useCovers.ts'
import { useEditing } from './editing.ts'

const MAX_MODEL_FILES = 5

type Change = (current: PrintModel[]) => PrintModel[]

export default function ModelList({
  models,
  busy,
  onChange,
  onUploading,
}: {
  models: PrintModel[]
  busy: boolean
  onChange: (change: Change) => void
  onUploading?: (uploading: boolean) => void
}) {
  const editing = useEditing()
  const [open, setOpen] = useState<number | null>(null)
  const [uploading, setUploading] = useState<number | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const edit = (at: number, change: (m: PrintModel) => PrintModel) =>
    onChange((l) => l.map((m, i) => (i === at ? change(m) : m)))

  useCovers(models, onChange)

  // Uploads one file: into model `at`, or as a new model named after it.
  async function attach(at: number | 'new', file: File) {
    setError(null)
    setUploading(at)
    onUploading?.(true)
    try {
      const saved = await uploadModelFile(file)
      if (at === 'new') onChange((l) => [...l, newModel('', saved)])
      else edit(at, (m) => ({ ...m, files: [...m.files, saved] }))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(null)
      onUploading?.(false)
    }
  }

  const waiting = busy || uploading !== null
  return (
    <div className="flex flex-col gap-4">
      <AddHeader
        title="Modelos"
        action={
          editing &&
          models.length < MAX_MODELS && (
            <UploadButton
              label="Subir archivo del modelo"
              text="Subir archivo"
              accept=".stl,.3mf,.pdf"
              uploading={uploading === 'new'}
              disabled={waiting}
              onFile={(file) => void attach('new', file)}
            />
          )
        }
      />
      {models.length === 0 ? (
        <p className="text-sm text-muted">
          {editing
            ? 'Sube el archivo STL o 3MF de cada modelo. El link va en «Link al proyecto».'
            : 'Nada cargado.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {models.map((m, i) => (
            <li key={i} className={`${itemBox} space-y-2`}>
              <div className="flex flex-wrap items-center gap-3">
                <Thumb photo={m.cover} icon={Box} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium wrap-break-word">{m.name}</p>
                  <SiteLink name={m.name} url={m.url} />
                </div>
                <div className="flex gap-2">
                  <UploadButton
                    label={`Subir un archivo a ${m.name}`}
                    tip="Subir archivo"
                    accept=".stl,.3mf,.pdf"
                    uploading={uploading === i}
                    disabled={waiting || m.files.length >= MAX_MODEL_FILES}
                    onFile={(file) => void attach(i, file)}
                  />
                  <EditButton
                    label={`Editar ${m.name}`}
                    title="Editar nombre y link"
                    open={open === i}
                    onClick={() => setOpen(open === i ? null : i)}
                  />
                  <Remove
                    label={`Quitar ${m.name}`}
                    busy={waiting}
                    onClick={() => {
                      setOpen(null)
                      onChange((l) => l.filter((_, j) => j !== i))
                    }}
                  />
                </div>
              </div>
              {open === i && (
                <div className="flex flex-wrap items-end gap-2">
                  <NameAndLink
                    item={m}
                    nameLabel="Nombre"
                    linkLabel="Link del modelo"
                    onError={setError}
                    onChange={(change) => edit(i, change)}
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
                      {editing && (
                        <button
                          type="button"
                          className={iconButton}
                          aria-label={`Quitar ${f.name}`}
                          title="Quitar"
                          disabled={waiting}
                          onClick={() =>
                            edit(i, (cur) => ({
                              ...cur,
                              files: cur.files.filter((x) => x.id !== f.id),
                            }))
                          }
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </div>
  )
}
