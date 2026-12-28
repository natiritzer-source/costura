import { useState, type ReactNode } from 'react'
import { Crop, ImagePlus, Plus, Star, X } from 'lucide-react'
import { AddHeader } from '../AddSection.tsx'
import { buttonSecondary } from '../classes.ts'
import { ErrorMessage } from '../ui.tsx'
import { fileUrl } from '../../lib/api.ts'
import ImageEditor from './ImageEditor.tsx'
import {
  MAX_PHOTOS,
  originalPhoto,
  replacePhoto,
  uploadPhoto,
} from './upload.ts'
import type { Photo } from '../common.ts'

type Props = {
  photos: Photo[]
  onChange: (photos: Photo[]) => void
  onBusy: (busy: boolean) => void
  // Only add and remove: without a cover to choose nor framing.
  simple?: boolean
  // Next to «Agregar foto», when it is simple.
  actions?: ReactNode
}

// Add, remove and choose the cover photo. The first photo is the cover.
export default function PhotoPicker({
  photos,
  onChange,
  onBusy,
  simple = false,
  actions,
}: Props) {
  const [uploading, setUploading] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [adjusting, setAdjusting] = useState<Photo | null>(null)
  const replace = (old: Photo, next: Photo) =>
    onChange(photos.map((p) => (p === old ? next : p)))

  async function add(files: FileList | null) {
    if (!files?.length) return
    setError(null)
    const room = MAX_PHOTOS - photos.length
    const chosen = Array.from(files).slice(0, room)
    if (files.length > room) setError(`Puedes tener hasta ${MAX_PHOTOS} fotos.`)
    setUploading(chosen.length)
    onBusy(true)
    const added: Photo[] = []
    for (const file of chosen) {
      try {
        added.push(await uploadPhoto(file))
      } catch (e) {
        setError((e as Error).message)
      }
      setUploading((n) => n - 1)
    }
    onBusy(false)
    onChange([...photos, ...added])
  }

  const has = photos.length + uploading > 0
  const fileInput = (
    <input
      type="file"
      aria-label="Agregar foto"
      accept="image/*"
      multiple
      className="sr-only"
      onChange={(e) => {
        void add(e.target.files)
        e.target.value = ''
      }}
    />
  )

  if (simple)
    return (
      <div className="space-y-3">
        {has && (
          <ul className="flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <li
                key={p.full}
                className="relative size-20 overflow-hidden rounded-xl"
              >
                <img
                  src={fileUrl(p.thumb)}
                  alt={`Foto ${i + 1}`}
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  title="Quitar foto"
                  aria-label={`Quitar la foto ${i + 1}`}
                  disabled={uploading > 0}
                  onClick={() => onChange(photos.filter((x) => x !== p))}
                  className="absolute top-1 right-1 rounded-full bg-card/90 p-1 text-ink hover:text-red-700"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            ))}
            {Array.from({ length: uploading }, (_, i) => (
              <li
                key={`up-${i}`}
                className="flex size-20 animate-pulse items-center justify-center rounded-xl bg-brand-soft text-xs text-muted"
              >
                Subiendo…
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {photos.length + uploading < MAX_PHOTOS && (
            <label
              className={`${buttonSecondary} cursor-pointer whitespace-nowrap focus-within:outline-2 focus-within:outline-brand`}
            >
              <ImagePlus className="size-4" aria-hidden />
              Agregar foto
              {fileInput}
            </label>
          )}
          {actions}
        </div>
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </div>
    )

  return (
    <div className="space-y-2">
      <AddHeader
        level="p"
        title="Fotos"
        action={
          has &&
          photos.length + uploading < MAX_PHOTOS && (
            <label
              className={`${buttonSecondary} cursor-pointer whitespace-nowrap focus-within:outline-2 focus-within:outline-brand`}
            >
              <Plus className="size-4" aria-hidden />
              Agregar foto
              {fileInput}
            </label>
          )
        }
      />
      <ul className="flex flex-wrap gap-3">
        {photos.map((p, i) => (
          <li
            key={p.full}
            className="relative size-24 overflow-hidden rounded-xl border border-line"
          >
            <img
              src={fileUrl(p.thumb)}
              alt={i === 0 ? 'Foto de portada' : `Foto ${i + 1}`}
              className="size-full object-cover"
            />
            {i === 0 ? (
              <span className="absolute bottom-1 left-1 rounded-full bg-card/90 px-2 text-xs font-medium">
                Portada
              </span>
            ) : (
              <button
                type="button"
                title="Usar como portada"
                aria-label={`Usar la foto ${i + 1} como portada`}
                onClick={() => onChange([p, ...photos.filter((x) => x !== p)])}
                className="absolute bottom-1 left-1 rounded-full bg-card/90 p-1 text-ink hover:text-brand"
              >
                <Star className="size-4" aria-hidden />
              </button>
            )}
            <button
              type="button"
              title="Ajustar foto"
              aria-label={`Ajustar la foto ${i + 1}`}
              disabled={uploading > 0}
              onClick={() => setAdjusting(p)}
              className="absolute top-1 left-1 rounded-full bg-card/90 p-1 text-ink hover:text-brand disabled:opacity-50"
            >
              <Crop className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              title="Quitar foto"
              aria-label={`Quitar la foto ${i + 1}`}
              onClick={() => onChange(photos.filter((x) => x !== p))}
              className="absolute top-1 right-1 rounded-full bg-card/90 p-1 text-ink hover:text-red-700"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <li
            key={`up-${i}`}
            className="flex size-24 animate-pulse items-center justify-center rounded-xl bg-brand-soft text-xs text-muted"
          >
            Subiendo…
          </li>
        ))}
        {!has && (
          <li>
            <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-sm text-muted focus-within:outline-2 focus-within:outline-brand hover:border-brand hover:text-brand">
              <ImagePlus className="size-6" aria-hidden />
              Agregar
              {fileInput}
            </label>
          </li>
        )}
      </ul>
      <p className="text-sm text-muted">
        La primera es la portada. Con el ícono de recorte la encuadras, la giras
        o la acercas.
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {adjusting && (
        <ImageEditor
          src={fileUrl(adjusting.original ?? adjusting.full)}
          ratio={4 / 3}
          maxSide={1600}
          listPreview
          onSave={async (blob) =>
            replace(adjusting, await replacePhoto(adjusting, blob))
          }
          onReset={
            adjusting.original
              ? async () =>
                  replace(adjusting, await originalPhoto(adjusting.original!))
              : undefined
          }
          onClose={() => setAdjusting(null)}
        />
      )}
    </div>
  )
}
