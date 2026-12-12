import { useId, useState, type FormEvent } from 'react'
import { Link2 } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { addToProject } from '../features/projects/api.ts'
import { buttonSecondary, card, input } from '../components/classes.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import { createFabric } from '../features/fabrics/api.ts'
import FabricForm from '../features/fabrics/FabricForm.tsx'
import {
  importFabric,
  importPhoto,
  toPrefill,
} from '../features/fabrics/importFabric.ts'
import type { FabricInput } from '../features/fabrics/types.ts'

type Imported = {
  site: string
  prefill: Partial<FabricInput>
  photoFailed: boolean
}

// Paste a store link: the form below starts with what the page says.
function ImportFromLink({ onImported }: { onImported: (i: Imported) => void }) {
  const id = useId()
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!url.trim()) return setError('Pega el link de la tela.')
    setBusy(true)
    setError(null)
    try {
      const { site, fabric } = await importFabric(url.trim())
      const prefill = toPrefill(fabric)
      let photoFailed = false
      if (fabric.imageUrl) {
        try {
          prefill.photos = [await importPhoto(fabric.imageUrl)]
        } catch {
          photoFailed = true
        }
      }
      onImported({ site, prefill, photoFailed })
      setUrl('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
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
          className={`${input} min-w-64 flex-1`}
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit" className={buttonSecondary} disabled={busy}>
          {busy ? 'Importando…' : 'Importar'}
        </button>
      </div>
      <p className="text-sm text-muted">
        Pega el link de la tela en la tienda y se completa lo que diga la
        página.
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </form>
  )
}

export default function FabricNewPage() {
  const navigate = useNavigate()
  // Opened from a project's «Crear … nueva»: add it there and go back.
  const [params] = useSearchParams()
  const projectId = params.get('proyecto')
  const [imported, setImported] = useState<Imported | null>(null)
  // A new import starts the form again with its values.
  const [formKey, setFormKey] = useState(0)
  return (
    <Page>
      <h1 className="text-3xl font-semibold">Agregar tela</h1>
      <ImportFromLink
        onImported={(i) => {
          setImported(i)
          setFormKey((k) => k + 1)
        }}
      />
      {imported && (
        <div
          role="status"
          className="rounded-lg border border-line bg-brand-soft p-4 text-sm"
        >
          Datos importados de {imported.site}: revisa antes de guardar.
          {imported.photoFailed &&
            ' No se pudo traer la foto; puedes agregarla a mano.'}
        </div>
      )}
      <FabricForm
        key={formKey}
        prefill={imported?.prefill}
        submitLabel="Guardar tela"
        cancelTo={projectId ? `/proyectos/${projectId}` : '/telas'}
        onSubmit={async (input) => {
          const fabric = await createFabric(input)
          if (projectId && (await addToProject(projectId, 'fabric', fabric.id)))
            return navigate(`/proyectos/${projectId}`)
          navigate(`/telas/${fabric.id}`)
        }}
      />
    </Page>
  )
}
