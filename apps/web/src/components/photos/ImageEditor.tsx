// Crop, turn and zoom a photo so it fits where it is shown. What is inside the
// frame is what gets saved.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { RotateCcw, RotateCw } from 'lucide-react'
import { buttonPrimary, buttonSecondary, iconButton } from '../classes.ts'
import { ErrorMessage } from '../ui.tsx'
import {
  MAX_TILT,
  MAX_ZOOM,
  START,
  angleOf,
  fit,
  scaleOf,
  type Placement,
  type Size,
} from './crop.ts'
import { cropImage } from './upload.ts'

type Props = {
  src: string
  ratio: number // width / height of the frame
  maxSide: number // of the saved photo, in pixels
  // Also shows how it looks in a list, where covers are square.
  listPreview?: boolean
  onSave: (photo: Blob) => Promise<void>
  // Puts back the photo as it was before it was ever cropped.
  onReset?: () => Promise<void>
  onClose: () => void
}

const STEP = 0.02

export default function ImageEditor({
  src,
  ratio,
  maxSide,
  listPreview = false,
  onSave,
  onReset,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null)
  const [place, setPlace] = useState<Placement>(START)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const el = dialog.current!
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])

  useEffect(() => {
    let current = true
    const img = new Image()
    img.onload = () => current && setPhoto(img)
    img.onerror = () =>
      current && setError('No se pudo leer la foto. Prueba con una JPG o PNG.')
    img.src = src
    return () => {
      current = false
    }
  }, [src])

  const size: Size | null = photo && {
    width: photo.naturalWidth,
    height: photo.naturalHeight,
  }
  const change = (next: (p: Placement) => Partial<Placement>) =>
    size && setPlace((p) => fit({ ...p, ...next(p) }, size, ratio))

  async function run(work: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await work()
      onClose()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  // In parts of the frame, so it looks the same at any size.
  const style: CSSProperties | undefined = size
    ? {
        width: `${size.width * scaleOf(place, size, ratio) * 100}%`,
        left: `${50 + place.x * 100}%`,
        top: `${50 + place.y * ratio * 100}%`,
        transform: `translate(-50%, -50%) rotate(${angleOf(place)}deg)`,
      }
    : undefined
  const picture = size && (
    <img
      src={src}
      alt=""
      draggable={false}
      style={style}
      className="pointer-events-none absolute max-w-none select-none"
    />
  )

  return createPortal(
    <dialog
      ref={dialog}
      aria-label="Ajustar foto"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-xl overflow-y-auto rounded-3xl bg-card p-4 text-ink backdrop:bg-black/50 sm:p-6"
    >
      <h2 className="text-lg font-semibold">Ajustar foto</h2>
      <p className="mt-1 text-sm text-muted">
        Arrastra la foto para moverla. Se guarda lo que ves en el cuadro.
      </p>
      <div
        role="group"
        aria-label="Mover la foto"
        tabIndex={0}
        style={{ aspectRatio: ratio, maxWidth: `${50 * ratio}dvh` }}
        className="relative mx-auto mt-4 w-full cursor-grab touch-none overflow-hidden rounded-xl bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:cursor-grabbing"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          const from = drag.current
          if (!from) return
          const unit = e.currentTarget.clientWidth
          const [dx, dy] = [e.clientX - from.x, e.clientY - from.y]
          drag.current = { x: e.clientX, y: e.clientY }
          change((p) => ({ x: p.x + dx / unit, y: p.y + dy / unit }))
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={(e) => {
          const by = {
            ArrowLeft: [-STEP, 0],
            ArrowRight: [STEP, 0],
            ArrowUp: [0, -STEP],
            ArrowDown: [0, STEP],
          }[e.key]
          if (!by) return
          e.preventDefault()
          change((p) => ({ x: p.x + by[0], y: p.y + by[1] }))
        }}
      >
        {picture}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        {listPreview && (
          <figure className="space-y-1 text-center text-xs text-muted">
            <div className="relative size-20 overflow-hidden rounded-xl border border-line">
              <div
                style={{ aspectRatio: ratio }}
                className="absolute top-0 left-1/2 h-full -translate-x-1/2 overflow-hidden"
              >
                {picture}
              </div>
            </div>
            <figcaption>En la lista</figcaption>
          </figure>
        )}
        <div className="min-w-52 flex-1 space-y-3">
          <label className="flex items-center gap-3 text-sm">
            <span className="w-20">Acercar</span>
            <input
              type="range"
              className="min-w-0 flex-1 accent-brand"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={place.zoom}
              disabled={!size}
              onChange={(e) => {
                const zoom = Number(e.target.value)
                // What is in the middle stays in the middle.
                change((p) => ({
                  zoom,
                  x: (p.x * zoom) / p.zoom,
                  y: (p.y * zoom) / p.zoom,
                }))
              }}
            />
          </label>
          <label className="flex items-center gap-3 text-sm">
            <span className="w-20">Enderezar</span>
            <input
              type="range"
              className="min-w-0 flex-1 accent-brand"
              min={-MAX_TILT}
              max={MAX_TILT}
              step={0.5}
              value={place.tilt}
              disabled={!size}
              onChange={(e) => {
                const tilt = Number(e.target.value)
                change(() => ({ tilt }))
              }}
            />
          </label>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={iconButton}
            aria-label="Girar a la izquierda"
            title="Girar a la izquierda"
            disabled={!size}
            onClick={() =>
              change((p) => ({ turns: (p.turns + 3) % 4, x: p.y, y: -p.x }))
            }
          >
            <RotateCcw className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={iconButton}
            aria-label="Girar a la derecha"
            title="Girar a la derecha"
            disabled={!size}
            onClick={() =>
              change((p) => ({ turns: (p.turns + 1) % 4, x: -p.y, y: p.x }))
            }
          >
            <RotateCw className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        {onReset && (
          <button
            type="button"
            className={`${buttonSecondary} mr-auto`}
            disabled={busy}
            onClick={() => void run(onReset)}
          >
            Volver a la original
          </button>
        )}
        <button
          type="button"
          className={buttonSecondary}
          disabled={busy}
          onClick={onClose}
        >
          Cancelar
        </button>
        <button
          type="button"
          className={buttonPrimary}
          disabled={busy || !size}
          onClick={() =>
            photo &&
            void run(async () =>
              onSave(await cropImage(photo, place, ratio, maxSide)),
            )
          }
        >
          {busy ? 'Guardando…' : 'Guardar foto'}
        </button>
      </div>
    </dialog>,
    document.body,
  )
}
