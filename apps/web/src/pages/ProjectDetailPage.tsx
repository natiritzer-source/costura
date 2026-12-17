// A project (CO-87): seen at /proyectos/:id, and edited in the same screen at
// /proyectos/:id/editar.
import { useParams } from 'react-router-dom'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { useProject } from '../features/projects/api.ts'
import ProjectScreen from '../features/projects/ProjectScreen.tsx'

export default function ProjectDetailPage({
  startEditing = false,
}: {
  startEditing?: boolean
}) {
  const { id } = useParams()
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
        <ProjectScreen
          key={state.item.id}
          initial={state.item}
          startEditing={startEditing}
        />
      )}
    </Page>
  )
}
