// The small picture at the right of everything in a project.
import type { LucideIcon } from 'lucide-react'
import { fileUrl } from '../../lib/api.ts'
import { isPdf } from './patterns.ts'
import type { PatternFile } from './types.ts'

const box = 'size-14 shrink-0 overflow-hidden rounded-lg border border-line'

export function Thumb({
  photo,
  icon: Icon,
}: {
  photo?: string | null // id of a photo
  icon: LucideIcon
}) {
  return photo ? (
    <img
      src={fileUrl(photo)}
      alt=""
      loading="lazy"
      className={`${box} bg-card object-cover`}
    />
  ) : (
    <span
      className={`${box} flex items-center justify-center bg-brand-soft text-brand/60`}
      aria-hidden
    >
      <Icon className="size-5" />
    </span>
  )
}

// The photo itself, or the first page of the PDF drawn by the browser's own
// viewer in small. Phones do not draw PDFs inside a page: there it is an icon.
export function FileThumb({
  file,
  icon: Icon,
}: {
  file: PatternFile
  icon: LucideIcon
}) {
  if (!isPdf(file)) return <Thumb photo={file.id} icon={Icon} />
  return (
    <span
      className={`${box} relative flex items-center justify-center bg-brand-soft text-brand/60`}
      aria-hidden
    >
      <Icon className="size-5" />
      <iframe
        src={`${fileUrl(file.id)}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
        title={`Miniatura de ${file.name}`}
        tabIndex={-1}
        loading="lazy"
        className="pointer-events-none absolute top-0 left-0 hidden h-70 w-70 origin-top-left scale-20 pointer-fine:block"
      />
    </span>
  )
}
