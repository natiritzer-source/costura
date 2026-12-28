// Paste a store link: the form below starts with what the page says.
import {
  Fragment,
  useId,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link2 } from 'lucide-react'
import { buttonSecondary, card, input } from './classes.ts'
import type { Photo } from './common.ts'
import { importPhoto } from './importLink.ts'
import { ErrorMessage } from './ui.tsx'

type Prefill = { photos?: Photo[] }
type Imported<T> = { site: string; prefill: T; photoFailed: boolean }

export default function ImportFromLink<T extends Prefill>({
  item,
  read,
  children,
}: {
  item: string // «la tela», for the texts
  read: (url: string) => Promise<{ site: string; imageUrl: string; prefill: T }>
  children: (prefill: T | undefined) => ReactNode
}) {
  const id = useId()
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imported, setImported] = useState<Imported<T> | null>(null)
  // A new import starts the form again with its values.
  const [formKey, setFormKey] = useState(0)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!url.trim()) return setError(`Pega el link de ${item}.`)
    setBusy(true)
    setError(null)
    try {
      const { site, imageUrl, prefill } = await read(url.trim())
      let photos: Photo[] | undefined
      let photoFailed = false
      if (imageUrl) {
        try {
          photos = [await importPhoto(imageUrl)]
        } catch {
          photoFailed = true
        }
      }
      setImported({
        site,
        prefill: photos ? { ...prefill, photos } : prefill,
        photoFailed,
      })
      setFormKey((k) => k + 1)
      setUrl('')
    } catch (e) {
      setError(
        `${(e as Error).message} Completa los datos a mano; el link va en «Link de la tienda».`,
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <form onSubmit={submit} className={`${card} space-y-2 p-5`} noValidate>
        <label
          htmlFor={`${id}-url`}
          className="flex items-center gap-2 font-medium"
        >
          <Link2 className="size-4" aria-hidden />
          Importar desde un link
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id={`${id}-url`}
            type="url"
            className={`${input} min-w-56 flex-1`}
            placeholder="https://…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="submit" className={buttonSecondary} disabled={busy}>
            {busy ? 'Importando…' : 'Importar'}
          </button>
        </div>
        <p className="text-sm text-muted">
          Pega el link de {item} en la tienda y se completa lo que diga la
          página.
        </p>
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </form>
      {imported && (
        <div role="status" className="rounded-xl bg-brand-soft p-4 text-sm">
          Datos importados de {imported.site}: revisa antes de guardar.
          {imported.photoFailed &&
            ' No se pudo traer la foto; puedes agregarla a mano.'}
        </div>
      )}
      <Fragment key={formKey}>{children(imported?.prefill)}</Fragment>
    </>
  )
}
