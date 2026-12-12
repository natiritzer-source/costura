import { useNavigate, useSearchParams } from 'react-router-dom'
import { addToProject } from '../features/projects/api.ts'
import { Page } from '../components/ui.tsx'
import { createFabric } from '../features/fabrics/api.ts'
import FabricForm from '../features/fabrics/FabricForm.tsx'

export default function FabricNewPage() {
  const navigate = useNavigate()
  // Opened from a project's «Crear … nueva»: add it there and go back.
  const [params] = useSearchParams()
  const projectId = params.get('proyecto')
  return (
    <Page>
      <h1 className="text-3xl font-semibold">Agregar tela</h1>
      <FabricForm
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
