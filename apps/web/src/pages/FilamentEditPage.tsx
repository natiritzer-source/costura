import { useNavigate, useParams } from 'react-router-dom'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { updateFilament, useFilament } from '../features/filaments/api.ts'
import { filamentTitle } from '../features/filaments/format.ts'
import FilamentForm from '../features/filaments/FilamentForm.tsx'

export default function FilamentEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const state = useFilament(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Este filamento no existe"
        to="/filamentos"
        label="Ir a Filamentos"
      />
    )
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <>
          <h1 className="text-3xl font-bold tracking-tight">
            Editar {filamentTitle(state.item)}
          </h1>
          <FilamentForm
            initial={state.item}
            submitLabel="Guardar cambios"
            cancelTo={`/filamentos/${state.item.id}`}
            onSubmit={async (input) => {
              await updateFilament(state.item.id, input)
              navigate(`/filamentos/${state.item.id}`)
            }}
          />
        </>
      )}
    </Page>
  )
}
