import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Segmented from '../components/Segmented.tsx'
import { usePreference } from '../components/preferences.ts'
import QuickFabricForm from '../features/fabrics/QuickFabricForm.tsx'
import { fabricTitle } from '../features/fabrics/format.ts'
import type { Fabric } from '../features/fabrics/types.ts'
import { addToProject } from '../features/projects/api.ts'
import ImportFromLink from '../components/ImportFromLink.tsx'
import { Page } from '../components/ui.tsx'
import { createFabric } from '../features/fabrics/api.ts'
import FabricForm from '../features/fabrics/FabricForm.tsx'
import { importFabric, toPrefill } from '../features/fabrics/importFabric.ts'

async function read(url: string) {
  const { site, fabric } = await importFabric(url)
  return { site, imageUrl: fabric.imageUrl, prefill: toPrefill(fabric) }
}

export default function FabricNewPage() {
  const navigate = useNavigate()
  // Opened from a project's «Crear … nueva»: add it there and go back.
  const [params] = useSearchParams()
  const projectId = params.get('proyecto')
  const [mode, setMode] = usePreference<'quick' | 'full'>(
    'costura.fabrics.newMode',
    'full',
  )
  // The fabrics saved with the quick form, to open them later.
  const [saved, setSaved] = useState<Fabric[]>([])
  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Agregar tela</h1>
        <Segmented
          label="Cómo cargarla"
          value={mode}
          options={[
            { value: 'quick', label: 'Rápida' },
            { value: 'full', label: 'Completa' },
          ]}
          onChange={setMode}
        />
      </div>
      {mode === 'quick' ? (
        <>
          <QuickFabricForm
            onSubmit={async (input) => {
              const fabric = await createFabric(input)
              if (
                projectId &&
                (await addToProject(projectId, 'fabric', fabric.id))
              )
                return navigate(`/proyectos/${projectId}`)
              setSaved((list) => [fabric, ...list])
            }}
          />
          {saved.length > 0 && (
            <div
              role="status"
              className="space-y-1 rounded-xl bg-brand-soft p-4 text-sm"
            >
              <p className="font-medium">
                {saved.length === 1
                  ? 'Guardaste 1 tela'
                  : `Guardaste ${saved.length} telas`}
                . Complétalas cuando quieras:
              </p>
              <ul className="flex flex-wrap gap-x-4">
                {saved.map((f) => (
                  <li key={f.id}>
                    <Link
                      to={`/telas/${f.id}/editar`}
                      className="text-brand underline"
                    >
                      {fabricTitle(f)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        <ImportFromLink item="la tela" read={read}>
          {(prefill) => (
            <FabricForm
              prefill={prefill}
              submitLabel="Guardar tela"
              cancelTo={projectId ? `/proyectos/${projectId}` : '/telas'}
              onSubmit={async (input) => {
                const fabric = await createFabric(input)
                if (
                  projectId &&
                  (await addToProject(projectId, 'fabric', fabric.id))
                )
                  return navigate(`/proyectos/${projectId}`)
                navigate(`/telas/${fabric.id}`)
              }}
            />
          )}
        </ImportFromLink>
      )}
    </Page>
  )
}
