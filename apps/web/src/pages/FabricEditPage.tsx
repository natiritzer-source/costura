import { useNavigate, useParams } from 'react-router-dom'
import { ErrorMessage, MissingFabric, Page } from '../components/ui.tsx'
import { updateFabric } from '../features/fabrics/api.ts'
import FabricForm from '../features/fabrics/FabricForm.tsx'
import { fabricTitle } from '../features/fabrics/format.ts'
import { useFabric } from '../features/fabrics/useFabric.ts'

export default function FabricEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const state = useFabric(id)

  if (state.kind === 'missing') return <MissingFabric />
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <>
          <h1 className="text-3xl font-bold tracking-tight">
            Editar {fabricTitle(state.item)}
          </h1>
          <FabricForm
            initial={state.item}
            submitLabel="Guardar cambios"
            cancelTo={`/telas/${state.item.id}`}
            onSubmit={async (input) => {
              await updateFabric(state.item.id, input)
              navigate(`/telas/${state.item.id}`)
            }}
          />
        </>
      )}
    </Page>
  )
}
