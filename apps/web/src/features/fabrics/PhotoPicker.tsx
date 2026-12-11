import { useId, useState } from 'react'
import { ImagePlus, Star, X } from 'lucide-react'
import { ErrorMessage } from '../../components/ui.tsx'
import { fileUrl } from './api.ts'
import { MAX_PHOTOS, uploadPhoto } from './photos.ts'
import type { Photo } from './types.ts'

type Props = {
  photos: Photo[]
  onChange: (photos: Photo[]) => void
  onBusy: (busy: boolean) => void
}

// Add, remove and choose the cover photo. The first photo is the cover.
export default function PhotoPicker({ photos, onChange, onBusy }: Props) {
  const id = useId()
  const [uploading, setUploading] = useState(0)
  const [error, setError] = useState<string | null>(null)

  async function add(files: FileList | null) {
    if (!files?.length) return
    setError(null)
    const room = MAX_PHOTOS - photos.length
    const chosen = Array.from(files).slice(0, room)
    if (files.length > room)
      setError(`Puedes tener hasta ${MAX_PHOTOS} fotos por tela.`)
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

  return (
    <div className="space-y-2">
      <p className="font-medium">Fotos</p>
      <ul className="flex flex-wrap gap-3">
        {photos.map((p, i) => (
          <li
            key={p.full}
            className="relative size-24 overflow-hidden rounded-lg border border-line"
          >
            <img
              src={fileUrl(p.thumb)}
              alt={i === 0 ? 'Foto de portada' : `Foto ${i + 1}`}
              className="size-full object-cover"
            />
            {i === 0 ? (
              <span className="absolute bottom-1 left-1 rounded bg-card/90 px-1.5 text-xs font-medium">
                Portada
              </span>
            ) : (
              <button
                type="button"
                title="Usar como portada"
                aria-label={`Usar la foto ${i + 1} como portada`}
                onClick={() => onChange([p, ...photos.filter((x) => x !== p)])}
                className="absolute bottom-1 left-1 rounded bg-card/90 p-1 text-ink hover:text-brand"
              >
                <Star className="size-4" aria-hidden />
              </button>
            )}
            <button
              type="button"
              title="Quitar foto"
              aria-label={`Quitar la foto ${i + 1}`}
              onClick={() => onChange(photos.filter((x) => x !== p))}
              className="absolute top-1 right-1 rounded bg-card/90 p-1 text-ink hover:text-red-700"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <li
            key={`up-${i}`}
            className="flex size-24 animate-pulse items-center justify-center rounded-lg bg-brand-soft text-xs text-muted"
          >
            Subiendo…
          </li>
        ))}
        {photos.length + uploading < MAX_PHOTOS && (
          <li>
            <label
              htmlFor={`${id}-file`}
              className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line text-sm text-muted hover:border-brand hover:text-brand focus-within:outline-2 focus-within:outline-brand"
            >
              <ImagePlus className="size-6" aria-hidden />
              Agregar
              <input
                id={`${id}-file`}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  void add(e.target.files)
                  e.target.value = ''
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <p className="text-sm text-muted">
        La primera es la portada. En el celular puedes sacarla con la cámara.
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </div>
  )
}
