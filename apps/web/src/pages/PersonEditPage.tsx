import { useNavigate, useParams } from 'react-router-dom'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import PersonForm from '../features/people/PersonForm.tsx'
import { updatePerson, usePerson } from '../features/people/api.ts'

export default function PersonEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const state = usePerson(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Esta persona no existe"
        to="/medidas"
        label="Ir a Medidas"
      />
    )
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <>
          <h1 className="text-3xl font-bold tracking-tight">
            Editar {state.item.name}
          </h1>
          <PersonForm
            key={state.item.id}
            person={state.item}
            submitLabel="Guardar cambios"
            cancelTo={`/medidas/${state.item.id}`}
            onSave={async (input) => {
              await updatePerson(state.item.id, input)
              navigate(`/medidas/${state.item.id}`)
            }}
          />
        </>
      )}
    </Page>
  )
}
