import { useNavigate } from 'react-router-dom'
import { Page } from '../components/ui.tsx'
import { createProject } from '../features/projects/api.ts'
import ProjectForm from '../features/projects/ProjectForm.tsx'

export default function ProjectNewPage() {
  const navigate = useNavigate()
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Nuevo proyecto</h1>
      <ProjectForm
        submitLabel="Crear proyecto"
        cancelTo="/proyectos"
        onSubmit={async (input) => {
          const project = await createProject(input)
          navigate(`/proyectos/${project.id}`)
        }}
      />
    </Page>
  )
}
