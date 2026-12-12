import { useNavigate, useParams } from 'react-router-dom'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { updateProject, useProject } from '../features/projects/api.ts'
import ProjectForm from '../features/projects/ProjectForm.tsx'

export default function ProjectEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const state = useProject(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Este proyecto no existe"
        to="/proyectos"
        label="Ir a Proyectos"
      />
    )
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <>
          <h1 className="text-3xl font-bold tracking-tight">
            Editar {state.item.title}
          </h1>
          <ProjectForm
            initial={state.item}
            submitLabel="Guardar cambios"
            cancelTo={`/proyectos/${state.item.id}`}
            onSubmit={async (input) => {
              await updateProject(state.item.id, input)
              navigate(`/proyectos/${state.item.id}`)
            }}
          />
        </>
      )}
    </Page>
  )
}
