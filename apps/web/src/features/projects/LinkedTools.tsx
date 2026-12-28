// What everything with a link and a picture has in common in a project:
// patterns, fabrics and notions to buy, other materials.
import { useState } from 'react'
import {
  Crop,
  ExternalLink,
  FileUp,
  ImagePlus,
  LoaderCircle,
  Pencil,
  type LucideIcon,
} from 'lucide-react'
import { buttonSecondary, iconButton } from '../../components/classes.ts'
import ImageEditor from '../../components/photos/ImageEditor.tsx'
import { upload } from '../../components/photos/upload.ts'
import { fileUrl } from '../../lib/api.ts'
import { COVER_SIDE, renamed, siteOf, withUrl } from './patterns.ts'
import { SavedInput } from './RowInputs.tsx'
import type { Linked } from './types.ts'
import { useEditing } from './editing.ts'

export function UploadButton({
  label,
  text,
  tip = 'Subir doc',
  icon: Icon = FileUp,
  accept = 'application/pdf,image/*',
  uploading,
  disabled,
  onFile,
}: {
  label: string
  // Without it the button is only its icon, and says `tip` on hover.
  text?: string
  tip?: string
  icon?: LucideIcon
  accept?: string
  uploading: boolean
  disabled: boolean
  onFile: (file: File) => void
}) {
  if (!useEditing()) return null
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
          className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-full bg-ink px-2 py-1 text-xs font-medium text-card opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        >
          {tip}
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

// Chooses the picture, and frames it before it is saved.
export function CoverButton({
  name,
  text,
  disabled,
  onCover,
}: {
  name: string
  text?: string
  disabled: boolean
  onCover: (cover: string) => void
}) {
  const [src, setSrc] = useState<string | null>(null)
  if (!useEditing()) return null
  return (
    <>
      <UploadButton
        label={`${text ?? 'Subir foto'} de ${name}`}
        text={text}
        tip="Subir foto"
        icon={ImagePlus}
        accept="image/*"
        uploading={false}
        disabled={disabled}
        onFile={(file) => setSrc(URL.createObjectURL(file))}
      />
      {src && (
        <CoverEditor
          src={src}
          onCover={onCover}
          onClose={() => {
            URL.revokeObjectURL(src)
            setSrc(null)
          }}
        />
      )}
    </>
  )
}

// Frames again the picture it already has.
export function AdjustCover({
  name,
  cover,
  disabled,
  onCover,
}: {
  name: string
  cover: string | null
  disabled: boolean
  onCover: (cover: string) => void
}) {
  const [open, setOpen] = useState(false)
  const editing = useEditing()
  if (!cover || !editing) return null
  return (
    <>
      <button
        type="button"
        className={buttonSecondary}
        aria-label={`Ajustar la foto de ${name}`}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Crop className="size-4" aria-hidden />
        Ajustar foto
      </button>
      {open && (
        <CoverEditor
          src={fileUrl(cover)}
          onCover={onCover}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

function CoverEditor({
  src,
  onCover,
  onClose,
}: {
  src: string
  onCover: (cover: string) => void
  onClose: () => void
}) {
  return (
    <ImageEditor
      src={src}
      ratio={1}
      maxSide={COVER_SIDE}
      onSave={async (blob) => onCover(await upload(blob, 'la miniatura'))}
      onClose={onClose}
    />
  )
}

export function EditButton({
  label,
  title,
  open,
  onClick,
}: {
  label: string
  title: string
  open: boolean
  onClick: () => void
}) {
  if (!useEditing()) return null
  return (
    <button
      type="button"
      className={iconButton}
      aria-label={label}
      aria-expanded={open}
      title={title}
      onClick={onClick}
    >
      <Pencil className="size-4" aria-hidden />
    </button>
  )
}

export function SiteLink({ name, url }: { name: string; url: string }) {
  if (!url) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Abrir el link de ${name}`}
      className="inline-flex max-w-full items-center gap-1 text-sm text-brand underline"
    >
      <span className="truncate">{siteOf(url)}</span>
      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
    </a>
  )
}

type Named = Linked & { name: string }

// Name and link. A link typed over the name becomes the link.
export function NameAndLink({
  item,
  nameLabel,
  linkLabel,
  onChange,
  onError,
}: {
  item: Named
  nameLabel?: string // without it the name is not edited here
  linkLabel: string
  onChange: (change: <T extends Named>(cur: T) => T) => void
  onError: (message: string | null) => void
}) {
  return (
    <>
      {nameLabel && (
        <SavedInput
          label={nameLabel}
          className="min-w-48 flex-1"
          value={item.name}
          maxLength={500}
          onSave={(v) => {
            if (!v.trim()) return false
            onChange((cur) => renamed(cur, v.trim()))
          }}
        />
      )}
      <SavedInput
        label={linkLabel}
        className="min-w-48 flex-1"
        value={item.url}
        maxLength={500}
        onSave={(v) => {
          const url = v.trim()
          if (url && !/^https?:\/\/\S+$/i.test(url)) {
            onError('El link tiene que empezar con http:// o https://.')
            return false
          }
          onError(null)
          onChange((cur) => withUrl(cur, url))
        }}
      />
    </>
  )
}
