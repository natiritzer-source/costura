// Shows a pattern's document in the page, or filling the window, to look at it
// while you sew. PDFs use the browser's own viewer.
import { useEffect, useState } from 'react'
import { ExternalLink, Maximize2, Minimize2, X } from 'lucide-react'
import { buttonSecondary, iconButton } from '../../components/classes.ts'
import { fileUrl } from '../../lib/api.ts'
import { isPdf } from './patterns.ts'
import type { PatternFile } from './types.ts'

export default function DocumentViewer({
  file,
  onClose,
}: {
  file: PatternFile
  onClose: () => void
}) {
  const [full, setFull] = useState(false)
  const url = fileUrl(file.id)

  useEffect(() => {
    if (!full) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false)
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = before
      window.removeEventListener('keydown', onKey)
    }
  }, [full])

  return (
    // The same element in both sizes: the PDF keeps its page and zoom.
    <section
      aria-label={`Visor: ${file.name}`}
      className={
        full
          ? 'fixed inset-0 z-50 flex flex-col bg-card'
          : 'flex h-[80vh] w-full flex-col overflow-hidden rounded-lg border border-line bg-card'
      }
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
        <p className="min-w-0 flex-1 truncate px-1 font-medium">{file.name}</p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonSecondary}
        >
          <ExternalLink className="size-4" aria-hidden />
          Abrir aparte
        </a>
        <button
          type="button"
          className={buttonSecondary}
          onClick={() => setFull(!full)}
        >
          {full ? (
            <Minimize2 className="size-4" aria-hidden />
          ) : (
            <Maximize2 className="size-4" aria-hidden />
          )}
          {full ? 'Achicar' : 'Pantalla completa'}
        </button>
        <button
          type="button"
          className={iconButton}
          aria-label="Cerrar el visor"
          title="Cerrar"
          onClick={onClose}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {isPdf(file) ? (
        // Without the column of thumbnails, and as wide as it fits.
        <iframe
          src={`${url}#navpanes=0&view=FitH`}
          title={file.name}
          className="w-full flex-1"
        />
      ) : (
        <div className="flex-1 overflow-auto">
          <img src={url} alt={file.name} className="mx-auto w-full" />
        </div>
      )}
    </section>
  )
}
